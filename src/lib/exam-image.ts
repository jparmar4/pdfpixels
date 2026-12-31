/** Browser helpers shared by the exam upload panels. */

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This image could not be opened. Try a JPG or PNG.'));
    img.src = src;
  });
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Fits a signature in the box, optionally trimming blank paper and whitening it. */
export async function renderSignature(src: string, w: number, h: number, cleanUp: boolean): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  const { imageToCanvas, hasTransparency, removePaper, trimTransparent, fitSignature } = await import('@/lib/signature-canvas');
  const source = imageToCanvas(img, 1600);
  if (!cleanUp) return fitSignature(source, w, h, '#ffffff', 0);
  const ink = trimTransparent(hasTransparency(source) ? source : removePaper(source), 4);
  return ink ? fitSignature(ink, w, h, '#ffffff', 0.08) : fitSignature(source, w, h, '#ffffff', 0);
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the image'))), 'image/jpeg', quality));

const MAX_DOC_PAGES = 10;

/** Reads images or PDF pages as canvases no larger than `edge` pixels. */
async function readPages(files: File[], edge: number): Promise<HTMLCanvasElement[]> {
  const pages: HTMLCanvasElement[] = [];
  const make = (w: number, h: number) => {
    const k = Math.min(1, edge / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingQuality = 'high';
    return { c, ctx };
  };
  for (const file of files) {
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: '/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: '/pdfjs/standard_fonts/' }).promise
        .catch((err: Error) => { throw new Error(err?.name === 'PasswordException' ? 'This PDF is password-protected. Unlock it first.' : 'This PDF could not be opened.'); });
      try {
        if (pages.length + doc.numPages > MAX_DOC_PAGES) throw new Error(`Use up to ${MAX_DOC_PAGES} pages at a time.`);
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: edge / Math.max(base.width, base.height) });
          const { c, ctx } = make(viewport.width, viewport.height);
          await page.render({ canvasContext: ctx, viewport, canvas: c }).promise;
          pages.push(c);
        }
      } finally {
        await doc.destroy();
      }
    } else {
      if (pages.length >= MAX_DOC_PAGES) throw new Error(`Use up to ${MAX_DOC_PAGES} pages at a time.`);
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImage(url);
        const { c, ctx } = make(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        pages.push(c);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  }
  return pages;
}

/** Builds one PDF from photos or PDFs and keeps it inside the KB range. */
export async function buildDocumentPdf(files: File[], minKb: number, maxKb: number): Promise<{ blob: Blob; pages: number; preview: string }> {
  const { PDFDocument } = await import('pdf-lib');
  const { padJpeg } = await import('@/lib/image-metadata');
  const max = maxKb * 1000; // safe whether the portal counts 1000 or 1024 bytes
  const min = minKb * 1024;
  const pages = await readPages(files, 1800);
  const preview = pages[0].toDataURL('image/jpeg', 0.7);

  // A single PDF already in range stays untouched, text included.
  if (files.length === 1 && /\.pdf$/i.test(files[0].name) && files[0].size >= min && files[0].size <= max) {
    return { blob: new Blob([files[0]], { type: 'application/pdf' }), pages: pages.length, preview };
  }

  const assemble = async (jpegs: Uint8Array[]) => {
    const doc = await PDFDocument.create();
    for (const bytes of jpegs) {
      const img = await doc.embedJpg(bytes);
      const k = 842 / Math.max(img.width, img.height);
      const page = doc.addPage([img.width * k, img.height * k]);
      page.drawImage(img, { x: 0, y: 0, width: img.width * k, height: img.height * k });
    }
    return doc.save();
  };
  const encode = async (edge: number, q: number) => Promise.all(pages.map(async (p) => {
    const k = Math.min(1, edge / Math.max(p.width, p.height));
    let c = p;
    if (k < 1) {
      c = document.createElement('canvas');
      c.width = Math.round(p.width * k);
      c.height = Math.round(p.height * k);
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(p, 0, 0, c.width, c.height);
    }
    return new Uint8Array(await (await toJpeg(c, q)).arrayBuffer());
  }));

  const budget = max - 2000 - pages.length * 600;
  for (const edge of [1800, 1400, 1100, 850, 650]) {
    let best: Uint8Array[] | null = null;
    let lo = 0.35, hi = 0.9;
    for (let i = 0; i < 5; i++) {
      const q = i === 0 ? 0.8 : (lo + hi) / 2;
      const set = await encode(edge, q);
      if (set.reduce((s, b) => s + b.length, 0) <= budget) { best = set; lo = q; if (i === 0) break; } else hi = q;
    }
    if (!best) continue;
    let out = await assemble(best);
    if (out.length > max) continue;
    if (out.length < min) {
      best[0] = padJpeg(best[0], best[0].length + (min - out.length) + 2048);
      out = await assemble(best);
    }
    return { blob: new Blob([out as BlobPart], { type: 'application/pdf' }), pages: pages.length, preview };
  }
  throw new Error(`These pages don't fit under ${maxKb} KB. Try fewer pages.`);
}

/** Encodes a JPEG inside the KB range and records the DPI. */
export async function compressJpegUnderKb(canvas: HTMLCanvasElement, targetKb: number, limitKb: number, minKb: number, dpi: number): Promise<Blob | null> {
  // Some portals count 1 KB as 1000 bytes, so stay under that reading when the range allows.
  const strictMax = (limitKb * 1000) / 1024;
  const maxKb = strictMax > minKb + 2 ? strictMax : limitKb;
  const { padJpeg, setImageDpi } = await import('@/lib/image-metadata');
  // Leave room for the DPI header.
  let blob = await encodeUnderKb(canvas, targetKb, maxKb - 0.1);
  if (!blob) return null;
  const minBytes = minKb * 1024;
  if (minBytes && blob.size < minBytes) {
    const best = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 1));
    if (best && best.size < (maxKb - 0.1) * 1024) blob = best;
  }
  const raw = new Uint8Array(await blob.arrayBuffer());
  let bytes: Uint8Array = setImageDpi(raw, dpi) ?? raw;
  // Portals reject files under the minimum, so pad small images up to it.
  if (minBytes && bytes.length < minBytes) bytes = padJpeg(bytes, Math.min(minBytes + 1024, (maxKb - 0.5) * 1024));
  return new Blob([bytes as BlobPart], { type: 'image/jpeg' });
}

async function encodeUnderKb(canvas: HTMLCanvasElement, targetKb: number, maxKb: number): Promise<Blob | null> {
  const maxBytes = Math.max(1024, maxKb * 1024 - 1);
  const targetBytes = Math.min(Math.max(targetKb, 1) * 1024, maxBytes);
  let low = 0.08;
  let high = 0.98;
  let bestUnder: Blob | null = null;
  let bestClosest: Blob | null = null;

  for (let i = 0; i < 10; i++) {
    const mid = i === 0 ? 0.92 : (low + high) / 2;
    const attempt = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', mid));
    if (!attempt) break;
    if (!bestClosest || Math.abs(attempt.size - targetBytes) < Math.abs(bestClosest.size - targetBytes)) {
      bestClosest = attempt;
    }
    if (attempt.size <= targetBytes) {
      bestUnder = attempt;
      low = mid;
      if (attempt.size >= targetBytes * 0.92) break;
    } else {
      high = mid;
    }
  }

  const chosen = bestUnder ?? bestClosest;
  if (chosen && chosen.size < maxKb * 1024) return chosen;

  for (let quality = 0.7; quality >= 0.08; quality -= 0.08) {
    const attempt = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (attempt && attempt.size < maxKb * 1024) return attempt;
  }

  return chosen;
}
