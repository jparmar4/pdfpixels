'use client';

import { platformLimits } from '@/lib/limits';
import { getVisualPageSize, visualBoxToPdf, visualPointToPdf } from '@/lib/pdf-page-rotation';
import { createPdfTextWriter } from '@/lib/pdf-unicode-text';

function parsePageIndices(spec: string, totalPages: number): number[] {
  if (!spec || !spec.trim() || spec.trim().toLowerCase() === 'all') {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices = new Set<number>();
  for (const rawToken of spec.split(',')) {
    const token = rawToken.trim();
    if (!token) continue;
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      let start = Number.parseInt(rangeMatch[1], 10);
      let end = Number.parseInt(rangeMatch[2], 10);
      if (start > end) [start, end] = [end, start];
      start = Math.max(1, start);
      end = Math.min(totalPages, end);
      for (let p = start; p <= end; p += 1) {
        indices.add(p - 1);
      }
      continue;
    }
    const single = Number.parseInt(token, 10);
    if (Number.isFinite(single) && single >= 1 && single <= totalPages) {
      indices.add(single - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: Number.parseInt(clean.slice(0, 2), 16) / 255,
      g: Number.parseInt(clean.slice(2, 4), 16) / 255,
      b: Number.parseInt(clean.slice(4, 6), 16) / 255,
    };
  }
  return { r: 0.5, g: 0.5, b: 0.5 };
}

export async function computeSha256Hex(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return 'sha256-unavailable';
}

export async function mergePdfsClient(files: File[]): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  skipped: Array<{ name: string; reason: string }>;
}> {
  const { PDFDocument } = await import('pdf-lib');
  const merged = await PDFDocument.create();
  const skipped: Array<{ name: string; reason: string }> = [];

  for (const file of files) {
    try {
      const buffer = await file.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      if (doc.isEncrypted) {
        skipped.push({ name: file.name, reason: 'Password-protected' });
        continue;
      }
      const indices = doc.getPageIndices();
      if (indices.length === 0) {
        skipped.push({ name: file.name, reason: 'No pages' });
        continue;
      }
      const copied = await merged.copyPages(doc, indices);
      for (const page of copied) {
        merged.addPage(page);
      }
    } catch {
      skipped.push({ name: file.name, reason: 'Unreadable PDF' });
    }
  }

  if (merged.getPageCount() === 0) {
    throw new Error('None of the selected PDFs could be merged cleanly.');
  }

  const bytes = await merged.save();
  return { bytes, pageCount: merged.getPageCount(), skipped };
}

