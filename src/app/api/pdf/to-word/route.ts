import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { extractPdfLines, extractPdfTextItems, type PdfTextItem } from '@/lib/pdf-text';

export const maxDuration = 60;
export const runtime = 'nodejs';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function median(values: number[]): number {
  if (values.length === 0) return 10.5;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

interface VisualRow {
  y: number;
  maxFont: number;
  minX: number;
  cells: Array<{ x: number; width: number; text: string }>;
}

function groupPageIntoVisualRows(pageItems: PdfTextItem[]): VisualRow[] {
  const nonEmpty = pageItems.filter((it) => it.str.trim().length > 0);
  if (nonEmpty.length === 0) return [];
  const sorted = [...nonEmpty].sort((a, b) => b.y - a.y || a.x - b.x);

  const clusters: PdfTextItem[][] = [];
  let cur: PdfTextItem[] = [];
  let curY = 0;

  for (const item of sorted) {
    const slop = Math.max(3.5, Math.max(item.height, cur[0]?.height || item.height) * 0.55);
    if (cur.length > 0 && Math.abs(item.y - curY) > slop) {
      clusters.push(cur);
      cur = [];
    }
    if (cur.length === 0) curY = item.y;
    cur.push(item);
  }
  if (cur.length > 0) clusters.push(cur);

  return clusters.map((rowItems) => {
    const leftToRight = [...rowItems].sort((a, b) => a.x - b.x);
    const cells: Array<{ x: number; width: number; text: string }> = [];
    let maxFont = 10;

    for (const item of leftToRight) {
      maxFont = Math.max(maxFont, item.height || 10);
      const token = item.str.trim();
      const prev = cells[cells.length - 1];
      const gap = prev ? item.x - (prev.x + prev.width) : 0;
      if (prev && gap <= Math.max(14, item.height * 1.45) && gap < 26) {
        const space = gap > 1.2 && !/\s$/.test(prev.text) ? ' ' : '';
        prev.text += space + token;
        prev.width = Math.max(prev.width, item.x + item.width - prev.x);
      } else {
        cells.push({ x: item.x, width: item.width, text: token });
      }
    }

    return {
      y: rowItems[0].y,
      maxFont,
      minX: cells[0]?.x ?? 0,
      cells,
    };
  });
}

function buildWordTableXml(tableRows: VisualRow[]): string {
  const maxCols = Math.min(
    12,
    Math.max(2, ...tableRows.map((r) => r.cells.length)),
  );
  // Collect representative X column stops from widest row
  const widest = tableRows.reduce((best, r) => (r.cells.length > best.cells.length ? r : best), tableRows[0]);
  const colStops = widest.cells.slice(0, maxCols).map((c) => c.x);

  let rowsXml = '';
  tableRows.forEach((row, rIdx) => {
    const aligned = Array.from({ length: colStops.length }, () => '');
    for (const cell of row.cells) {
      let bestCol = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      colStops.forEach((stop, cIdx) => {
        const dist = Math.abs(cell.x - stop);
        if (dist < bestDist) {
          bestDist = dist;
          bestCol = cIdx;
        }
      });
      aligned[bestCol] = aligned[bestCol] ? `${aligned[bestCol]} ${cell.text}` : cell.text;
    }

    const isHeader = rIdx === 0;
    const cellsXml = aligned
      .map((val) => {
        const escaped = escapeXml(val);
        const shading = isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF2FF"/>' : '';
        const runProps = isHeader
          ? '<w:rPr><w:b/><w:sz w:val="20"/><w:color w:val="1E293B"/></w:rPr>'
          : '<w:rPr><w:sz w:val="20"/></w:rPr>';
        return `<w:tc><w:tcPr>${shading}<w:tcMar><w:top w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after="40"/></w:pPr><w:r>${runProps}<w:t xml:space="preserve">${escaped}</w:t></w:r></w:p></w:tc>`;
      })
      .join('');

    rowsXml += `<w:tr>${cellsXml}</w:tr>`;
  });

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="5000" w:type="pct"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
      </w:tblBorders>
    </w:tblPr>
    ${rowsXml}
  </w:tbl><w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>`;
}

/**
 * Builds an editable, reflowable ECMA-376 .docx package with reconstructed tables,
 * font-scaled headings, merged multi-line paragraphs, bullet lists, and page breaks.
 */
async function buildStructuredDocxFromItems(items: PdfTextItem[], fallbackLines?: string[]): Promise<Buffer> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  );

  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
        <w:sz w:val="22"/>
        <w:color w:val="1E293B"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="0F172A"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:pPr><w:keepNext/><w:spacing w:before="220" w:after="100"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="1E3A8A"/></w:rPr>
  </w:style>
</w:styles>`,
  );

  let bodyXml = '';

  if (items.length > 0) {
    const bodyFontMedian = median(items.map((i) => i.height).filter((h) => h > 4 && h < 48));
    const byPage = new Map<number, PdfTextItem[]>();
    for (const item of items) {
      const arr = byPage.get(item.page) || [];
      arr.push(item);
      byPage.set(item.page, arr);
    }

    const pages = [...byPage.keys()].sort((a, b) => a - b);
    pages.forEach((pageNum, pIdx) => {
      if (pIdx > 0) {
        bodyXml += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      }

      const rows = groupPageIntoVisualRows(byPage.get(pageNum) || []);
      let i = 0;
      while (i < rows.length) {
        const row = rows[i];

        // 1. Detect multi-row aligned table block (at least 2 consecutive multi-cell rows)
        if (row.cells.length >= 2 && i + 1 < rows.length && rows[i + 1].cells.length >= 2) {
          const tableBlock: VisualRow[] = [row];
          let j = i + 1;
          while (j < rows.length && rows[j].cells.length >= 2 && tableBlock.length < 300) {
            tableBlock.push(rows[j]);
            j++;
          }
          bodyXml += buildWordTableXml(tableBlock);
          i = j;
          continue;
        }

        const lineText = row.cells.map((c) => c.text).join('   ').trim();
        if (!lineText) {
          i++;
          continue;
        }

        const isMajorHeading =
          row.maxFont >= bodyFontMedian * 1.38 ||
          (lineText.length < 65 && /^(?:\d+\.|[IVX]+\.)\s+[A-Z0-9\s&:/-]{3,}$/.test(lineText));
        const isSubHeading =
          !isMajorHeading &&
          (row.maxFont >= bodyFontMedian * 1.16 ||
            (lineText.length < 55 && /^[A-Z][A-Z0-9\s&:/-]{4,}$/.test(lineText)));
        const isBullet = /^[•●▪◦\-*]\s+/.test(lineText) || /^\d+[.)]\s+/.test(lineText);

        if (isMajorHeading) {
          const halfPts = Math.min(56, Math.max(28, Math.round(row.maxFont * 2)));
          bodyXml += `<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:spacing w:before="260" w:after="120"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${halfPts}"/></w:rPr><w:t>${escapeXml(lineText)}</w:t></w:r></w:p>`;
          i++;
          continue;
        }

        if (isSubHeading) {
          const halfPts = Math.min(44, Math.max(24, Math.round(row.maxFont * 2)));
          bodyXml += `<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="200" w:after="90"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${halfPts}"/></w:rPr><w:t>${escapeXml(lineText)}</w:t></w:r></w:p>`;
          i++;
          continue;
        }

        if (isBullet) {
          bodyXml += `<w:p><w:pPr><w:ind w:left="360" w:hanging="180"/><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(lineText)}</w:t></w:r></w:p>`;
          i++;
          continue;
        }

        // 2. Merge wrapped body lines into a single reflowable paragraph
        let paragraph = lineText;
        let prevY = row.y;
        let prevFont = row.maxFont;
        let k = i + 1;
        while (k < rows.length) {
          const next = rows[k];
          if (next.cells.length >= 2 && k + 1 < rows.length && rows[k + 1].cells.length >= 2) break;
          const nextText = next.cells.map((c) => c.text).join(' ').trim();
          if (!nextText) break;
          const dy = Math.abs(prevY - next.y);
          const nextIsHeading =
            next.maxFont >= bodyFontMedian * 1.16 ||
            /^[•●▪◦\-*]\s+/.test(nextText) ||
            (nextText.length < 55 && /^[A-Z0-9\s.:-]{5,}$/.test(nextText));
          if (nextIsHeading || dy > Math.max(22, prevFont * 1.85) || Math.abs(next.minX - row.minX) > 36) {
            break;
          }
          paragraph = paragraph.endsWith('-')
            ? `${paragraph.slice(0, -1)}${nextText}`
            : `${paragraph} ${nextText}`;
          prevY = next.y;
          prevFont = next.maxFont;
          k++;
          if (/[.!?:]$/.test(nextText) && dy > prevFont * 1.35) {
            break;
          }
        }

        bodyXml += `<w:p><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(paragraph)}</w:t></w:r></w:p>`;
        i = k;
      }
    });
  } else if (fallbackLines && fallbackLines.length > 0) {
    for (const line of fallbackLines.slice(0, 20_000)) {
      const escaped = escapeXml(line);
      const isHeading = line.length < 55 && /^[A-Z0-9\s:.-]{4,}$/.test(line);
      if (isHeading) {
        bodyXml += `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>${escaped}</w:t></w:r></w:p>`;
      } else {
        bodyXml += `<w:p><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">${escaped}</w:t></w:r></w:p>`;
      }
    }
  }

  if (!bodyXml) {
    bodyXml = '<w:p><w:r><w:t>No selectable text found in the original document.</w:t></w:r></w:p>';
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  zip.file('word/document.xml', documentXml);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export async function POST(request: NextRequest) {
  // Leaves time to build the response inside maxDuration.
  const ocrDeadline = Date.now() + 45_000;
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const layoutMode = ((formData.get('mode') as string | null) || 'reflow').toLowerCase();
    const ocrLang = (formData.get('lang') as string | null) || 'eng';

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { buffer } = opened;

    let docxBuffer: Buffer | null = null;
    let engine = 'reflow-docx';

    // When user explicitly picks "visual" frame layout, run LibreOffice writer_pdf_import
    if (layoutMode === 'visual') {
      try {
        const { convertWithLibreOffice } = await import('@/lib/libreoffice');
        docxBuffer = await convertWithLibreOffice(buffer, 'pdf', 'docx');
        engine = 'libreoffice-visual';
      } catch (error) {
        const { isLibreOfficeMissingError } = await import('@/lib/libreoffice');
        if (!isLibreOfficeMissingError(error)) {
          console.error('LibreOffice visual PDF to Word failed, falling back to reflow builder:', error);
        }
      }
    }

    if (!docxBuffer) {
      const items = await extractPdfTextItems(buffer).catch(() => [] as PdfTextItem[]);
      if (items.length > 0) {
        docxBuffer = await buildStructuredDocxFromItems(items);
        engine = 'reflow-docx';
      } else {
        let lines = await extractPdfLines(buffer).catch(() => [] as string[]);
        if (!lines.length) {
          const { ocrPdfLines, normalizeOcrLanguage } = await import('@/lib/pdf-ocr');
          lines = await ocrPdfLines(buffer, 10, normalizeOcrLanguage(ocrLang), ocrDeadline);
          engine = 'ocr-docx';
        }
        if (!lines.length) {
          return apiError('No selectable text found. OCR could not read this scan either.', 422);
        }
        docxBuffer = await buildStructuredDocxFromItems([], lines);
      }
    }

    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'converted';
    const fileName = `${sanitizeDownloadFileName(baseName)}.docx`;

    const visualFallback = layoutMode === 'visual' && engine !== 'libreoffice-visual';

    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, max-age=0',
        'x-convert-engine': engine,
        ...(visualFallback
          ? { 'x-convert-note': 'Visual layout was unavailable, so an editable text and table document was created instead.' }
          : {}),
      },
    });
  } catch (error) {
    console.error('PDF to Word error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to convert PDF to Word document'),
      pdfTextErrorStatus(error),
    );
  }
}
