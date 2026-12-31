/** Crop box math in preview-canvas pixels. */

export type CropBox = { x: number; y: number; w: number; h: number };
export type CropCorner = 'nw' | 'ne' | 'sw' | 'se';

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Largest box of the given ratio that fits in maxW × maxH. */
export function fitRatio(ratio: number, maxW: number, maxH: number) {
  const w = Math.min(maxW, maxH * ratio);
  return { w, h: w / ratio };
}

/** Keeps a box inside the canvas, preserving its ratio when one is given. */
export function clampBox(box: CropBox, W: number, H: number, ratio: number | null = null, min = 20): CropBox {
  const lo = Math.min(min, W, H);
  let { w, h } = box;
  if (ratio) {
    ({ w, h } = fitRatio(ratio, Math.min(W, Math.max(w, lo)), H));
  } else {
    w = clamp(w, lo, W);
    h = clamp(h, lo, H);
  }
  return { x: clamp(box.x, 0, W - w), y: clamp(box.y, 0, H - h), w, h };
}

/** Reshapes a box to a new ratio around its center, keeping a similar area. */
export function reshapeBox(box: CropBox, ratio: number, W: number, H: number): CropBox {
  const area = Math.max(box.w * box.h, W * H * 0.25);
  const { w, h } = fitRatio(ratio, Math.min(W, Math.sqrt(area * ratio)), H);
  return clampBox({ x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h }, W, H, ratio);
}

/** Box spanned from a fixed anchor toward a pointer, bounded by the canvas. */
export function spanBox(ax: number, ay: number, px: number, py: number, W: number, H: number, ratio: number | null, min = 20, dir?: CropCorner): CropBox {
  const left = dir ? dir.endsWith('w') : px < ax;
  const up = dir ? dir.startsWith('n') : py < ay;
  const roomW = left ? ax : W - ax;
  const roomH = up ? ay : H - ay;
  let w = Math.max(0, left ? ax - px : px - ax);
  let h = Math.max(0, up ? ay - py : py - ay);
  if (ratio) {
    // Follow whichever axis the pointer pulled further.
    const want = Math.max(w, h * ratio, min);
    ({ w, h } = fitRatio(ratio, Math.min(want, roomW), roomH));
  } else {
    w = Math.min(roomW, Math.max(min, w));
    h = Math.min(roomH, Math.max(min, h));
  }
  return { x: left ? ax - w : ax, y: up ? ay - h : ay, w, h };
}

/** Maps a preview box to whole source pixels that stay inside the image. */
export function toSourcePixels(box: CropBox, W: number, H: number, srcW: number, srcH: number, ratio: number | null = null): CropBox {
  const kx = srcW / W, ky = srcH / H;
  let w = clamp(Math.round(box.w * kx), 1, srcW);
  let h = clamp(Math.round(box.h * ky), 1, srcH);
  if (ratio) {
    h = clamp(Math.round(w / ratio), 1, srcH);
    if (Math.abs(w / h - ratio) > 0.01 || h === srcH) w = clamp(Math.round(h * ratio), 1, srcW);
    if (ratio === 1) w = h = Math.min(w, h);
  }
  return { x: clamp(Math.round(box.x * kx), 0, srcW - w), y: clamp(Math.round(box.y * ky), 0, srcH - h), w, h };
}
