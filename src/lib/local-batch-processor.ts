export type BatchOperation = 'compress' | 'convert' | 'watermark' | 'bates';
export type BatchConvertTarget = 'webp' | 'jpg' | 'png' | 'pdf';

export interface BatchJobOptions {
  operation: BatchOperation;
  quality: number; // 0.35 - 0.95
  convertTarget: BatchConvertTarget;
  watermarkText: string;
  batesPrefix: string;
  batesStartIndex: number;
}

export interface BatchProcessInput {
  id: string;
  name: string;
  mimeType: string;
  bytes: ArrayBuffer;
  fileIndex: number;
  /** First Bates number for this file, so numbering continues across files. */
  batesStart?: number;
  options: BatchJobOptions;
}

export interface BatchProcessOutput {
  id: string;
  ok: boolean;
  outName: string;
  mimeType: string;
  bytes?: ArrayBuffer;
  originalSize: number;
  processedSize?: number;
  note: string;
  pages?: number;
  error?: string;
}

function isPdfInput(name: string, mimeType: string): boolean {
  return mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf');
}

function mimeToExt(mime: string): string {
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/png') return 'png';
  return 'jpg';
}

function sanitizePrefix(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, '').trim();
}

const ENCODABLE = ['image/jpeg', 'image/png', 'image/webp'];

async function decodeImageBitmap(bytes: ArrayBuffer, mimeType: string): Promise<ImageBitmap> {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('ImageBitmap decoding is unavailable in this browser.');
  }
  const blob = new Blob([bytes], { type: mimeType || 'image/png' });
  return createImageBitmap(blob);
}

async function encodeCanvas(
  canvas: OffscreenCanvas,
  targetMime: string,
  quality: number,
): Promise<{ buffer: ArrayBuffer; mime: string }> {
  const blob = await canvas.convertToBlob({ type: targetMime, quality });
  // Browsers fall back to PNG when they cannot encode the requested type.
  return { buffer: await blob.arrayBuffer(), mime: blob.type || targetMime };
}

