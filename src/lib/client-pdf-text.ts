'use client';

export interface TextPiece {
  str: string;
  /** Start of the baseline in viewer space (y grows downwards). */
  x: number;
  y: number;
  width: number;
  height: number;
  hasEOL?: boolean;
}

const CJK_EDGE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;

/** Rebuilds lines and paragraphs from positioned text runs. */
export function assembleTextLines(pieces: TextPiece[]): string {
  const lines: Array<{ text: string; y: number; h: number; end: number }> = [];
  let line: (typeof lines)[number] | null = null;
  let pendingSpace = false;
  let ended = false;

  for (const piece of pieces) {
    const str = piece.str;
    if (!str.trim()) {
      if (str) pendingSpace = true;
      if (piece.hasEOL) ended = true;
      continue;
    }
    const h = piece.height || 10;
    const ref = line ? Math.max(line.h, h) : h;
    // OCR words on one line have uneven baselines, so allow some drift.
    const sameLine = line !== null && Math.abs(piece.y - line.y) <= ref * (ended ? 0.5 : 0.7);
    if (!line || !sameLine) {
      line = { text: str.trim(), y: piece.y, h, end: piece.x + piece.width };
      lines.push(line);
    } else {
      const gap = piece.x - line.end;
      const cjk = CJK_EDGE.test(line.text.slice(-1)) && CJK_EDGE.test(str.trimStart()[0]);
      const spaced = pendingSpace || /^\s/.test(str) || (!cjk && (gap > ref * 0.15 || gap < -ref));
      line.text += (spaced ? ' ' : '') + str.trim();
      line.end = Math.max(line.end, piece.x + piece.width);
      line.h = Math.max(line.h, h);
    }
    pendingSpace = /\s$/.test(str);
    ended = Boolean(piece.hasEOL);
  }

  const steps = lines.slice(1).map((l, i) => l.y - lines[i].y).filter((s) => s > 0).sort((a, b) => a - b);
  const typical = steps[Math.floor(steps.length / 2)] ?? 0;
  let out = '';
  lines.forEach((l, i) => {
    if (i > 0) {
      const step = l.y - lines[i - 1].y;
      out += step > Math.max(typical * 1.6, l.h * 1.8) ? '\n\n' : '\n';
    }
    out += l.text.replace(/\s+/g, ' ');
  });
  return out;
}

/** Extract selectable text from a PDF in the browser via pdf.js. */
export async function extractPdfTextClient(data: ArrayBuffer | Uint8Array): Promise<{ text: string; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const source = data instanceof Uint8Array ? data : new Uint8Array(data);
  const bytes = source.slice();
  const loaded = await pdfjs.getDocument({
    data: bytes,
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
  }).promise;

  try {
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= loaded.numPages; pageNumber += 1) {
      const page = await loaded.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const pieces: TextPiece[] = [];
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const m = pdfjs.Util.transform(viewport.transform, item.transform);
        pieces.push({ str: String(item.str), x: m[4], y: m[5], width: item.width, height: Math.hypot(m[2], m[3]) || item.height, hasEOL: item.hasEOL });
      }
      const text = assembleTextLines(pieces);
      if (text) pages.push(text);
      page.cleanup();
    }
    return { text: pages.join('\n\n'), pageCount: loaded.numPages };
  } finally {
    await loaded.destroy();
  }
}
