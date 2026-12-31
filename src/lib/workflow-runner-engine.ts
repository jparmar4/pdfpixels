'use client';

import type { ClientRedactionItem } from '@/lib/client-pdf-redact';
import { normalizeHeicFile } from '@/lib/heic-client';
import { requestProcessedImage } from '@/lib/image-process-client';
import { fetchWithUploadProgress } from '@/lib/upload-with-progress';
import type { PiiCategory } from '@/lib/pii-patterns';

export interface WorkflowRuntimeConfig {
  batesPrefix?: string;
  batesStart?: number;
  contractParty?: string;
  signerName?: string;
  signerEmail?: string;
  protectPassword?: string;
  bankPdfPassword?: string;
  carrierPreset?: string;
  piiCategories?: PiiCategory[];
  customRedactTerm?: string;
}

export interface IntermediateCheckpoint {
  stepId: string;
  stepTitle: string;
  engineLabel: string;
  note: string;
  outputSize: number;
  summaryBadge: string;
  elapsedMs: number;
  previewImageUrl?: string;
  previewCsvRows?: string[][];
}

export interface PipelineExecutionResult {
  primaryFile: File;
  primaryUrl: string;
  companionFiles: Array<{ label: string; file: File; url: string }>;
  checkpoints: IntermediateCheckpoint[];
  sha256: string;
  formatLabel: string;
  pageCountOrDims: string;
  /** Replaces the recipe's download label when a step fell back. */
  outputLabel?: string;
}

export interface PipelineCallbacks {
  onStepStart: (stepIndex: number) => void;
  onStepComplete: (stepIndex: number, checkpoint: IntermediateCheckpoint) => void;
}

function fileFromBytes(bytes: Uint8Array | ArrayBuffer, name: string, type: string): File {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return new File([copy.buffer], name, { type });
}

function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function openPdfJsDoc(buffer: ArrayBuffer | Uint8Array) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return pdfjs.getDocument({
    data,
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
  }).promise;
}

/** A silently dropped exhibit or label is worse than a stopped run. */
function assertNoneSkipped(skipped: Array<{ name: string; reason: string }>) {
  if (skipped.length) throw new Error(`Could not include ${skipped.map((s) => `"${s.name}" (${s.reason.toLowerCase()})`).join(', ')}. Remove or fix it and try again.`);
}

async function loadEditablePdf(file: File) {
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true }).catch(() => {
    throw new Error(`"${file.name}" could not be read as a PDF. It may be damaged or empty.`);
  });
  if (pdf.isEncrypted) throw new Error(`"${file.name}" is password-protected. Unlock it first.`);
  return pdf;
}

async function readPdfText(file: File): Promise<string> {
  const doc = await openPdfJsDoc(await file.arrayBuffer());
  try {
    let text = '';
    for (let n = 1; n <= doc.numPages; n += 1) {
      const content = await (await doc.getPage(n)).getTextContent();
      text += `${content.items.map((i) => ('str' in i ? i.str : '')).join(' ')}\n`;
    }
    return text;
  } finally {
    await doc.destroy();
  }
}

async function renderPdfThumbAndCount(file: File): Promise<{ thumb?: string; pageCount: number }> {
  let pageCount = 1;
  try {
    const { PDFDocument } = await import('pdf-lib');
    const buffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
    pageCount = pdf.getPageCount();
    const doc = await openPdfJsDoc(buffer);
    try {
      const page = await doc.getPage(1);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = Math.min(1, 320 / Math.max(1, baseVp.width));
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        return { thumb: canvas.toDataURL('image/jpeg', 0.8), pageCount };
      }
      return { pageCount };
    } finally {
      await doc.destroy();
    }
  } catch {
    return { pageCount };
  }
}

async function rasterizePdfGrayscaleClient(file: File, highContrast: boolean): Promise<File> {
  const { PDFDocument } = await import('pdf-lib');
  const buffer = await file.arrayBuffer();
  const doc = await openPdfJsDoc(buffer);
  const outPdf = await PDFDocument.create();
  const dpiScale = highContrast ? 200 / 72 : 175 / 72;

  try {
    // Never drop pages: this replaces the whole document.
    const total = doc.numPages;
    for (let p = 1; p <= total; p += 1) {
      const page = await doc.getPage(p);
      const baseVp = page.getViewport({ scale: 1 });
      const renderVp = page.getViewport({ scale: dpiScale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(renderVp.width));
      canvas.height = Math.max(1, Math.round(renderVp.height));
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;

      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const v = highContrast ? (luma < 175 ? 0 : 255) : Math.round(luma);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
      }
      ctx.putImageData(img, 0, 0);

      const jpgBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode PDF page'))), 'image/jpeg', 0.9);
      });
      const embedded = await outPdf.embedJpg(await jpgBlob.arrayBuffer());
      const outPage = outPdf.addPage([baseVp.width, baseVp.height]);
      outPage.drawImage(embedded, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    }
  } finally {
    await doc.destroy();
  }

  const saved = await outPdf.save();
  return fileFromBytes(saved, file.name.replace(/\.pdf$/i, '-grayscale.pdf'), 'application/pdf');
}

async function flattenAndStripMetadataClient(file: File, pdfaTag = false): Promise<File> {
  const { PDFName } = await import('pdf-lib');
  const { flattenAnnotations } = await import('@/lib/pdf-flatten');
  const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
  const pdf = await loadEditablePdf(file);
  const writer = createPdfTextWriter(pdf);
  await flattenAnnotations(pdf, (values) => writer.fontForAll(values));
  if (!pdfaTag) {
    pdf.setTitle('');
    pdf.setAuthor('');
    pdf.setSubject('');
    pdf.setKeywords([]);
    pdf.setCreator('');
    pdf.setProducer('');
    try {
      pdf.catalog.delete(PDFName.of('Metadata'));
    } catch {
      // Ignore if absent
    }
  }
  const saved = await pdf.save({ useObjectStreams: false });
  return fileFromBytes(saved, file.name.replace(/\.pdf$/i, '-flattened.pdf'), 'application/pdf');
}

async function callBinaryPdfApi(endpoint: string, formData: FormData, fallbackName: string): Promise<File> {
  const res = await fetchWithUploadProgress(endpoint, formData);
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson?.error || `${endpoint} failed (${res.status})`);
  }
  const blob = await res.blob();
  return new File([blob], fallbackName, { type: 'application/pdf' });
}

/** Chooses the form fields that should receive the client's name. */
export function pickPartyFields<T>(fields: T[], nameOf: (field: T) => string): T[] {
  const norm = (f: T) => nameOf(f).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
  const other = /address|addr|street|city|state|zip|postal|country|e ?mail|phone|\btel\b|mobile|\bfax\b|date|dob|birth|title|\brole\b|position|signature|sign\b|initial|\bid\b|number|\bno\b|tax|\bein\b|\bvat\b|website|url|bank|account|project|file|user ?name|product|service|amount|\bfees?\b/;
  const counterparty = /freelancer|contractor|consultant|provider|vendor|supplier|designer|developer|seller|worker|employee|witness|agent/;
  const usable = fields.filter((f) => !other.test(norm(f)) && !counterparty.test(norm(f)));
  const client = usable.filter((f) => /client|customer|buyer|hirer|employer/.test(norm(f)));
  if (client.length) {
    const named = client.filter((f) => /name/.test(norm(f)));
    return named.length ? named : client.slice(0, 1);
  }
  const generic = usable.filter((f) => /\bparty\b|\bname\b|company|organi[sz]ation/.test(norm(f)));
  return generic.slice(0, 1);
}

