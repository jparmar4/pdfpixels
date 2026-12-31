/** Resolution-independent canvas effects, so preview and export match. */

type Source = CanvasImageSource;

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

/** Effects are tuned on a 900px image. */
export const effectScale = (w: number, h: number) => Math.max(w, h) / 900;

/** Averages down in halving steps so each block reflects its whole area. */
function shrink(src: Source, sx: number, sy: number, sw: number, sh: number, tw: number, th: number) {
  let cur = surface(sw, sh);
  cur.ctx.drawImage(src, sx, sy, sw, sh, 0, 0, cur.canvas.width, cur.canvas.height);
  while (cur.canvas.width / 2 >= tw && cur.canvas.height / 2 >= th && cur.canvas.width > 2) {
    const next = surface(cur.canvas.width / 2, cur.canvas.height / 2);
    next.ctx.drawImage(cur.canvas, 0, 0, next.canvas.width, next.canvas.height);
    cur = next;
  }
  const out = surface(tw, th);
  out.ctx.drawImage(cur.canvas, 0, 0, out.canvas.width, out.canvas.height);
  return out.canvas;
}

export function pixelate(ctx: CanvasRenderingContext2D, src: Source, x: number, y: number, w: number, h: number, block: number) {
  const cols = Math.max(1, Math.round(w / block));
  const rows = Math.max(1, Math.round(h / block));
  const tiny = shrink(src, x, y, w, h, cols, rows);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(x, y, w, h);
  ctx.drawImage(tiny, x, y, w, h);
  ctx.restore();
  return { cols, rows };
}

function boxPass(src: Uint8ClampedArray, dst: Uint8ClampedArray, w: number, h: number, r: number, horizontal: boolean) {
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const step = horizontal ? 4 : w * 4;
  const div = r * 2 + 1;
  for (let l = 0; l < lines; l++) {
    const base = horizontal ? l * w * 4 : l * 4;
    for (let c = 0; c < 4; c++) {
      const at = (i: number) => src[base + Math.min(len - 1, Math.max(0, i)) * step + c];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < len; i++) {
        dst[base + i * step + c] = sum / div;
        sum += at(i + r + 1) - at(i - r);
      }
    }
  }
}

/** Three box passes approximate a Gaussian and work where ctx.filter doesn't (Safari). */
export function gaussianBlur(ctx: CanvasRenderingContext2D, src: Source, w: number, h: number, sigma: number) {
  const k = Math.min(1, 4 / sigma);
  const small = shrink(src, 0, 0, w, h, Math.max(1, w * k), Math.max(1, h * k));
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  const img = sctx.getImageData(0, 0, small.width, small.height);
  const a = img.data;
  const b = new Uint8ClampedArray(a.length);
  const r = Math.max(1, Math.round(sigma * k * 0.9));
  for (let i = 0; i < 3; i++) {
    boxPass(a, b, small.width, small.height, r, true);
    boxPass(b, a, small.width, small.height, r, false);
  }
  sctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, w, h);
  ctx.restore();
}

export function motionBlur(ctx: CanvasRenderingContext2D, src: Source, w: number, h: number, distance: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const steps = Math.max(8, Math.min(40, Math.round(distance)));
  ctx.save();
  ctx.drawImage(src, 0, 0, w, h);
  for (let i = 0; i < steps; i++) {
    const t = (i / (steps - 1) - 0.5) * distance;
    // Running average keeps the result fully opaque.
    ctx.globalAlpha = 1 / (i + 1);
    ctx.drawImage(src, Math.cos(rad) * t, Math.sin(rad) * t, w, h);
  }
  ctx.restore();
}

export type CensorStyle = 'solid' | 'blur' | 'pixelate';
/** Region in 0–1 fractions of the image. */
export interface CensorRegion { x: number; y: number; w: number; h: number; style: CensorStyle; strength: number; color: string }