async function processImageWithOffscreenCanvas(input: BatchProcessInput): Promise<BatchProcessOutput> {
  const { name, mimeType, bytes, options } = input;
  const baseName = name.replace(/\.[^.]+$/, '') || 'image';
  if (options.operation === 'bates') throw new Error('Bates numbering applies to PDFs only');
  const bitmap = await decodeImageBitmap(bytes, mimeType);

  try {
    const scale = options.operation === 'compress' && options.quality < 0.7 ? 0.88 : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    if (typeof OffscreenCanvas === 'undefined') {
      throw new Error('OffscreenCanvas unavailable');
    }
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');

    const outMime =
      options.operation === 'convert'
        ? options.convertTarget === 'png'
          ? 'image/png'
          : options.convertTarget === 'webp'
            ? 'image/webp'
            : 'image/jpeg'
        : options.operation === 'compress' && mimeType !== 'image/jpeg'
          ? 'image/webp'
          : ENCODABLE.includes(mimeType) ? mimeType : 'image/jpeg';

    if (outMime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(bitmap, 0, 0, width, height);

    if (options.operation === 'watermark') {
      const label = options.watermarkText?.trim() || 'CONFIDENTIAL';
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(-Math.PI / 6);
      let fontSize = Math.max(18, Math.round(Math.min(width, height) * 0.065));
      ctx.font = `bold ${fontSize}px sans-serif`;
      const measured = ctx.measureText(label).width;
      if (measured > width * 0.9) {
        fontSize = Math.max(8, Math.floor((fontSize * width * 0.9) / measured));
        ctx.font = `bold ${fontSize}px sans-serif`;
      }
      ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    if (options.operation === 'convert' && options.convertTarget === 'pdf') {
      const { buffer: jpgBuffer } = await encodeCanvas(canvas, 'image/jpeg', Math.max(0.5, options.quality));
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const embedded = await pdf.embedJpg(jpgBuffer);
      const page = pdf.addPage([width, height]);
      page.drawImage(embedded, { x: 0, y: 0, width, height });
      const pdfBytes = await pdf.save({ useObjectStreams: true });
      const copy = new Uint8Array(pdfBytes.byteLength);
      copy.set(pdfBytes);
      return {
        id: input.id,
        ok: true,
        outName: `${baseName}.pdf`,
        mimeType: 'application/pdf',
        bytes: copy.buffer,
        originalSize: bytes.byteLength,
        processedSize: copy.byteLength,
        note: 'Converted to PDF in Worker',
      };
    }

    const { buffer: outBuffer, mime: actualMime } = await encodeCanvas(canvas, outMime, options.quality);
    if (options.operation === 'compress' && outBuffer.byteLength >= bytes.byteLength) {
      return {
        id: input.id,
        ok: true,
        outName: name,
        mimeType,
        bytes,
        originalSize: bytes.byteLength,
        processedSize: bytes.byteLength,
        note: 'Already optimized, kept original',
      };
    }
    return {
      id: input.id,
      ok: true,
      outName: `${baseName}.${mimeToExt(actualMime)}`,
      mimeType: actualMime,
      bytes: outBuffer,
      originalSize: bytes.byteLength,
      processedSize: outBuffer.byteLength,
      note:
        options.operation === 'watermark'
          ? 'Watermarked in Worker'
          : options.operation === 'convert'
            ? `Converted to ${mimeToExt(actualMime).toUpperCase()}`
            : 'Compressed in Worker',
    };
  } finally {
    bitmap.close();
  }
}

/** Re-encodes embedded JPEG photos, which hold most of the bytes in large PDFs. */
async function recompressPdfJpegs(pdf: import('pdf-lib').PDFDocument, quality: number): Promise<number> {
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function') return 0;
  const { PDFName, PDFNumber, PDFRawStream, PDFArray, PDFDict } = await import('pdf-lib');
  const N = (s: string) => PDFName.of(s);
  const maxEdge = quality >= 0.85 ? 2400 : quality >= 0.7 ? 1800 : 1300;
  let changed = 0;
  for (const [ref, obj] of pdf.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.contents.length < 20_000) continue;
    const dict = obj.dict;
    if (dict.lookup(N('Subtype')) !== N('Image') || dict.lookup(N('Filter')) !== N('DCTDecode')) continue;
    if (dict.has(N('Decode')) || dict.has(N('Mask')) || dict.has(N('ImageMask'))) continue;
    const space = dict.lookup(N('ColorSpace'));
    let components = space === N('DeviceRGB') ? 3 : space === N('DeviceGray') ? 1 : 0;
    if (space instanceof PDFArray && space.lookup(0) === N('ICCBased')) {
      const icc = space.lookup(1);
      const n = icc instanceof PDFRawStream ? icc.dict.lookup(N('N')) : icc instanceof PDFDict ? icc.lookup(N('N')) : undefined;
      components = n instanceof PDFNumber ? n.asNumber() : 0;
    }
    if (components !== 1 && components !== 3) continue;
    try {
      const bitmap = await createImageBitmap(new Blob([obj.contents as BlobPart], { type: 'image/jpeg' }));
      const width = (dict.lookup(N('Width')) as import('pdf-lib').PDFNumber).asNumber();
      const height = (dict.lookup(N('Height')) as import('pdf-lib').PDFNumber).asNumber();
      // PDF ignores EXIF rotation; skip images the browser turned anyway.
      if (bitmap.width !== width || bitmap.height !== height) { bitmap.close(); continue; }
      const scale = Math.min(1, maxEdge / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext('2d');
      if (!ctx) { bitmap.close(); return changed; }
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      const { buffer, mime } = await encodeCanvas(canvas, 'image/jpeg', Math.min(0.9, Math.max(0.4, quality - 0.1)));
      if (mime !== 'image/jpeg' || buffer.byteLength > obj.contents.length * 0.9) continue;
      dict.set(N('Width'), PDFNumber.of(w));
      dict.set(N('Height'), PDFNumber.of(h));
      dict.set(N('ColorSpace'), N('DeviceRGB'));
      dict.set(N('BitsPerComponent'), PDFNumber.of(8));
      dict.delete(N('DecodeParms'));
      pdf.context.assign(ref, PDFRawStream.of(dict, new Uint8Array(buffer)));
      changed++;
    } catch { /* keep the original image */ }
  }
  return changed;
}

async function processPdfInBrowser(input: BatchProcessInput): Promise<BatchProcessOutput> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  if (input.options.operation === 'convert') throw new Error('Conversion applies to images only');
  const { name, bytes, options, fileIndex } = input;
  const baseName = name.replace(/\.pdf$/i, '') || 'document';
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (pdf.isEncrypted) {
    throw new Error('Encrypted PDF skipped (unlock first)');
  }

  const totalPages = pdf.getPageCount();
  let recompressed = 0;
  if (options.operation === 'compress') recompressed = await recompressPdfJpegs(pdf, options.quality);
  if (options.operation === 'watermark') {
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const { createPdfTextWriter } = await import('@/lib/pdf-unicode-text');
    const { getVisualPageSize, visualPointToPdf } = await import('@/lib/pdf-page-rotation');
    const label = await createPdfTextWriter(pdf).prepare(options.watermarkText?.trim() || 'CONFIDENTIAL', font, true);
    const rad = (35 * Math.PI) / 180;
    for (let i = 0; i < totalPages; i += 1) {
      const page = pdf.getPage(i);
      const { width, height } = getVisualPageSize(page);
      const size = Math.min(44, Math.max(18, width * 0.06), (width * 0.95) / Math.max(1, label.width(1)));
      const half = label.width(size) / 2;
      const at = visualPointToPdf(page, width / 2 - half * Math.cos(rad), height / 2 + half * Math.sin(rad));
      label.draw(page, {
        x: at.x,
        y: at.y,
        size,
        color: rgb(0.75, 0.12, 0.12),
        opacity: 0.28,
        rotate: degrees(at.baseAngle + 35),
      });
    }
  } else if (options.operation === 'bates') {
    const { getVisualPageSize, visualPointToPdf } = await import('@/lib/pdf-page-rotation');
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const prefix = sanitizePrefix(options.batesPrefix || '');
    const baseNum = input.batesStart ?? Math.max(1, options.batesStartIndex || 1) + fileIndex * 100;
    for (let i = 0; i < totalPages; i += 1) {
      const page = pdf.getPage(i);
      const { width, height } = getVisualPageSize(page);
      const stamp = `${prefix}${String(baseNum + i).padStart(6, '0')}`;
      const at = visualPointToPdf(page, Math.max(12, width - 24 - font.widthOfTextAtSize(stamp, 10)), height - 20);
      page.drawText(stamp, {
        x: at.x,
        y: at.y,
        size: 10,
        font,
        color: rgb(0.08, 0.12, 0.2),
        rotate: degrees(at.baseAngle),
      });
    }
  }

  const saved = await pdf.save({ useObjectStreams: true });
  if (options.operation === 'compress' && saved.byteLength >= bytes.byteLength) {
    return {
      id: input.id,
      ok: true,
      outName: `${baseName}.pdf`,
      mimeType: 'application/pdf',
      bytes,
      originalSize: bytes.byteLength,
      processedSize: bytes.byteLength,
      note: 'Already optimized, kept original',
    };
  }
  const copy = new Uint8Array(saved.byteLength);
  copy.set(saved);

  return {
    id: input.id,
    ok: true,
    outName: `${baseName}.pdf`,
    mimeType: 'application/pdf',
    bytes: copy.buffer,
    originalSize: bytes.byteLength,
    processedSize: copy.byteLength,
    pages: totalPages,
    note:
      options.operation === 'bates'
        ? `Bates stamped (${totalPages} pg)`
        : options.operation === 'watermark'
          ? `Watermarked (${totalPages} pg)`
          : recompressed ? `Compressed ${recompressed} image(s) (${totalPages} pg)` : `PDF stream optimized (${totalPages} pg)`,
  };
}

/**
 * Pure WebWorker-safe per-file processor for up to 500 local PDFs or images.
 */
export async function processBatchItemBuffer(input: BatchProcessInput): Promise<BatchProcessOutput> {
  try {
    if (isPdfInput(input.name, input.mimeType)) {
      return await processPdfInBrowser(input);
    }
    return await processImageWithOffscreenCanvas(input);
  } catch (err) {
    return {
      id: input.id,
      ok: false,
      outName: input.name,
      mimeType: input.mimeType,
      originalSize: input.bytes.byteLength,
      note: 'Skipped',
      error: err instanceof Error ? err.message : 'Failed to process local file',
    };
  }
}