export async function splitPdfClient(
  file: File,
  options: {
    mode: 'all' | 'range' | 'single' | 'size';
    pageRange?: string;
    singlePage?: string;
    maxSizeMb?: string;
  },
): Promise<{
  totalPages: number;
  singlePdfBytes?: Uint8Array;
  singleFileName?: string;
  extractedPages?: number[];
  zipBlob?: Blob;
  partsCount?: number;
  partFiles?: Array<{ fileName: string; blob: Blob; pageNumber: number }>;
}> {
  const { PDFDocument } = await import('pdf-lib');
  const bytes = await file.arrayBuffer();
  const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (source.isEncrypted) {
    throw new Error('This PDF is password-protected — unlock it before splitting.');
  }
  const totalPages = source.getPageCount();
  const baseName = file.name.replace(/\.pdf$/i, '') || 'document';

  if (options.mode === 'range' || options.mode === 'single') {
    const spec = options.mode === 'single' ? (options.singlePage || '1') : (options.pageRange || '1');
    const indices = parsePageIndices(spec, totalPages);
    if (indices.length === 0) {
      throw new Error(`No valid pages matched "${spec}" (document has ${totalPages} pages).`);
    }
    const out = await PDFDocument.create();
    const copied = await out.copyPages(source, indices);
    copied.forEach((p) => out.addPage(p));
    const singlePdfBytes = await out.save();
    return {
      totalPages,
      singlePdfBytes,
      singleFileName: `${baseName}-pages-${indices.map((i) => i + 1).join('-')}.pdf`,
      extractedPages: indices.map((i) => i + 1),
    };
  }

  if (options.mode === 'size') {
    const maxPages = platformLimits.pdf.split.bySizeMaxPages;
    if (totalPages > maxPages) {
      throw new Error(
        `Size splitting is capped at ${maxPages} pages per run. Use range extraction first for bigger documents.`,
      );
    }

    const parsedMb = Number.parseFloat(options.maxSizeMb || '5');
    const maxCapMb = platformLimits.pdf.split.bySizeMaxMb;
    if (!Number.isFinite(parsedMb) || parsedMb < 0.1 || parsedMb > maxCapMb) {
      throw new Error(`Choose a size limit between 0.1 MB and ${maxCapMb} MB.`);
    }
    const maxBytes = parsedMb * 1024 * 1024;
    const maxParts = platformLimits.pdf.split.bySizeMaxParts;
    const partFiles: Array<{ fileName: string; blob: Blob; pageNumber: number }> = [];
    let partIndex = 1;

    const pushSavedPart = (saved: Uint8Array) => {
      if (partFiles.length >= maxParts) {
        throw new Error(
          `Splitting at ${parsedMb} MB per part exceeds the ${maxParts}-part cap. Choose a larger size limit or extract a smaller page range first.`,
        );
      }
      const partCopy = new Uint8Array(saved.byteLength);
      partCopy.set(saved);
      const currentNum = partIndex++;
      partFiles.push({
        pageNumber: currentNum,
        fileName: `${baseName}-part-${currentNum}.pdf`,
        blob: new Blob([partCopy.buffer], { type: 'application/pdf' }),
      });
    };

    const savePages = async (indices: number[]) => {
      const partDoc = await PDFDocument.create();
      const copied = await partDoc.copyPages(source, indices);
      copied.forEach((p) => partDoc.addPage(p));
      return partDoc.save();
    };

    // Galloping then binary search for the longest run that fits, so long
    // documents need a few trial saves per part instead of one per page.
    const range = (start: number, count: number) => Array.from({ length: count }, (_, k) => start + k);
    let start = 0;
    let guess = Math.max(1, Math.floor((totalPages * maxBytes) / Math.max(1, file.size)));
    while (start < totalPages) {
      const remaining = totalPages - start;
      let fit = 0;
      let fitBytes: Uint8Array | null = null;
      let over = remaining + 1;
      let probe = Math.min(remaining, guess);
      while (probe > fit && probe < over) {
        const bytes = await savePages(range(start, probe));
        if (bytes.byteLength <= maxBytes) {
          fit = probe;
          fitBytes = bytes;
          if (probe === remaining) break;
          probe = over > remaining ? Math.min(remaining, probe * 2) : Math.floor((fit + over) / 2);
        } else {
          over = probe;
          if (probe === 1) {
            // A single page over the limit still has to go somewhere.
            fit = 1;
            fitBytes = bytes;
            break;
          }
          probe = Math.max(1, Math.floor((fit + over) / 2));
        }
      }
      pushSavedPart(fitBytes!);
      start += fit;
      guess = fit;
    }

    return { totalPages, partFiles, partsCount: partFiles.length };
  }

  // mode === 'all' — browser split can handle more pages than the server ZIP path
  const limit = Math.min(totalPages, platformLimits.pdf.split.clientSplitAllMaxPages);
  const partFiles: Array<{ fileName: string; blob: Blob; pageNumber: number }> = [];
  for (let i = 0; i < limit; i += 1) {
    const singleDoc = await PDFDocument.create();
    const [copied] = await singleDoc.copyPages(source, [i]);
    singleDoc.addPage(copied);
    const saved = await singleDoc.save();
    const copy = new Uint8Array(saved.byteLength);
    copy.set(saved);
    partFiles.push({
      pageNumber: i + 1,
      fileName: `${baseName}-page-${String(i + 1).padStart(2, '0')}.pdf`,
      blob: new Blob([copy.buffer], { type: 'application/pdf' }),
    });
  }

  return { totalPages, partFiles, partsCount: partFiles.length };
}