export function applyCensor(ctx: CanvasRenderingContext2D, regions: CensorRegion[]) {
  const { width: W, height: H } = ctx.canvas;
  for (const r of regions) {
    const x = Math.max(0, Math.floor(r.x * W));
    const y = Math.max(0, Math.floor(r.y * H));
    const w = Math.min(W - x, Math.ceil((r.x + r.w) * W) - x);
    const h = Math.min(H - y, Math.ceil((r.y + r.h) * H) - y);
    if (w < 1 || h < 1) continue;
    const k = r.strength / 100;
    // Sized from the shorter side so long text strips are still unreadable.
    const side = Math.max(Math.min(w, h), Math.max(w, h) / 4);
    if (r.style === 'solid') {
      ctx.fillStyle = r.color;
      ctx.fillRect(x, y, w, h);
    } else if (r.style === 'pixelate') {
      pixelate(ctx, ctx.canvas, x, y, w, h, Math.max(2, side / (18 - k * 14)));
    } else {
      const tile = surface(w, h);
      tile.ctx.drawImage(ctx.canvas, x, y, w, h, 0, 0, w, h);
      gaussianBlur(tile.ctx, tile.canvas, w, h, Math.max(1, side * (0.06 + k * 0.2)));
      ctx.clearRect(x, y, w, h);
      ctx.drawImage(tile.canvas, x, y);
    }
  }
}

export type MonoMode = 'gray' | 'threshold' | 'dither';
const luma = (d: Uint8ClampedArray, i: number) => {
  const a = d[i + 3] / 255;
  return (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) * a + 255 * (1 - a);
};

/** Otsu's method picks the threshold that best separates dark and light. */
export function otsuThreshold(d: Uint8ClampedArray): number {
  const hist = new Float64Array(256);
  const step = Math.max(1, Math.floor(d.length / 4 / 200000)) * 4;
  let total = 0, sum = 0;
  for (let i = 0; i < d.length; i += step) { const v = Math.round(luma(d, i)); hist[v]++; total++; sum += v; }
  let wB = 0, sumB = 0, best = 0, t = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist[v];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += v * hist[v];
    const diff = sumB / wB - (sum - sumB) / wF;
    const between = wB * wF * diff * diff;
    if (between > best) { best = between; t = v; }
  }
  return t;
}

export function toMonochrome(d: Uint8ClampedArray, w: number, h: number, mode: MonoMode, opts: { threshold: number; contrast: number; brightness: number; invert: boolean }) {
  const c = 1 + opts.contrast / 100;
  const shift = opts.brightness * 1.28;
  const tone = (i: number) => {
    const v = Math.max(0, Math.min(255, (luma(d, i) - 128) * c + 128 + shift));
    return opts.invert ? 255 - v : v;
  };
  const put = (i: number, v: number) => { d[i] = d[i + 1] = d[i + 2] = v; };
  if (mode === 'gray') {
    for (let i = 0; i < d.length; i += 4) put(i, (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722 - 128) * c + 128 + shift);
    if (opts.invert) for (let i = 0; i < d.length; i += 4) put(i, 255 - d[i]);
    return;
  }
  if (mode === 'threshold') {
    for (let i = 0; i < d.length; i += 4) { put(i, tone(i) > opts.threshold ? 255 : 0); d[i + 3] = 255; }
    return;
  }
  // Floyd–Steinberg error diffusion.
  let cur = new Float32Array(w + 2), next = new Float32Array(w + 2);
  for (let y = 0; y < h; y++) {
    next.fill(0);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const v = tone(i) + cur[x + 1];
      const out = v > opts.threshold ? 255 : 0;
      const err = v - out;
      cur[x + 2] += (err * 7) / 16;
      next[x] += (err * 3) / 16;
      next[x + 1] += (err * 5) / 16;
      next[x + 2] += err / 16;
      put(i, out);
      d[i + 3] = 255;
    }
    [cur, next] = [next, cur];
  }
}