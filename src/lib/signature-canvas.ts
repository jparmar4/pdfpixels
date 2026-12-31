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
 * Removes paper from a photographed signature. Lighting is estimated locally,
 * so shadows and uneven phone-camera exposure are removed along with the paper.
 */
export function removePaper(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas: out, ctx } = makeCanvas(canvas.width, canvas.height);
  ctx.drawImage(canvas, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  extractInk(img.data, out.width, out.height);
  ctx.putImageData(img, 0, 0);
  return out;
}

/** In place: makes paper transparent and deepens the remaining ink. */
export function extractInk(d: Uint8ClampedArray, w: number, h: number) {
  const N = w * h;
  const lum = new Float32Array(N);
  // The weakest channel separates blue and red ink from paper better than luma.
  for (let i = 0; i < N; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    lum[i] = 0.5 * (0.299 * r + 0.587 * g + 0.114 * b) + 0.5 * Math.min(r, g, b);
  }

  // Paper brightness per cell: a high percentile ignores the strokes.
  const cell = Math.max(8, Math.round(Math.max(w, h) / 24));
  const gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  let grid = new Float32Array(gw * gh);
  const hist = new Uint32Array(256);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    hist.fill(0);
    let n = 0;
    for (let y = gy * cell; y < Math.min(h, (gy + 1) * cell); y++) for (let x = gx * cell; x < Math.min(w, (gx + 1) * cell); x++) { hist[Math.min(255, lum[y * w + x] | 0)]++; n++; }
    let acc = 0, v = 255;
    for (; v > 0; v--) { acc += hist[v]; if (acc >= n * 0.15) break; }
    grid[gy * gw + gx] = v;
  }
  const filter = (src: Float32Array, fn: (vals: number[]) => number) => {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const vals: number[] = [];
      for (let j = Math.max(0, y - 1); j <= Math.min(gh - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(gw - 1, x + 1); i++) vals.push(src[j * gw + i]);
      dst[y * gw + x] = fn(vals);
    }
    return dst;
  };
  // Thick strokes can fill a cell; borrow brightness from neighbours.
  // The median ignores single dark cells but follows shadows and vignetting.
  const median = filter(grid, (v) => v.sort((a, b) => a - b)[Math.floor(v.length * 0.6)]);
  grid = grid.map((v, i) => Math.max(v, median[i]));
  grid = filter(grid, (v) => v.reduce((a, b) => a + b, 0) / v.length);

  // Overall paper tint, so cream or brown paper doesn't recolor the ink.
  const tint = [0, 0, 0];
  let tintN = 0;
  for (let i = 0; i < N; i += 7) {
    const g = grid[(((i / w) | 0) / cell | 0) * gw + ((i % w) / cell | 0)];
    if (Math.abs(lum[i] - g) < g * 0.06) { tint[0] += d[i * 4]; tint[1] += d[i * 4 + 1]; tint[2] += d[i * 4 + 2]; tintN++; }
  }
  const tl = tintN ? 0.5 * (0.299 * tint[0] + 0.587 * tint[1] + 0.114 * tint[2]) + 0.5 * Math.min(...tint) : 1;
  const balance = tint.map((v) => (tintN && v ? tl / v : 1));

  const ink = new Float32Array(N);
  const paper = new Float32Array(N);
  const ih = new Uint32Array(256);
  for (let y = 0; y < h; y++) {
    const fy = Math.max(0, Math.min(gh - 1, y / cell - 0.5)), y0 = fy | 0, y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.max(0, Math.min(gw - 1, x / cell - 0.5)), x0 = fx | 0, x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
      const bg = (grid[y0 * gw + x0] * (1 - tx) + grid[y0 * gw + x1] * tx) * (1 - ty) + (grid[y1 * gw + x0] * (1 - tx) + grid[y1 * gw + x1] * tx) * ty;
      const v = Math.max(0, Math.min(1, 1 - lum[y * w + x] / Math.max(16, bg)));
      paper[y * w + x] = Math.max(16, bg);
      ink[y * w + x] = v;
      ih[Math.round(v * 255)]++;
    }
  }
  const pct = (p: number) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += ih[v]; if (acc >= N * p) return v / 255; } return 1; };
  const noise = pct(0.6);
  const strong = Math.max(0.1, pct(0.97));
  const lo = Math.max(0.06, Math.min(noise * 1.6 + 0.03, strong * 0.5), strong * 0.3);
  const hi = Math.max(lo + 0.05, strong * 0.75);

  const alpha = new Uint8Array(N);
  for (let i = 0; i < N; i++) alpha[i] = Math.round(255 * Math.max(0, Math.min(1, (ink[i] - lo) / (hi - lo))));

  // Drop isolated specks, which would otherwise widen the trimmed bounds.
  const seen = new Uint8Array(N);
  const minArea = Math.max(6, Math.round(N / 20000));
  const stack: number[] = [];
  const kept: number[][] = [];
  for (let s = 0; s < N; s++) {
    if (seen[s] || alpha[s] < 40) continue;
    const comp = [s];
    let peak = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, edge = 0;
    seen[s] = 1;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop()!, x = i % w, y = (i / w) | 0;
      if (alpha[i] > peak) peak = alpha[i];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge++;
      for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let k = Math.max(0, x - 1); k <= Math.min(w - 1, x + 1); k++) {
        const q = j * w + k;
        if (!seen[q] && alpha[q] >= 40) { seen[q] = 1; stack.push(q); comp.push(q); }
      }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    // Shadows, table edges and page borders hug the frame.
    const border = edge > Math.min(w, h) * 0.08 && (comp.length > bw * bh * 0.3 || bw > w * 0.9 || bh > h * 0.9);
    if (comp.length < minArea || peak < 150 || border) for (const i of comp) alpha[i] = 0;
    else kept.push(comp);
  }
  const largest = kept.reduce((m, c) => Math.max(m, c.length), 0);
  let chroma = 0, depth = 0;
  for (const comp of kept) {
    if (comp.length < largest * 0.02) { for (const i of comp) alpha[i] = 0; continue; }
    for (let n = 0; n < comp.length; n += 3) {
      const i = comp[n], gain = 255 / paper[i];
      const r = d[i * 4] * gain * balance[0], g = d[i * 4 + 1] * gain * balance[1], b = d[i * 4 + 2] * gain * balance[2];
      chroma += Math.max(r, g, b) - Math.min(r, g, b);
      depth += Math.max(0, 255 - (r + g + b) / 3);
    }
  }
  // Near-neutral ink becomes plain dark gray instead of a tinted one.
  const sat = chroma < depth * 0.4 ? 0 : 0.8;

  for (let i = 0; i < N; i++) {
    let a = alpha[i];
    if (a && a < 40) {
      const x = i % w;
      const near = (x > 0 && alpha[i - 1] >= 40) || (x < w - 1 && alpha[i + 1] >= 40) || (i >= w && alpha[i - w] >= 40) || (i + w < N && alpha[i + w] >= 40);
      if (!near) a = 0;
    }
    const o = i * 4;
    if (a) {
      // Undo the lighting, then deepen faint strokes while keeping their hue.
      const gain = 255 / paper[i];
      const r = Math.min(255, d[o] * gain * balance[0]), g = Math.min(255, d[o + 1] * gain * balance[1]), b = Math.min(255, d[o + 2] * gain * balance[2]);
      const k = Math.max(1, Math.min(5, 0.8 / Math.max(0.12, ink[i])));
      const avg = (r + g + b) / 3;
      d[o] = 255 - (255 - (avg + (r - avg) * sat)) * k;
      d[o + 1] = 255 - (255 - (avg + (g - avg) * sat)) * k;
      d[o + 2] = 255 - (255 - (avg + (b - avg) * sat)) * k;
    }
    d[o + 3] = Math.round((d[o + 3] * a) / 255);
  }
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