export async function rotatePdfClient(
  file: File,
  angle: number,
  pagesSpec: string,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { PDFDocument, degrees } = await import('pdf-lib');
  const bytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (pdf.isEncrypted) {
    throw new Error('This PDF is password-protected — unlock it before rotating.');
  }
  const totalPages = pdf.getPageCount();
  const targets = parsePageIndices(pagesSpec, totalPages);
  for (const idx of targets) {
    const page = pdf.getPage(idx);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle + 360) % 360));
  }
  const out = await pdf.save();
  return { bytes: out, pageCount: totalPages };
}

export async function watermarkPdfClient(
  file: File,
  options: {
    text: string;
    opacity: number;
    color: string;
    fontSize: number;
    position: string;
    rotation: number;
  },
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const bytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (pdf.isEncrypted) {
    throw new Error('This PDF is password-protected — unlock it before adding a watermark.');
  }
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const { r, g, b } = parseHexRgb(options.color);
  const prepared = await createPdfTextWriter(pdf).prepare(options.text, font, true);
  const pages = pdf.getPages();

  const opacity = Math.min(1, Math.max(0.05, options.opacity));
  const drawVisual = (page: (typeof pages)[number], vx: number, vy: number) => {
    const { x, y, baseAngle } = visualPointToPdf(page, vx, vy);
    prepared.draw(page, {
      x,
      y,
      size: options.fontSize,
      color: rgb(r, g, b),
      opacity,
      rotate: degrees((baseAngle + options.rotation + 360) % 360),
    });
  };

  for (const page of pages) {
    const { width, height } = getVisualPageSize(page);
    const textWidth = prepared.width(options.fontSize);

    if (options.position === 'diagonal') {
      const stepX = Math.max(textWidth + 40, width / 3);
      const stepY = Math.max(options.fontSize + 60, height / 4);
      for (let vy = -height * 0.2; vy < height * 1.2; vy += stepY) {
        for (let vx = -width * 0.2; vx < width * 1.2; vx += stepX) {
          drawVisual(page, vx, vy);
        }
      }
      continue;
    }

    // pdf-lib rotates around the baseline origin, so offset it to keep the
    // middle of the rotated text on the page centre.
    const rad = (options.rotation * Math.PI) / 180;
    const halfW = textWidth / 2;
    const halfH = options.rotation % 360 === 0 ? 0 : options.fontSize * 0.35;
    let vx = width / 2 - (halfW * Math.cos(rad) - halfH * Math.sin(rad));
    let vy = height / 2 + (halfW * Math.sin(rad) + halfH * Math.cos(rad));

    if (options.position === 'top-left') {
      vx = 36;
      vy = 36 + options.fontSize;
    } else if (options.position === 'top-right') {
      vx = Math.max(24, width - textWidth - 36);
      vy = 36 + options.fontSize;
    } else if (options.position === 'bottom-left') {
      vx = 36;
      vy = Math.max(options.fontSize + 12, height - 36);
    } else if (options.position === 'bottom-right') {
      vx = Math.max(24, width - textWidth - 36);
      vy = Math.max(options.fontSize + 12, height - 36);
    }

    drawVisual(page, vx, vy);
  }

  const out = await pdf.save();
  return { bytes: out, pageCount: pages.length };
}

export interface SignClientOptions {
  signatureDataUrl: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  dateText?: string;
  includeAuditTrail?: boolean;
  signerName?: string;
  signerEmail?: string;
  locale?: string;
}

