'use client';

import {
  createEmptyPiiSummary,
  customTermSpecs,
  findPiiSpans,
  orderedPiiPatterns,
  type PiiCategory,
  type PiiSummary,
} from '@/lib/pii-patterns';

export interface ClientRedactionItem {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  category?: PiiCategory;
}

/**
 * Scans selectable text layers across every PDF page directly inside the browser
 * via `pdfjs-dist` to locate SSNs, EINs, Credit Cards, Phones, Emails, and IBANs.
 */
export async function scanPdfPiiClient(
  file: File,
  enabledCategories?: PiiCategory[],
  search?: { terms: string; wholeWord?: boolean },
): Promise<{
  detected: ClientRedactionItem[];
  summary: PiiSummary;
  totalPages: number;
}> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
  }).promise;

  const detected: ClientRedactionItem[] = [];
  const summary = createEmptyPiiSummary();

  try {
    const patterns = search ? customTermSpecs(search.terms, search.wholeWord) : orderedPiiPatterns(enabledCategories);
    const measure = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;

    for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      // Join neighbouring runs on the same line so values split across
      // several text items are still found.
      type Run = { str: string; x: number; y: number; w: number; h: number; start: number; family: string };
      const lines: Array<{ text: string; runs: Run[] }> = [];
      for (const rawItem of textContent.items) {
        if (!('str' in rawItem) || !rawItem.str) continue;
        const m = pdfjs.Util.transform(viewport.transform, rawItem.transform);
        const h = Math.hypot(m[2], m[3]) || rawItem.height || 10;
        const w = rawItem.width || rawItem.str.length * h * 0.5;
        const run: Run = { str: rawItem.str, x: m[4], y: m[5], w, h, start: 0, family: textContent.styles[rawItem.fontName]?.fontFamily || 'sans-serif' };
        const line = lines[lines.length - 1];
        const prev = line?.runs[line.runs.length - 1];
        const gap = prev ? run.x - (prev.x + prev.w) : 0;
        if (line && prev && Math.abs(prev.y - run.y) < h * 0.4 && gap > -h * 0.5 && gap < h * 1.5) {
          if (gap > h * 0.15 && !/\s$/.test(line.text) && !/^\s/.test(run.str)) line.text += ' ';
          run.start = line.text.length;
          line.text += run.str;
          line.runs.push(run);
        } else {
          lines.push({ text: run.str, runs: [run] });
        }
      }

      const offsetIn = (run: Run, index: number, edge: 'start' | 'end') => {
        if (index === 0) return 0;
        if (index >= run.str.length) return run.w;
        const even = (index / run.str.length) * run.w;
        if (!measure) return even + (edge === 'start' ? -1 : 1) * run.h * 0.4;
        if (run.family === 'monospace') return even;
        measure.font = run.family === 'serif' ? '100px "Times New Roman", Times, serif' : '100px Helvetica, Arial, sans-serif';
        const full = measure.measureText(run.str).width || 1;
        const proportional = (measure.measureText(run.str.slice(0, index)).width / full) * run.w;
        // Embedded fonts differ slightly from the measuring font; add a margin
        // that grows with the distance into the run.
        const slack = Math.min(run.h * 0.6, Math.min(proportional, run.w - proportional) * 0.02);
        return edge === 'start' ? proportional - slack : proportional + slack;
      };

      for (const line of lines) {
        if (!line.text.trim()) continue;
        for (const { from, to, type } of findPiiSpans(line.text, patterns)) {
          let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
          for (const run of line.runs) {
            const a = Math.max(from, run.start) - run.start;
            const b = Math.min(to, run.start + run.str.length) - run.start;
            if (b <= a) continue;
            const pad = Math.max(1.5, run.h * 0.15);
            left = Math.min(left, run.x + offsetIn(run, a, 'start') - pad);
            right = Math.max(right, run.x + offsetIn(run, b, 'end') + pad);
            top = Math.min(top, run.y - run.h - 1);
            bottom = Math.max(bottom, run.y + run.h * 0.3 + 1);
          }
          if (!Number.isFinite(left)) continue;
          const boxX = Math.max(0, Math.floor(left));
          const boxY = Math.max(0, Math.floor(top));
          detected.push({
            id: `pii-${type}-${pageNum}-${boxX}-${boxY}-${Math.random().toString(36).slice(2, 6)}`,
            pageNumber: pageNum,
            x: boxX,
            y: boxY,
            width: Math.max(12, Math.ceil(Math.min(viewport.width, right) - boxX)),
            height: Math.max(10, Math.ceil(bottom - boxY)),
            category: type,
          });
          summary[type] += 1;
          summary.total += 1;
        }
      }
      page.cleanup();
    }
    return { detected, summary, totalPages: doc.numPages };
  } finally {
    void doc.destroy();
  }
}

/**
 * Permanently scrubs sensitive content inside the browser by rasterizing every page at
 * 300 DPI onto an HTML Canvas, burning solid #000000 rectangles onto pixel buffers,
 * reassembling an image-only PDF with zero text layer, and wiping all Document/XMP metadata.
 */
export async function redactPdfCanvasClient(
  file: File,
  redactions: ClientRedactionItem[],
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const srcDoc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
  }).promise;

  const outPdf = await (async () => {
    const { PDFDocument } = await import('pdf-lib');
    return PDFDocument.create();
  })();
  const { PDFName } = await import('pdf-lib');

  try {
    for (let pageNum = 1; pageNum <= srcDoc.numPages; pageNum += 1) {
      const page = await srcDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      // 300 DPI, capped so oversized pages stay within browser canvas limits.
      // Long documents step down so the assembled PDF fits in device memory.
      const targetDpi = srcDoc.numPages <= 20 ? 300 : srcDoc.numPages <= 50 ? 200 : 150;
      const renderScale = Math.min(
        targetDpi / 72,
        Math.sqrt(16_000_000 / Math.max(1, baseViewport.width * baseViewport.height)),
        8192 / Math.max(1, baseViewport.width, baseViewport.height),
      );
      const scaledViewport = page.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(scaledViewport.width));
      canvas.height = Math.max(1, Math.round(scaledViewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable for raster scrubbing.');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, canvas, viewport: scaledViewport }).promise;

      // Burn opaque black rectangles onto pixel buffer (zero recoverable underlying vectors)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      const pageBoxes = redactions.filter((r) => r.pageNumber === pageNum);
      for (const box of pageBoxes) {
        ctx.fillRect(
          Math.max(0, box.x * renderScale),
          Math.max(0, box.y * renderScale),
          Math.max(4, box.width * renderScale),
          Math.max(4, box.height * renderScale),
        );
      }

      const jpgBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to encode rasterized PDF page.'))),
          'image/jpeg',
          0.88,
        );
      });
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await outPdf.embedJpg(jpgBytes);
      const outPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });
    }

    // Complete Document Info & XMP/PieceInfo purge
    outPdf.setTitle('');
    outPdf.setAuthor('');
    outPdf.setSubject('');
    outPdf.setKeywords([]);
    outPdf.setProducer('');
    outPdf.setCreator('');
    try {
      outPdf.catalog.delete(PDFName.of('Metadata'));
      outPdf.catalog.delete(PDFName.of('PieceInfo'));
    } catch {
      // Optional catalog nodes
    }

    const bytes = await outPdf.save();
    return { bytes, pageCount: outPdf.getPageCount() };
  } finally {
    void srcDoc.destroy();
  }
}