/** Finds clear space for the signature near the bottom of the page. */
async function findSignatureSpot(file: File, pageNumber: number, w: number, h: number): Promise<{ x: number; y: number } | null | undefined> {
  try {
    const doc = await openPdfJsDoc(await file.arrayBuffer());
    try {
      const page = await doc.getPage(pageNumber);
      const vp = page.getViewport({ scale: 1 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(vp.width);
      canvas.height = Math.ceil(vp.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return undefined;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const W = canvas.width, H = canvas.height;
      // Summed-area table of inked pixels.
      const sum = new Uint32Array((W + 1) * (H + 1));
      for (let y = 0; y < H; y++) {
        let run = 0;
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          if (data[i] + data[i + 1] + data[i + 2] < 690) run++;
          sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + run;
        }
      }
      const boxH = h + 22; // room for the date line
      const ink = (x: number, y: number) => {
        const x0 = Math.max(0, x - 6), y0 = Math.max(0, y - 6), x1 = Math.min(W, x + w + 6), y1 = Math.min(H, y + boxH + 4);
        return sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0];
      };
      const xs = [W - w - 60, 60, Math.round((W - w) / 2)].filter((x) => x >= 0 && x + w <= W);
      // Prefer the lowest clear spot, but sit just under the content when the lower page is empty.
      for (const x of xs) {
        let found = -1;
        for (let y = H - boxH - 30; y >= H * 0.3; y -= 4) {
          if (ink(x, y) <= 12) { if (found < 0) found = y; }
          else if (found >= 0) return { x, y: Math.min(found, y + 24) };
        }
        if (found >= 0) return { x, y: found };
      }
      return null;
    } finally {
      await doc.destroy();
    }
  } catch {
    return undefined;
  }
}

async function fillAcroFormClient(file: File, partyName: string): Promise<{ file: File; filledCount: number }> {
  const party = partyName.trim();
  if (!party) return { file, filledCount: 0 };
  const { PDFTextField, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
  const { getVisualPageSize, visualPointToPdf } = await import('@/lib/pdf-page-rotation');
  const pdf = await loadEditablePdf(file);
  const writer = createPdfTextWriter(pdf);
  let filledCount = 0;
  try {
    const form = pdf.getForm();
    const formFont = await writer.fontForAll([party]);
    // Only empty party fields; existing values and choices stay untouched.
    const empty = form.getFields().filter((f): f is import('pdf-lib').PDFTextField => f instanceof PDFTextField && !f.getText());
    for (const field of pickPartyFields(empty, (f) => f.getName())) {
      field.setText(party);
      if (formFont) field.updateAppearances(formFont);
      filledCount += 1;
    }
  } catch {
    // Ignore non-AcroForm contracts
  }

  if (filledCount === 0) {
    const page = pdf.getPage(0);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const label = await writer.prepare(`Contract Party: ${party}`, font);
    const at = visualPointToPdf(page, 40, getVisualPageSize(page).height - 28);
    label.draw(page, { x: at.x, y: at.y, size: 9, color: rgb(0.2, 0.25, 0.35), rotate: degrees(at.baseAngle) });
    filledCount = 1;
  }

  const saved = await pdf.save();
  return { file: fileFromBytes(saved, file.name.replace(/\.pdf$/i, '-filled.pdf'), 'application/pdf'), filledCount };
}

async function buildTypedSignaturePng(name: string): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable for signature');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = 'italic 44px Georgia, serif';
  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'middle';
  const measured = ctx.measureText(name.trim()).width;
  if (measured > 470) ctx.font = `italic ${Math.floor((44 * 470) / measured)}px Georgia, serif`;
  ctx.fillText(name.trim(), 24, 70);
  return canvas.toDataURL('image/png');
}

async function loadImageElementFromFile(file: File): Promise<{ img: HTMLImageElement; objectUrl: string; normalized: File }> {
  const normalized = await normalizeHeicFile(file);
  const objectUrl = URL.createObjectURL(normalized);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Unable to decode image ${file.name}`));
    el.src = objectUrl;
  });
  return { img, objectUrl, normalized };
}

async function imageFileToLetterPdf(file: File): Promise<File> {
  const { img, objectUrl } = await loadImageElementFromFile(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1200;
    canvas.height = img.naturalHeight || 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const jpgBlob = await new Promise<Blob>((res, rej) => {
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Image JPEG conversion failed'))), 'image/jpeg', 0.9);
    });
    const { PDFDocument } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const embedded = await doc.embedJpg(await jpgBlob.arrayBuffer());
    const page = doc.addPage([612, 792]);
    const margin = 36;
    const maxW = 612 - margin * 2;
    const maxH = 792 - margin * 2;
    const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    page.drawImage(embedded, {
      x: (612 - drawW) / 2,
      y: (792 - drawH) / 2,
      width: drawW,
      height: drawH,
    });
    const saved = await doc.save();
    return fileFromBytes(saved, `${file.name.replace(/\.[^.]+$/, '')}.pdf`, 'application/pdf');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function assembleUscisPacketClient(pdfFiles: File[]): Promise<{ file: File; totalPages: number }> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
  const { getVisualPageSize, visualPointToPdf } = await import('@/lib/pdf-page-rotation');
  const out = await PDFDocument.create();
  const writer = createPdfTextWriter(out);
  const font = await out.embedFont(StandardFonts.Helvetica);
  const bold = await out.embedFont(StandardFonts.HelveticaBold);
  const entries: Array<{ exhibit: string; title: string; startPage: number; pageCount: number }> = [];

  const perPage = 28;
  const tocPages = Array.from({ length: Math.max(1, Math.ceil(pdfFiles.length / perPage)) }, () => out.addPage([612, 792]));
  let runningPage = tocPages.length + 1;

  for (let idx = 0; idx < pdfFiles.length; idx += 1) {
    const src = await loadEditablePdf(pdfFiles[idx]);
    const indices = src.getPageIndices();
    const exhibit = `Exhibit ${String.fromCharCode(65 + (idx % 26))}${idx >= 26 ? Math.floor(idx / 26) : ''}`;
    entries.push({
      exhibit,
      title: pdfFiles[idx].name,
      startPage: runningPage,
      pageCount: indices.length,
    });
    const copied = await out.copyPages(src, indices);
    copied.forEach((p, pageIdx) => {
      const { width, height } = getVisualPageSize(p);
      const stamp = `${exhibit} · Page ${pageIdx + 1}/${indices.length}`;
      const at = visualPointToPdf(p, Math.max(12, width - 24 - bold.widthOfTextAtSize(stamp, 8.5)), height - 20);
      p.drawText(stamp, {
        x: at.x,
        y: at.y,
        rotate: degrees(at.baseAngle),
        size: 8.5,
        font: bold,
        color: rgb(0.12, 0.25, 0.45),
      });
      out.addPage(p);
    });
    runningPage += indices.length;
  }

  for (const [i, tocPage] of tocPages.entries()) {
    tocPage.drawText('USCIS EVIDENCE PACKET — TABLE OF CONTENTS', {
      x: 48,
      y: 740,
      size: 14,
      font: bold,
      color: rgb(0.08, 0.14, 0.25),
    });
    let y = 700;
    for (const row of entries.slice(i * perPage, (i + 1) * perPage)) {
      const line = await writer.prepare(`${row.exhibit}: ${row.title.slice(0, 48)}  (p. ${row.startPage}, ${row.pageCount} pg)`, font);
      line.draw(tocPage, { x: 48, y, size: Math.min(10, 516 / Math.max(1, line.width(1))), color: rgb(0.15, 0.18, 0.25) });
      y -= 22;
    }
  }

  const saved = await out.save();
  return {
    file: fileFromBytes(saved, 'uscis-evidence-packet.pdf', 'application/pdf'),
    totalPages: out.getPageCount(),
  };
}

async function removeBgWithClientFallback(file: File): Promise<{ file: File; engine: string }> {
  const normalized = await normalizeHeicFile(file);
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 60_000);
    const fd = new FormData();
    fd.append('image', normalized);
    fd.append('tool', 'remove-background');
    fd.append('mode', 'balanced');
    const res = await fetchWithUploadProgress('/api/ai', fd, undefined, controller.signal).finally(() =>
      window.clearTimeout(timeoutId),
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.imageUrl) {
      const pngBlob = await (await fetch(data.imageUrl)).blob();
      return {
        file: new File([pngBlob], normalized.name.replace(/\.[^.]+$/, '-cutout.png'), { type: 'image/png' }),
        engine: 'ONNX AI Cutout (/api/ai)',
      };
    }
  } catch {
    // Fall back to deterministic corner-backdrop keying below
  }

  const { img, objectUrl } = await loadImageElementFromFile(normalized);
  try {
    const fit = Math.min(1, 2000 / Math.max(img.naturalWidth || 800, img.naturalHeight || 800));
    const w = Math.max(1, Math.round((img.naturalWidth || 800) * fit));
    const h = Math.max(1, Math.round((img.naturalHeight || 800) * fit));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const r0 = data[0];
    const g0 = data[1];
    const b0 = data[2];
    for (let i = 0; i < data.length; i += 4) {
      const dr = Math.abs(data[i] - r0);
      const dg = Math.abs(data[i + 1] - g0);
      const db = Math.abs(data[i + 2] - b0);
      if (dr + dg + db < 42) {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'),
    );
    return {
      file: new File([blob], normalized.name.replace(/\.[^.]+$/, '-cutout.png'), { type: 'image/png' }),
      engine: 'Basic color removal (AI unavailable)',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Bounds of the visible subject, ignoring transparent margins. */
function opaqueBounds(img: HTMLImageElement, iw: number, ih: number) {
  const full = { x: 0, y: 0, w: iw, h: ih };
  const k = Math.min(1, 800 / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return full;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > 40) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < x0 || (x1 - x0) * (y1 - y0) < w * h * 0.005) return full;
  const sx = Math.max(0, (x0 - 1) / k), sy = Math.max(0, (y0 - 1) / k);
  return { x: sx, y: sy, w: Math.min(iw, (x1 + 2) / k) - sx, h: Math.min(ih, (y1 + 2) / k) - sy };
}

async function withDpi(file: File, dpi: number, name = file.name): Promise<File> {
  const { setImageDpi } = await import('@/lib/image-metadata');
  const bytes = setImageDpi(new Uint8Array(await file.arrayBuffer()), dpi);
  return bytes ? fileFromBytes(bytes, name, file.type) : new File([file], name, { type: file.type });
}

/** Frames head and shoulders with the server's face detection. */
async function framePortrait(cutout: File, size: number): Promise<{ file: File; previewUrl: string } | null> {
  try {
    const { img, objectUrl } = await loadImageElementFromFile(cutout);
    const canvas = document.createElement('canvas');
    // Add white headroom when the hair is close to the top edge.
    const subject = opaqueBounds(img, img.naturalWidth, img.naturalHeight);
    const pad = Math.max(0, Math.round(img.naturalHeight * 0.15 - subject.y));
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight + pad;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, pad);
    URL.revokeObjectURL(objectUrl);
    const flat = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.95));
    if (!flat) return null;
    const fd = new FormData();
    fd.append('image', new File([flat], 'portrait.jpg', { type: 'image/jpeg' }));
    fd.append('format', 'jpg');
    fd.append('width', String(size));
    fd.append('height', String(size));
    fd.append('fit', 'cover');
    fd.append('framing', 'face');
    fd.append('withoutEnlargement', 'false');
    fd.append('quality', '94');
    const res = await requestProcessedImage(fd);
    const blob = await (await fetch(res.imageUrl)).blob();
    return { file: new File([blob], cutout.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }), previewUrl: res.imageUrl };
  } catch {
    return null;
  }
}

async function compositeOnWhiteCanvas(
  file: File,
  targetW: number,
  targetH: number,
  fillRatio: number,
  cropMode: 'contain' | 'cover-top',
  mime: 'image/png' | 'image/jpeg',
): Promise<{ file: File; previewUrl: string }> {
  const { img, objectUrl } = await loadImageElementFromFile(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);

    const iw = img.naturalWidth || targetW;
    const ih = img.naturalHeight || targetH;
    if (cropMode === 'contain') {
      const box = opaqueBounds(img, iw, ih);
      const scale = Math.min((targetW * fillRatio) / box.w, (targetH * fillRatio) / box.h);
      const dw = box.w * scale;
      const dh = box.h * scale;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, box.x, box.y, box.w, box.h, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
    } else {
      const scale = Math.max(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (targetW - dw) / 2;
      const dy = Math.max(targetH - dh, -(dh - targetH) * 0.18);
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Canvas encode failed'))), mime, 0.94),
    );
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    return {
      file: new File([blob], file.name.replace(/\.[^.]+$/, `-${targetW}x${targetH}.${ext}`), { type: mime }),
      previewUrl: canvas.toDataURL('image/jpeg', 0.85),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function compressWebpUnderTarget(file: File, targetKb = 150): Promise<{ file: File; previewUrl: string; engine: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20_000);
    const fd = new FormData();
    fd.append('image', file);
    fd.append('format', 'webp');
    fd.append('width', '2000');
    fd.append('height', '2000');
    fd.append('targetSize', String(targetKb));
    fd.append('responseType', 'binary');
    const res = await requestProcessedImage(fd, undefined, controller.signal).finally(() =>
      window.clearTimeout(timeoutId),
    );
    const blob = await (await fetch(res.imageUrl)).blob();
    if (blob.size <= targetKb * 1024) {
      const out = new File([blob], file.name.replace(/\.[^.]+$/, '-studio.webp'), { type: 'image/webp' });
      return { file: out, previewUrl: res.imageUrl, engine: 'Sharp Binary Pipeline (/api/image/process)' };
    }
  } catch {
    // Fall back to iterative WebP encoding in canvas
  }

  const { img, objectUrl } = await loadImageElementFromFile(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2000;
    canvas.height = 2000;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 2000, 2000);
    ctx.drawImage(img, 0, 0, 2000, 2000);

    let bestBlob: Blob | null = null;
    for (const q of [0.88, 0.78, 0.68, 0.56, 0.44, 0.32, 0.22]) {
      const candidate = await new Promise<Blob>((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error('WebP encode failed'))), 'image/webp', q),
      );
      bestBlob = candidate;
      if (candidate.size <= targetKb * 1024) break;
    }
    if (!bestBlob) throw new Error('WebP export failed');
    return {
      file: new File([bestBlob], file.name.replace(/\.[^.]+$/, bestBlob.type === 'image/webp' ? '-studio.webp' : '-studio.png'), { type: bestBlob.type }),
      previewUrl: canvas.toDataURL('image/webp', 0.8),
      engine: 'Browser WebP Encoder',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function buildWalgreensPrintSheet(single2x2File: File): Promise<{ file: File; previewUrl: string }> {
  const { img, objectUrl } = await loadImageElementFromFile(single2x2File);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1800; // 6 in @ 300 DPI
    canvas.height = 1200; // 4 in @ 300 DPI
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1800, 1200);

    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const x = col * 600;
        const y = row * 600;
        ctx.drawImage(img, x, y, 600, 600);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 598, 598);
      }
    }

    const rawBlob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Sheet encode failed'))), 'image/jpeg', 0.95),
    );
    const finalFile = await withDpi(new File([rawBlob], 'passport-4x6-walgreens-sheet.jpg', { type: 'image/jpeg' }), 300);

    return { file: finalFile, previewUrl: canvas.toDataURL('image/jpeg', 0.85) };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function generateSampleFilesForRecipe(slug: string): Promise<File[]> {
  if (slug === 'ecommerce-product-photo-studio' || slug === 'us-passport-photo-print-sheet') {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 720, 720);
      if (slug === 'us-passport-photo-print-sheet') {
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(360, 270, 120, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(210, 410, 300, 260);
      } else {
        ctx.fillStyle = '#4f46e5';
        ctx.fillRect(200, 180, 320, 380);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('PRODUCT', 280, 380);
      }
    }
    const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));
    return [new File([blob], slug === 'us-passport-photo-print-sheet' ? 'sample-portrait.png' : 'sample-product.png', { type: 'image/png' })];
  }

  const { PDFDocument, StandardFonts } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pg = doc.addPage([612, 792]);

  if (slug === 'bookkeeper-bank-statement-cleanse') {
    const drawRow = (y: number, cols: string[]) => {
      const xs = [40, 120, 320, 410, 500];
      cols.forEach((txt, idx) => {
        if (txt) pg.drawText(txt, { x: xs[idx], y, font, size: 10.5 });
      });
    };
    pg.drawText('Account Number: 123456789012  SSN: 123-45-6789', { x: 40, y: 750, font, size: 10 });
    drawRow(720, ['Date', 'Description', 'Debit', 'Credit', 'Balance']);
    drawRow(690, ['02/01/2026', 'Stripe Payout Acct 9988776655', '', '2450.00', '9450.00']);
    drawRow(660, ['02/03/2026', 'AWS Cloud Hosting Payment', '149.00', '', '9301.00']);
  } else if (slug === 'gdpr-hipaa-document-sanitization') {
    doc.setTitle('Confidential Medical Record');
    doc.setAuthor('Internal Compliance Dept');
    pg.drawText('Patient Record — HIPAA Sensitive Extract', { x: 54, y: 730, font, size: 13 });
    pg.drawText('Taxpayer SSN: 123-45-6789', { x: 54, y: 690, font, size: 11.5 });
    pg.drawText('Wire IBAN: DE89370400440532013000', { x: 54, y: 660, font, size: 11.5 });
    pg.drawText('Email: patient@example.org', { x: 54, y: 630, font, size: 11.5 });
  } else if (slug === 'thermal-shipping-label-batch-prep') {
    pg.drawText('USPS PRIORITY MAIL 4x6 SHIPPING LABEL', { x: 56, y: 680, font, size: 14 });
    pg.drawText('TRACKING #: 9400 1118 9956 2201', { x: 56, y: 580, font, size: 12 });
  } else {
    pg.drawText(`PdfPixels Workflow Sample (${slug})`, { x: 56, y: 720, font, size: 14 });
    pg.drawText('Clause 1: Standard service terms and exhibits attached herein.', { x: 56, y: 670, font, size: 11 });
  }

  const saved = await doc.save();
  return [fileFromBytes(saved, `sample-${slug}.pdf`, 'application/pdf')];
}

export async function executeWorkflowRecipe(
  slug: string,
  files: File[],
  config: WorkflowRuntimeConfig,
  callbacks: PipelineCallbacks,
): Promise<PipelineExecutionResult> {
  if (files.length === 0) throw new Error('Please upload at least one file to start the pipeline.');
  const [{ computeSha256Hex, mergePdfsClient, signPdfClient }, { redactPdfCanvasClient, scanPdfPiiClient }, { PDFDocument }] =
    await Promise.all([
      import('@/lib/client-pdf-ops'),
      import('@/lib/client-pdf-redact'),
      import('pdf-lib'),
    ]);
  const checkpoints: IntermediateCheckpoint[] = [];
  const companionFiles: Array<{ label: string; file: File; url: string }> = [];

  const recordStep = (index: number, cp: IntermediateCheckpoint) => {
    checkpoints.push(cp);
    callbacks.onStepComplete(index, cp);
  };

  if (slug === 'federal-court-pacer-pdf-prep') {
    // Step 0: Merge
    callbacks.onStepStart(0);
    let t0 = performance.now();
    const merged = await mergePdfsClient(files);
    assertNoneSkipped(merged.skipped);
    let current = fileFromBytes(merged.bytes, 'pacer-merged.pdf', 'application/pdf');
    let preview = await renderPdfThumbAndCount(current);
    recordStep(0, {
      stepId: 'merge',
      stepTitle: 'Merge Exhibits & Filings',
      engineLabel: 'Browser (pdf-lib)',
      note: `Merged ${files.length} file(s) into ${merged.pageCount} pages`,
      outputSize: current.size,
      summaryBadge: `${merged.pageCount} pages`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    // Step 1: Grayscale
    callbacks.onStepStart(1);
    t0 = performance.now();
    let gsEngine = 'Server Ghostscript Grayscale';
    try {
      const fd = new FormData();
      fd.append('file', current);
      current = await callBinaryPdfApi('/api/pdf/grayscale', fd, 'pacer-grayscale.pdf');
    } catch {
      current = await rasterizePdfGrayscaleClient(current, false);
      gsEngine = 'Browser Canvas 175 DPI Grayscale';
    }
    preview = await renderPdfThumbAndCount(current);
    recordStep(1, {
      stepId: 'grayscale',
      stepTitle: 'Grayscale 300 DPI Normalize',
      engineLabel: gsEngine,
      note: 'Normalized stream to monochrome grayscale',
      outputSize: current.size,
      summaryBadge: formatBytesShort(current.size),
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    // Step 2: Bates Numbering
    callbacks.onStepStart(2);
    t0 = performance.now();
    const batesFd = new FormData();
    batesFd.append('file', current);
    batesFd.append('prefix', config.batesPrefix || 'FED-');
    batesFd.append('startNumber', String(Math.max(1, config.batesStart || 1)));
    batesFd.append('padding', '6');
    batesFd.append('position', 'bottom-right');
    current = await callBinaryPdfApi('/api/pdf/bates-numbering', batesFd, 'pacer-bates.pdf');
    const firstBates = `${config.batesPrefix || 'FED-'}${String(Math.max(1, config.batesStart || 1)).padStart(6, '0')}`;
    preview = await renderPdfThumbAndCount(current);
    recordStep(2, {
      stepId: 'bates',
      stepTitle: 'Sequential Bates Numbering',
      engineLabel: 'Server Bates Stamping API',
      note: `Stamped ${firstBates}+ on ${preview.pageCount} page(s)`,
      outputSize: current.size,
      summaryBadge: `${firstBates}+`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    // Step 3: Flatten & PDF/A
    callbacks.onStepStart(3);
    t0 = performance.now();
    let pdfaEngine = 'Server PDF/A Archival API';
    let isPdfa = true;
    current = await flattenAndStripMetadataClient(current, true);
    try {
      const pdfaFd = new FormData();
      pdfaFd.append('file', current);
      pdfaFd.append('conformance', '2b');
      current = await callBinaryPdfApi('/api/pdf/to-pdfa', pdfaFd, 'pacer-court-ready-pdfa.pdf');
    } catch {
      isPdfa = false;
      pdfaEngine = 'Flattened in browser';
    }
    preview = await renderPdfThumbAndCount(current);
    recordStep(3, {
      stepId: 'pdfa',
      stepTitle: 'Flatten & PDF/A Archival',
      engineLabel: pdfaEngine,
      note: isPdfa ? 'Flattened and converted to PDF/A-2b' : 'Flattened only. PDF/A conversion was unavailable, so try again later.',
      outputSize: current.size,
      summaryBadge: `${preview.pageCount} pages · ${isPdfa ? 'PDF/A' : 'Not PDF/A'}`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    const sha256 = await computeSha256Hex(await current.arrayBuffer());
    return {
      primaryFile: current,
      primaryUrl: URL.createObjectURL(current),
      companionFiles,
      checkpoints,
      sha256,
      formatLabel: isPdfa ? 'PDF/A' : 'PDF',
      outputLabel: isPdfa ? undefined : 'Download PDF (not PDF/A)',
      pageCountOrDims: `${preview.pageCount} page(s)`,
    };
  }

  if (slug === 'freelance-contract-sign-and-lock') {
    let current = files[0];
    const signer = (config.signerName || '').trim();
    const pwd = (config.protectPassword || '').trim();
    if (!signer) throw new Error('Enter the signer name before running this workflow.');
    if (pwd && pwd.length < 4) throw new Error('The lock password needs at least 4 characters.');
    callbacks.onStepStart(0);
    let t0 = performance.now();
    const filled = await fillAcroFormClient(current, config.contractParty || '');
    current = filled.file;
    let preview = await renderPdfThumbAndCount(current);
    recordStep(0, {
      stepId: 'fill',
      stepTitle: 'Fill Contract Form Fields',
      engineLabel: 'Browser (pdf-lib)',
      note: `Populated ${filled.filledCount} contract field(s)`,
      outputSize: current.size,
      summaryBadge: `${filled.filledCount} field(s)`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    callbacks.onStepStart(1);
    t0 = performance.now();
    const { getVisualPageSize } = await import('@/lib/pdf-page-rotation');
    const contract = await loadEditablePdf(current);
    let lastPage = contract.getPageCount();
    const lastSize = getVisualPageSize(contract.getPage(lastPage - 1));
    let spot = await findSignatureSpot(current, lastPage, 190, 54);
    const addedPage = spot === null;
    if (addedPage) {
      // A full last page gets a signature page, so nothing is covered.
      const { StandardFonts, rgb } = await import('pdf-lib');
      const bold = await contract.embedFont(StandardFonts.HelveticaBold);
      const sigPage = contract.addPage([lastSize.width, lastSize.height]);
      sigPage.drawText('Signature page', { x: 60, y: lastSize.height - 80, size: 14, font: bold, color: rgb(0.1, 0.12, 0.2) });
      current = fileFromBytes(await contract.save(), current.name, 'application/pdf');
      lastPage += 1;
      spot = { x: 60, y: 110 };
    }
    const sigPng = await buildTypedSignaturePng(signer);
    const signed = await signPdfClient(current, {
      signatureDataUrl: sigPng,
      pageNumber: lastPage,
      x: spot?.x ?? lastSize.width - 250,
      y: spot?.y ?? lastSize.height - 130,
      width: 190,
      height: 54,
      dateText: `Signed ${new Date().toLocaleDateString('en-CA')}`,
      includeAuditTrail: true,
      signerName: signer,
      signerEmail: config.signerEmail,
    });
    current = fileFromBytes(signed.bytes, current.name.replace(/\.pdf$/i, '-signed.pdf'), 'application/pdf');
    preview = await renderPdfThumbAndCount(current);
    recordStep(1, {
      stepId: 'sign',
      stepTitle: 'Sign PDF + SHA-256 Audit Certificate',
      engineLabel: 'Browser ESIGN Engine (Zero Upload)',
      note: `${addedPage ? 'The last page was full, so the signature went on a new page. ' : ''}Certificate ${signed.certificateId} appended`,
      outputSize: current.size,
      summaryBadge: `Cert ${signed.certificateId?.slice(0, 16) ?? ''}`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    callbacks.onStepStart(2);
    t0 = performance.now();
    current = await flattenAndStripMetadataClient(current, true);
    let lockEngine = 'Flattened (Browser)';
    if (pwd) {
      const fd = new FormData();
      fd.append('file', current);
      fd.append('action', 'protect');
      fd.append('password', pwd);
      // Failing here is safer than handing back an unprotected file.
      current = await callBinaryPdfApi('/api/pdf/protect', fd, current.name.replace(/\.pdf$/i, '-locked.pdf'));
      lockEngine = 'Password-protected PDF';
    }
    preview = await renderPdfThumbAndCount(current);
    recordStep(2, {
      stepId: 'lock',
      stepTitle: 'Flatten & Protect PDF',
      engineLabel: lockEngine,
      note: pwd ? 'Flattened & encrypted with password' : 'Flattened form fields. No password set.',
      outputSize: current.size,
      summaryBadge: `${preview.pageCount} pages`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    return {
      primaryFile: current,
      primaryUrl: URL.createObjectURL(current),
      companionFiles,
      checkpoints,
      sha256: signed.sha256,
      formatLabel: 'Signed PDF',
      pageCountOrDims: `${preview.pageCount} page(s)`,
    };
  }

  if (slug === 'uscis-immigration-packet-builder') {
    callbacks.onStepStart(0);
    let t0 = performance.now();
    const convertedPdfs: File[] = [];
    let imgCount = 0;
    for (const f of files) {
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        convertedPdfs.push(f);
      } else {
        convertedPdfs.push(await imageFileToLetterPdf(f));
        imgCount += 1;
      }
    }
    let firstThumb = await renderPdfThumbAndCount(convertedPdfs[0]);
    recordStep(0, {
      stepId: 'photos-to-pdf',
      stepTitle: 'Convert HEIC / JPG Evidence to PDF',
      engineLabel: 'Hybrid Image -> Letter PDF',
      note: `Normalized ${imgCount} image(s) + ${convertedPdfs.length - imgCount} PDF(s)`,
      outputSize: convertedPdfs.reduce((s, f) => s + f.size, 0),
      summaryBadge: `${convertedPdfs.length} doc(s)`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: firstThumb.thumb,
    });

    callbacks.onStepStart(1);
    t0 = performance.now();
    const packet = await assembleUscisPacketClient(convertedPdfs);
    let current = packet.file;
    firstThumb = await renderPdfThumbAndCount(current);
    recordStep(1, {
      stepId: 'merge-toc',
      stepTitle: 'Merge Packet + Exhibit TOC',
      engineLabel: 'Browser Exhibit Binder (pdf-lib)',
      note: `Built Page 1 Exhibit TOC + ${packet.totalPages} total pages`,
      outputSize: current.size,
      summaryBadge: `${packet.totalPages} pages`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: firstThumb.thumb,
    });

    callbacks.onStepStart(2);
    t0 = performance.now();
    let compressEngine = 'Size check';
    if (current.size > 4 * 1024 * 1024) {
      try {
        const fd = new FormData();
        fd.append('file', current);
        fd.append('level', current.size > 12_000_000 ? 'extreme' : 'recommended');
        const compressed = await callBinaryPdfApi('/api/pdf/compress', fd, 'uscis-evidence-packet.pdf');
        if (compressed.size < current.size) {
          current = compressed;
          compressEngine = 'Ghostscript USCIS Optimizer';
        }
      } catch {
        // The size check below reports the result.
      }
    }
    recordStep(2, {
      stepId: 'compress-24mb',
      stepTitle: 'Check & Compress Toward 12 MB',
      engineLabel: compressEngine,
      note: `Final packet: ${formatBytesShort(current.size)} (${current.size > 12_000_000 ? 'over 12 MB, split it before uploading' : 'under 12 MB'})`,
      outputSize: current.size,
      summaryBadge: formatBytesShort(current.size),
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: firstThumb.thumb,
    });

    const sha256 = await computeSha256Hex(await current.arrayBuffer());
    return {
      primaryFile: current,
      primaryUrl: URL.createObjectURL(current),
      companionFiles,
      checkpoints,
      sha256,
      formatLabel: 'USCIS PDF',
      pageCountOrDims: `${packet.totalPages} page(s)`,
    };
  }

  if (slug === 'bookkeeper-bank-statement-cleanse') {
    let workingPdf = files[0];
    callbacks.onStepStart(0);
    let t0 = performance.now();
    let unlockNote = 'Statement is unencrypted (verified locally)';
    let unlockEngine = 'Browser Encryption Check';
    const checkPdf = await PDFDocument.load(await workingPdf.arrayBuffer(), { ignoreEncryption: true }).catch(() => null);
    if (checkPdf?.isEncrypted) {
      const fd = new FormData();
      fd.append('file', workingPdf);
      fd.append('action', 'unlock');
      if (config.bankPdfPassword) fd.append('password', config.bankPdfPassword);
      try {
        workingPdf = await callBinaryPdfApi('/api/pdf/protect', fd, workingPdf.name.replace(/\.pdf$/i, '-unlocked.pdf'));
      } catch (err) {
        if (!config.bankPdfPassword) throw new Error('This statement is password-protected. Enter its password and try again.');
        throw err;
      }
      unlockNote = 'Decrypted statement PDF';
      unlockEngine = 'PDF Decryption API';
    }
    let pdfThumb = await renderPdfThumbAndCount(workingPdf);
    recordStep(0, {
      stepId: 'unlock',
      stepTitle: 'Unlock Encrypted Statement PDF',
      engineLabel: unlockEngine,
      note: unlockNote,
      outputSize: workingPdf.size,
      summaryBadge: 'Unlocked',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: pdfThumb.thumb,
    });

    callbacks.onStepStart(1);
    t0 = performance.now();
    const parseFd = new FormData();
    parseFd.append('file', workingPdf);
    parseFd.append('format', 'json');
    const parseRes = await fetchWithUploadProgress('/api/pdf/bank-statement-to-excel', parseFd);
    const parseJson = await parseRes.json().catch(() => ({}));
    if (!parseRes.ok || !Array.isArray(parseJson.transactions) || parseJson.transactions.length === 0) {
      throw new Error(parseJson?.error || 'Could not detect transaction rows in this bank statement PDF.');
    }
    const parsedRows = parseJson.transactions as Array<{ date: string; description: string; debit: string; credit: string }>;
    const amountOf = (r: { debit: string; credit: string }) => {
      const clean = (v: string) => String(v || '').replace(/[^\d.]/g, '');
      if (Number(clean(r.credit))) return clean(r.credit);
      return Number(clean(r.debit)) ? `-${clean(r.debit)}` : '0.00';
    };
    // QuickBooks rejects balance-only rows.
    const rawRows = parsedRows.filter((r) => amountOf(r) !== '0.00');
    if (!rawRows.length) throw new Error('Could not detect transaction rows in this bank statement PDF.');
    recordStep(1, {
      stepId: 'extract-qbo',
      stepTitle: 'Extract QuickBooks Online CSV',
      engineLabel: 'Server Financial Statement Parser',
      note: `Extracted ${rawRows.length} ledger transactions`,
      outputSize: JSON.stringify(rawRows).length,
      summaryBadge: `${rawRows.length} rows`,
      elapsedMs: Math.round(performance.now() - t0),
      previewCsvRows: [
        ['Date', 'Description', 'Amount'],
        ...rawRows.slice(0, 5).map((r) => {
          const amt = amountOf(r);
          return [r.date, r.description, amt];
        }),
      ],
    });

    callbacks.onStepStart(2);
    t0 = performance.now();
    const maskAcct = (text: string) =>
      text.replace(/\b\d{8,17}\b/g, (m) => `****${m.slice(-4)}`).replace(/\b\d{3}-\d{2}-\d{4}\b/g, '***-**-****');
    const csvLines = ['Date,Description,Amount'];
    const maskedPreview: string[][] = [['Date', 'Description (Masked)', 'Amount']];
    for (const r of rawRows) {
      // A leading =, +, - or @ would run as a spreadsheet formula.
      const cleanedDesc = maskAcct(r.description).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""');
      const amt = amountOf(r);
      csvLines.push(`"${r.date}","${cleanedDesc}","${amt}"`);
      if (maskedPreview.length < 6) maskedPreview.push([r.date, maskAcct(r.description), amt]);
    }
    const csvFile = new File([csvLines.join('\n')], workingPdf.name.replace(/\.pdf$/i, '-quickbooks-clean.csv'), {
      type: 'text/csv;charset=utf-8',
    });

    let redactedCount = -1;
    try {
      const scan = await scanPdfPiiClient(workingPdf, ['ssn', 'card', 'iban', 'phone']);
      const accounts = Array.from(new Set((await readPdfText(workingPdf)).match(/\b\d{8,17}\b/g) ?? []));
      const zones = [...scan.detected];
      for (let i = 0; i < accounts.length; i += 50) {
        zones.push(...(await scanPdfPiiClient(workingPdf, undefined, { terms: accounts.slice(i, i + 50).join(',') })).detected);
      }
      if (zones.length) {
        const redactedOut = await redactPdfCanvasClient(workingPdf, zones);
        const redactedPdf = fileFromBytes(redactedOut.bytes, workingPdf.name.replace(/\.pdf$/i, '-redacted.pdf'), 'application/pdf');
        pdfThumb = await renderPdfThumbAndCount(redactedPdf);
        companionFiles.push({ label: 'Download Redacted PDF Copy', file: redactedPdf, url: URL.createObjectURL(redactedPdf) });
      }
      redactedCount = zones.length;
    } catch {
      // CSV remains intact even if client PDF companion raster fails
    }

    recordStep(2, {
      stepId: 'redact-acct',
      stepTitle: 'Mask Account Digits & Redact PDF',
      engineLabel: 'Browser masking and redaction',
      note: `Masked account numbers in the CSV. ${redactedCount > 0 ? `Redacted ${redactedCount} item(s) in the PDF copy; review it before sharing.` : redactedCount === 0 ? 'Nothing to redact was found in the PDF.' : 'The redacted PDF copy could not be created.'}`,
      outputSize: csvFile.size,
      summaryBadge: `${rawRows.length} masked rows`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: pdfThumb.thumb,
      previewCsvRows: maskedPreview,
    });

    const sha256 = await computeSha256Hex(await csvFile.arrayBuffer());
    return {
      primaryFile: csvFile,
      primaryUrl: URL.createObjectURL(csvFile),
      companionFiles,
      checkpoints,
      sha256,
      formatLabel: 'QuickBooks CSV',
      pageCountOrDims: `${rawRows.length} transactions`,
    };
  }

  if (slug === 'ecommerce-product-photo-studio') {
    callbacks.onStepStart(0);
    let t0 = performance.now();
    const cutout = await removeBgWithClientFallback(files[0]);
    const cutoutPreview = await compositeOnWhiteCanvas(cutout.file, 800, 800, 0.9, 'contain', 'image/png');
    recordStep(0, {
      stepId: 'remove-bg',
      stepTitle: 'Remove Background (AI / ONNX)',
      engineLabel: cutout.engine,
      note: 'Removed background & extracted transparent product cutout',
      outputSize: cutout.file.size,
      summaryBadge: 'Transparent Cutout',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: cutoutPreview.previewUrl,
    });

    callbacks.onStepStart(1);
    t0 = performance.now();
    const white2000 = await compositeOnWhiteCanvas(cutout.file, 2000, 2000, 0.86, 'contain', 'image/png');
    recordStep(1, {
      stepId: 'square-white',
      stepTitle: 'Center on 2000×2000 White Canvas',
      engineLabel: 'Browser Studio Canvas',
      note: 'Centered subject on pure #FFFFFF 2000×2000 square',
      outputSize: white2000.file.size,
      summaryBadge: '2000×2000 px',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: white2000.previewUrl,
    });

    callbacks.onStepStart(2);
    t0 = performance.now();
    const webp = await compressWebpUnderTarget(white2000.file, 150);
    recordStep(2, {
      stepId: 'compress-webp',
      stepTitle: 'Compress WebP Under 150 KB',
      engineLabel: webp.engine,
      note: `Compressed WebP output to ${formatBytesShort(webp.file.size)}`,
      outputSize: webp.file.size,
      summaryBadge: formatBytesShort(webp.file.size),
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: webp.previewUrl,
    });

    const sha256 = await computeSha256Hex(await webp.file.arrayBuffer());
    return {
      primaryFile: webp.file,
      primaryUrl: URL.createObjectURL(webp.file),
      companionFiles,
      checkpoints,
      sha256,
      formatLabel: webp.file.type === 'image/webp' ? 'WebP' : 'PNG',
      pageCountOrDims: '2000×2000 px',
    };
  }

  if (slug === 'us-passport-photo-print-sheet') {
    callbacks.onStepStart(0);
    let t0 = performance.now();
    const cutout = await removeBgWithClientFallback(files[0]);
    const framed = await framePortrait(cutout.file, 600);
    const whiteCutout = framed ?? await compositeOnWhiteCanvas(cutout.file, 900, 900, 0.96, 'cover-top', 'image/png');
    recordStep(0, {
      stepId: 'remove-bg-white',
      stepTitle: 'Remove Background to Biometric White',
      engineLabel: cutout.engine,
      note: 'Replaced background with biometric #FFFFFF studio surface',
      outputSize: whiteCutout.file.size,
      summaryBadge: 'Pure White',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: whiteCutout.previewUrl,
    });

    callbacks.onStepStart(1);
    t0 = performance.now();
    const crop2x2 = framed ?? await compositeOnWhiteCanvas(whiteCutout.file, 600, 600, 1, 'cover-top', 'image/jpeg');
    crop2x2.file = await withDpi(crop2x2.file, 300, 'passport-2x2-600px.jpg');
    companionFiles.push({
      label: 'Download Single 2×2" (600×600 JPG)',
      file: crop2x2.file,
      url: URL.createObjectURL(crop2x2.file),
    });
    recordStep(1, {
      stepId: 'crop-2x2',
      stepTitle: 'Crop to 2×2 Inch (600×600 px)',
      engineLabel: framed ? 'Face-aware framing' : 'Browser center crop',
      note: framed ? 'Framed head and shoulders at 600×600 px (2×2 in @ 300 DPI)' : 'Center-cropped to 600×600 px. Check that the head fills about half the frame.',
      outputSize: crop2x2.file.size,
      summaryBadge: '600×600 px',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: crop2x2.previewUrl,
    });

    callbacks.onStepStart(2);
    t0 = performance.now();
    const sheet = await buildWalgreensPrintSheet(crop2x2.file);
    recordStep(2, {
      stepId: 'print-sheet',
      stepTitle: 'Generate 4×6 Inch 6-Photo Print Sheet',
      engineLabel: '300 DPI Print Sheet Compositor',
      note: 'Arranged 6 photos on 1800×1200 px (4×6 in) kiosk sheet',
      outputSize: sheet.file.size,
      summaryBadge: '1800×1200 px (6-Up)',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: sheet.previewUrl,
    });

    const sha256 = await computeSha256Hex(await sheet.file.arrayBuffer());
    return {
      primaryFile: sheet.file,
      primaryUrl: URL.createObjectURL(sheet.file),
      companionFiles,
      checkpoints,
      sha256,
      formatLabel: '300 DPI JPG',
      pageCountOrDims: '1800×1200 px (4×6")',
    };
  }

  if (slug === 'thermal-shipping-label-batch-prep') {
    callbacks.onStepStart(0);
    let t0 = performance.now();
    const merged = await mergePdfsClient(files);
    assertNoneSkipped(merged.skipped);
    let current = fileFromBytes(merged.bytes, 'labels-merged.pdf', 'application/pdf');
    let preview = await renderPdfThumbAndCount(current);
    recordStep(0, {
      stepId: 'merge-labels',
      stepTitle: 'Merge Marketplace Label PDFs',
      engineLabel: 'Browser (pdf-lib)',
      note: `Combined ${files.length} PDF(s) into ${merged.pageCount} label page(s)`,
      outputSize: current.size,
      summaryBadge: `${merged.pageCount} page(s)`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    callbacks.onStepStart(1);
    t0 = performance.now();
    const cropFd = new FormData();
    cropFd.append('file', current);
    cropFd.append('preset', config.carrierPreset || 'usps');
    cropFd.append('printer', 'rollo-4x6');
    current = await callBinaryPdfApi('/api/pdf/crop-shipping-label', cropFd, 'labels-4x6-thermal.pdf');
    preview = await renderPdfThumbAndCount(current);
    recordStep(1, {
      stepId: 'crop-thermal',
      stepTitle: 'Crop A4 / Letter to 4×6" Thermal',
      engineLabel: 'Tier-1 Carrier Thermal Cropper',
      note: `Cropped ${(config.carrierPreset || 'usps').toUpperCase()} labels to 288×432 pt`,
      outputSize: current.size,
      summaryBadge: '4×6" Rollo/Zebra',
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    callbacks.onStepStart(2);
    t0 = performance.now();
    let grayEngine = 'High-Contrast Monochrome (Browser)';
    let grayNote = 'Converted to pure black and white for thermal printheads';
    try {
      const gsFd = new FormData();
      gsFd.append('file', current);
      current = await callBinaryPdfApi('/api/pdf/grayscale', gsFd, 'batch-4x6-thermal-ready.pdf');
      grayEngine = 'Server Ghostscript Grayscale';
      grayNote = 'Converted to grayscale and kept vector barcodes sharp';
    } catch {
      current = await rasterizePdfGrayscaleClient(current, true);
    }
    preview = await renderPdfThumbAndCount(current);
    recordStep(2, {
      stepId: 'contrast-gray',
      stepTitle: 'High-Contrast Monochrome Optimize',
      engineLabel: grayEngine,
      note: grayNote,
      outputSize: current.size,
      summaryBadge: `${preview.pageCount} label(s)`,
      elapsedMs: Math.round(performance.now() - t0),
      previewImageUrl: preview.thumb,
    });

    const sha256 = await computeSha256Hex(await current.arrayBuffer());
    return {
      primaryFile: current,
      primaryUrl: URL.createObjectURL(current),
      companionFiles,
      checkpoints,
      sha256,
      formatLabel: '4×6" Thermal PDF',
      pageCountOrDims: `${preview.pageCount} label(s)`,
    };
  }

  // gdpr-hipaa-document-sanitization
  callbacks.onStepStart(0);
  let t0 = performance.now();
  const enabledCats = config.piiCategories ?? (['ssn', 'ein', 'card', 'phone', 'email', 'iban'] as PiiCategory[]);
  const customTerms = (config.customRedactTerm || '').trim();
  if (!enabledCats.length && !customTerms) throw new Error('Choose at least one category or enter words to redact.');
  await loadEditablePdf(files[0]);
  if (!(await readPdfText(files[0])).trim()) {
    throw new Error('No readable text found, so nothing can be detected. Run OCR PDF first or redact manually.');
  }
  const scan = await scanPdfPiiClient(files[0], enabledCats);
  const items: ClientRedactionItem[] = [...scan.detected];
  if (customTerms) items.push(...(await scanPdfPiiClient(files[0], undefined, { terms: customTerms })).detected);
  const scrubbedOut = await redactPdfCanvasClient(files[0], items);
  let current = fileFromBytes(scrubbedOut.bytes, files[0].name.replace(/\.pdf$/i, '-scrubbed.pdf'), 'application/pdf');
  let preview = await renderPdfThumbAndCount(current);
  recordStep(0, {
    stepId: 'redact-pii',
    stepTitle: 'Auto-Detect & Raster-Scrub SSN / IBAN / PII',
    engineLabel: 'Browser 300 DPI Canvas Scrub (Zero Upload)',
    note: items.length ? `Redacted ${items.length} item(s). Review every page before sharing.` : 'No matching items found. Review every page before sharing.',
    outputSize: current.size,
    summaryBadge: `${items.length} PII masked`,
    elapsedMs: Math.round(performance.now() - t0),
    previewImageUrl: preview.thumb,
  });

  callbacks.onStepStart(1);
  t0 = performance.now();
  current = await flattenAndStripMetadataClient(current, false);
  let sanitizeEngine = 'Browser Deep Info & XMP Purge';
  try {
    const sanFd = new FormData();
    sanFd.append('file', current);
    sanFd.append('action', 'sanitize');
    sanFd.append('flatten', '1');
    current = await callBinaryPdfApi('/api/pdf/sanitize', sanFd, files[0].name.replace(/\.pdf$/i, '-sanitized.pdf'));
    sanitizeEngine = 'Server + Browser XMP/EXIF Purge';
  } catch {
    // Browser scrub already removed Info + XMP
  }
  preview = await renderPdfThumbAndCount(current);
  recordStep(1, {
    stepId: 'sanitize-meta',
    stepTitle: 'Purge XMP, EXIF & Info Metadata',
    engineLabel: sanitizeEngine,
    note: 'Stripped Author, Title, timestamps, and XMP streams',
    outputSize: current.size,
    summaryBadge: 'Metadata Wiped',
    elapsedMs: Math.round(performance.now() - t0),
    previewImageUrl: preview.thumb,
  });

  callbacks.onStepStart(2);
  t0 = performance.now();
  current = await flattenAndStripMetadataClient(current, false);
  const sha256 = await computeSha256Hex(await current.arrayBuffer());
  preview = await renderPdfThumbAndCount(current);
  recordStep(2, {
    stepId: 'flatten-ro',
    stepTitle: 'Flatten PDF',
    engineLabel: 'Browser Read-Only Flattener',
    note: `Flattened PDF (${preview.pageCount} pages). Check it yourself for anything detection missed.`,
    outputSize: current.size,
    summaryBadge: 'Flattened',
    elapsedMs: Math.round(performance.now() - t0),
    previewImageUrl: preview.thumb,
  });

  return {
    primaryFile: current,
    primaryUrl: URL.createObjectURL(current),
    companionFiles,
    checkpoints,
    sha256,
    formatLabel: 'Sanitized PDF',
    pageCountOrDims: `${preview.pageCount} page(s)`,
  };
}
