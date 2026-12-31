/** Canvas helpers shared by the signature tools. */

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

/** Crops transparent margins. Returns null for an empty canvas. */
export function trimTransparent(source: HTMLCanvasElement, pad = 12): HTMLCanvasElement | null {
  const { width, height } = source;
  const ctx = source.getContext('2d');
  if (!ctx) return null;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = makeCanvas(w + pad * 2, h + pad * 2);
  out.ctx.drawImage(source, minX, minY, w, h, pad, pad, w, h);
  return out.canvas;
}

export function imageToCanvas(img: HTMLImageElement, maxEdge = 2400): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight, 1));
  const { canvas, ctx } = makeCanvas(img.naturalWidth * scale, img.naturalHeight * scale);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function hasTransparency(canvas: HTMLCanvasElement): boolean {
  const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  let clear = 0;
  for (let i = 3; i < data.length; i += 16) if (data[i] < 250) clear++;
  return clear > data.length / 16 / 50;
}

/**
 * Removes paper from a photographed signature. The paper tone is estimated
 * from the image, so grey or cream backgrounds work too.
 */
export function removePaper(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas: out, ctx } = makeCanvas(canvas.width, canvas.height);
  ctx.drawImage(canvas, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++;
  const total = d.length / 4;
  let acc = 0;
  let paper = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= total * 0.7) { paper = v; break; }
  }
  const high = paper - 18;
  const low = paper - 80;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const a = Math.max(0, Math.min(1, (high - lum) / (high - low)));
    d[i + 3] = Math.round(d[i + 3] * a);
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/** Fits a signature inside a box on a solid or transparent background. */
export function fitSignature(source: HTMLCanvasElement, w: number, h: number, background: string | null, margin = 0.06): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }
  const scale = Math.min((w * (1 - margin * 2)) / source.width, (h * (1 - margin * 2)) / source.height);
  const dw = source.width * scale;
  const dh = source.height * scale;
  ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return canvas;
}

function crc32(bytes: Uint8Array): number {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

/** Writes the print resolution into a PNG data URL. */
export function withPngDpi(dataUrl: string, dpi: number): string {
  const bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  const src = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);
  const ppm = Math.round(dpi / 0.0254);
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1;
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  const out = new Uint8Array(src.length + 21);
  out.set(src.subarray(0, 33));
  out.set(chunk, 33);
  out.set(src.subarray(33), 54);
  let s = '';
  for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode(...out.subarray(i, i + 0x8000));
  return 'data:image/png;base64,' + btoa(s);
}

/** Encodes a JPEG within [minKb, maxKb]. Returns the closest result when unreachable. */
export async function encodeJpegInRange(canvas: HTMLCanvasElement, minKb: number, maxKb: number, dpi: number) {
  const { setImageDpi, padJpeg } = await import('@/lib/image-metadata');
  const encode = async (q: number) => {
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode image'))), 'image/jpeg', q));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return setImageDpi(bytes, dpi) ?? bytes;
  };
  const max = maxKb > 0 ? maxKb * 1024 : Infinity;
  const min = minKb > 0 ? minKb * 1024 : 0;
  let best = await encode(0.92);
  if (best.length > max) {
    let lo = 0.05, hi = 0.92;
    let fit: Uint8Array | null = null;
    for (let i = 0; i < 8; i++) {
      const q = (lo + hi) / 2;
      const out = await encode(q);
      if (out.length <= max) { fit = out; lo = q; } else hi = q;
    }
    best = fit ?? await encode(0.05);
  } else if (best.length < min) {
    const top = await encode(1);
    if (top.length <= max) best = top;
    // Exam portals reject files under the minimum, so pad up to it.
    if (best.length < min) best = padJpeg(best, Math.min(max, min + 512));
  }
  return { bytes: best, inRange: best.length <= max && best.length >= min };
}