export async function signPdfClient(
  file: File,
  options: SignClientOptions,
): Promise<{ bytes: Uint8Array; certificateId?: string; sha256: string; pageCount: number }> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const inputBuffer = await file.arrayBuffer();
  const sha256 = await computeSha256Hex(inputBuffer);
  const pdf = await PDFDocument.load(inputBuffer, { ignoreEncryption: true });
  if (pdf.isEncrypted) {
    throw new Error('This PDF is password-protected — unlock it before signing.');
  }

  const pageIdx = Math.max(0, Math.min(pdf.getPageCount() - 1, options.pageNumber - 1));
  const page = pdf.getPage(pageIdx);
  const { width: pageWidth, height: pageHeight } = getVisualPageSize(page);

  const commaIdx = options.signatureDataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Invalid signature image data.');
  }
  const b64 = options.signatureDataUrl.slice(commaIdx + 1);
  const rawBinary = atob(b64);
  const imgBytes = new Uint8Array(rawBinary.length);
  for (let i = 0; i < rawBinary.length; i += 1) {
    imgBytes[i] = rawBinary.charCodeAt(i);
  }

  const embeddedImage = options.signatureDataUrl.includes('image/jpeg')
    ? await pdf.embedJpg(imgBytes)
    : await pdf.embedPng(imgBytes);

  const clampedVx = Math.max(0, Math.min(Math.max(0, pageWidth - options.width), options.x));
  const clampedVy = Math.max(0, Math.min(Math.max(0, pageHeight - options.height), options.y));
  // Fit inside the box without stretching, matching the on-screen preview.
  const fit = Math.min(options.width / embeddedImage.width, options.height / embeddedImage.height);
  const drawW = embeddedImage.width * fit;
  const drawH = embeddedImage.height * fit;
  const imgAnchor = visualBoxToPdf(
    page,
    clampedVx + (options.width - drawW) / 2,
    clampedVy + (options.height - drawH) / 2,
    drawW,
    drawH,
  );

  page.drawImage(embeddedImage, {
    x: imgAnchor.x,
    y: imgAnchor.y,
    width: drawW,
    height: drawH,
    rotate: degrees(imgAnchor.baseAngle),
  });

  if (options.dateText) {
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const dateVy = Math.min(pageHeight - 6, clampedVy + options.height + 14);
    const dateAnchor = visualPointToPdf(page, clampedVx, dateVy);
    const prepared = await createPdfTextWriter(pdf).prepare(options.dateText, font);
    prepared.draw(page, {
      x: dateAnchor.x,
      y: dateAnchor.y,
      size: 10,
      color: rgb(0.15, 0.18, 0.25),
      rotate: degrees(dateAnchor.baseAngle),
    });
  }

  let certificateId: string | undefined;
  if (options.includeAuditTrail) {
    certificateId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `PP-CERT-${crypto.randomUUID().toUpperCase()}`
        : `PP-CERT-${Date.now().toString(36).toUpperCase()}`;

    const { appendAuditTrailCertificatePage } = await import('@/lib/audit-trail-pdf');
    await appendAuditTrailCertificatePage(pdf, {
      certificateId,
      fileName: file.name,
      originalSha256: sha256,
      signedAtUtc: new Date().toISOString(),
      signedPageNumber: pageIdx + 1,
      signerName: options.signerName,
      signerEmail: options.signerEmail,
      locale: options.locale,
      executionMode: '100% Client-Side Browser (Zero Upload)',
    });
  }

  const bytes = await pdf.save();
  return { bytes, certificateId, sha256, pageCount: pdf.getPageCount() };
}

function escapeXmlCell(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Generates a real styled Microsoft Excel (.xlsx) workbook in browser memory using JSZip.
 */
export async function buildClientXlsxBlob(
  sheetName: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  numericCols: Set<number> = new Set(),
): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const safeSheetName = escapeXmlCell(sheetName.slice(0, 31) || 'Transactions');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${safeSheetName}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`,
  );

  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
  <fonts count="2">
    <font><name val="Calibri"/><sz val="11"/></font>
    <font><b/><name val="Calibri"/><sz val="11"/><color rgb="FFFFFFFF"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`,
  );

  const headerCells = headers
    .map((h, col) => `<c r="${colIndexToLetter(col)}1" t="inlineStr" s="1"><is><t>${escapeXmlCell(h)}</t></is></c>`)
    .join('');

  const dataRows = rows
    .map((row, rowIndex) => {
      const rNum = rowIndex + 2;
      const cells = row
        .map((cell, col) => {
          const ref = `${colIndexToLetter(col)}${rNum}`;
          if (numericCols.has(col) && typeof cell === 'number' && Number.isFinite(cell)) {
            return `<c r="${ref}" s="2"><v>${cell}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXmlCell(String(cell ?? ''))}</t></is></c>`;
        })
        .join('');
      return `<row r="${rNum}">${cells}</row>`;
    })
    .join('');

  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData><row r="1">${headerCells}</row>${dataRows}</sheetData>
</worksheet>`,
  );

  const u8 = await zip.generateAsync({ type: 'uint8array' });
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return new Blob([copy.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
