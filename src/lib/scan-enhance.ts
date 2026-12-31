export type ScanEnhancement = 'original' | 'gray' | 'boosted' | 'bw';

type Point = { x: number; y: number };

function dist(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Homography mapping a flat rectangle back onto the photographed page corners. */
function pageHomography(src: Point[], width: number, height: number) {
  const dst = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  const a: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const u = dst[i].x;
    const v = dst[i].y;
    a.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
    b.push(x);
    a.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
    b.push(y);
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let row = col + 1; row < 8; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-8) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const div = a[col][col];
    for (let j = col; j < 8; j++) a[col][j] /= div;
    b[col] /= div;
    for (let row = 0; row < 8; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let j = col; j < 8; j++) a[row][j] -= factor * a[col][j];
      b[row] -= factor * b[col];
    }
  }
  return b;
}

function warpPage(source: HTMLCanvasElement, corners: Point[], outW: number, outH: number) {
  const h = pageHomography(corners, outW, outH);
  if (!h) return null;
  const srcCtx = source.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) return null;
  const src = srcCtx.getImageData(0, 0, source.width, source.height);
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;
  const dest = outCtx.createImageData(outW, outH);
  const sw = source.width;
  const sh = source.height;
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const denom = h[6] * x + h[7] * y + 1;
      const sx = (h[0] * x + h[1] * y + h[2]) / denom;
      const sy = (h[3] * x + h[4] * y + h[5]) / denom;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const di = (y * outW + x) * 4;
      if (x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) {
        dest.data[di] = dest.data[di + 1] = dest.data[di + 2] = 255;
        dest.data[di + 3] = 255;
        continue;
      }
      const tx = sx - x0;
      const ty = sy - y0;
      for (let c = 0; c < 3; c++) {
        const i00 = (y0 * sw + x0) * 4 + c;
        const i10 = i00 + 4;
        const i01 = i00 + sw * 4;
        const i11 = i01 + 4;
        dest.data[di + c] =
          src.data[i00] * (1 - tx) * (1 - ty) +
          src.data[i10] * tx * (1 - ty) +
          src.data[i01] * (1 - tx) * ty +
          src.data[i11] * tx * ty;
      }
      dest.data[di + 3] = 255;
    }
  }
  outCtx.putImageData(dest, 0, 0);
  return out;
}

function detectPageCorners(source: HTMLCanvasElement): Point[] | null {
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const { width, height } = source;
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const lumAt = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
  };
  let border = 0;
  let samples = 0;
  for (let x = 0; x < width; x += 4) {
    border += lumAt(x, 1) + lumAt(x, height - 2);
    samples += 2;
  }
  for (let y = 0; y < height; y += 4) {
    border += lumAt(1, y) + lumAt(width - 2, y);
    samples += 2;
  }
  const edge = border / Math.max(1, samples);
  const paperOnDark = edge < 150;
  const step = Math.max(2, Math.round(Math.min(width, height) / 420));
  let paperCount = 0;
  let tl = { x: 0, y: 0, score: Infinity };
  let tr = { x: 0, y: 0, score: -Infinity };
  let br = { x: 0, y: 0, score: -Infinity };
  let bl = { x: 0, y: 0, score: Infinity };
  for (let y = 2; y < height - 2; y += step) {
    for (let x = 2; x < width - 2; x += step) {
      const lum = lumAt(x, y);
      const paper = paperOnDark ? lum > edge + 32 : lum < edge - 32;
      if (!paper) continue;
      paperCount++;
      const sum = x + y;
      const diff = x - y;
      if (sum < tl.score) tl = { x, y, score: sum };
      if (diff > tr.score) tr = { x, y, score: diff };
      if (sum > br.score) br = { x, y, score: sum };
      if (diff < bl.score) bl = { x, y, score: diff };
    }
  }
  const sampled = Math.ceil((width - 4) / step) * Math.ceil((height - 4) / step);
  if (paperCount < sampled * 0.28 || paperCount > sampled * 0.96) return null;
  const corners = [tl, tr, br, bl].map((p) => ({ x: p.x, y: p.y }));
  const top = dist(corners[0], corners[1]);
  const bottom = dist(corners[3], corners[2]);
  const left = dist(corners[0], corners[3]);
  const right = dist(corners[1], corners[2]);
  if (Math.min(top, bottom) < width * 0.35 || Math.min(left, right) < height * 0.35) return null;
  const area = Math.abs(
    corners[0].x * corners[1].y + corners[1].x * corners[2].y + corners[2].x * corners[3].y + corners[3].x * corners[0].y
    - (corners[1].x * corners[0].y + corners[2].x * corners[1].y + corners[3].x * corners[2].y + corners[0].x * corners[3].y),
  ) / 2;
  if (area < width * height * 0.28) return null;
  // Pull the quad inward a hair so the table edge stays out of the scan.
  const cx = corners.reduce((sum, p) => sum + p.x, 0) / 4;
  const cy = corners.reduce((sum, p) => sum + p.y, 0) / 4;
  return corners.map((p) => ({
    x: p.x + (cx - p.x) * 0.012,
    y: p.y + (cy - p.y) * 0.012,
  }));
}

/**
 * Finds a photographed page, flattens a small tilt or perspective, and crops
 * to the paper. Leaves the photo unchanged when the page edge is not clear.
 */
export function straightenScan(source: HTMLCanvasElement): HTMLCanvasElement {
  const corners = detectPageCorners(source);
  if (!corners) return source;
  const outW = Math.max(32, Math.round((dist(corners[0], corners[1]) + dist(corners[3], corners[2])) / 2));
  const outH = Math.max(32, Math.round((dist(corners[0], corners[3]) + dist(corners[1], corners[2])) / 2));
  return warpPage(source, corners, outW, outH) ?? source;
}

/** Estimates the paper brightness across the page to cancel shadows. */
function estimateBackground(lum: Uint8Array, w: number, h: number) {
  const cell = Math.max(8, Math.round(Math.max(w, h) / 32));
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  let grid = new Float32Array(gw * gh);
  const hist = new Uint32Array(256);
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      hist.fill(0);
      let n = 0;
      for (let y = gy * cell; y < Math.min(h, (gy + 1) * cell); y += 2) {
        for (let x = gx * cell; x < Math.min(w, (gx + 1) * cell); x += 2) {
          hist[lum[y * w + x]]++;
          n++;
        }
      }
      let acc = 0;
      let v = 255;
      while (v > 0 && (acc += hist[v]) < n * 0.1) v--;
      grid[gy * gw + gx] = v;
    }
  }
  const pass = (src: Float32Array, pick: (vals: number[]) => number) => {
    const out = new Float32Array(src.length);
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const vals: number[] = [];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh) vals.push(src[ny * gw + nx]);
        }
        out[y * gw + x] = pick(vals);
      }
    }
    return out;
  };
  // Dilate over dense ink, then smooth.
  grid = pass(grid, (v) => Math.max(...v));
  grid = pass(grid, (v) => v.reduce((a, b) => a + b, 0) / v.length);
  const global = Array.from(grid).sort((a, b) => a - b)[Math.floor(grid.length * 0.9)] || 255;
  // Large dark areas (photos, desk) shouldn't be blown out.
  const floor = Math.max(40, global * 0.45);
  for (let i = 0; i < grid.length; i++) grid[i] = Math.max(floor, grid[i]);

  return (x: number, y: number) => {
    const fx = Math.min(gw - 1, Math.max(0, x / cell - 0.5));
    const fy = Math.min(gh - 1, Math.max(0, y / cell - 0.5));
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1);
    const tx = fx - x0, ty = fy - y0;
    const top = grid[y0 * gw + x0] * (1 - tx) + grid[y0 * gw + x1] * tx;
    const bottom = grid[y1 * gw + x0] * (1 - tx) + grid[y1 * gw + x1] * tx;
    return top * (1 - ty) + bottom * ty;
  };
}

export function enhanceScan(d: Uint8ClampedArray, w: number, h: number, mode: ScanEnhancement) {
  if (mode === 'original') return;
  const lum = new Uint8Array(w * h);
  for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0;

  if (mode === 'gray') {
    for (let i = 0; i < lum.length; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = lum[i];
    return;
  }

  const bg = estimateBackground(lum, w, h);
  // Map normalized brightness: paper to white, ink darker.
  const [black, white] = mode === 'bw' ? [0.6, 0.8] : [0.25, 0.9];
  const curve = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const t = Math.max(0, Math.min(1, (i / 255 - black) / (white - black)));
    curve[i] = 255 * (mode === 'bw' ? t : Math.pow(t, 1.25));
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const gain = 255 / bg(x, y);
      const o = i * 4;
      if (mode === 'bw') {
        d[o] = d[o + 1] = d[o + 2] = curve[Math.min(255, (lum[i] * gain) | 0)];
      } else {
        const r = curve[Math.min(255, (d[o] * gain) | 0)];
        const g = curve[Math.min(255, (d[o + 1] * gain) | 0)];
        const b = curve[Math.min(255, (d[o + 2] * gain) | 0)];
        // Fade faint tints near white so cream paper comes out neutral.
        const low = Math.min(r, g, b);
        const t = low > 190 ? Math.min(1, (low - 190) / 45) : 0;
        d[o] = r + (255 - r) * t;
        d[o + 1] = g + (255 - g) * t;
        d[o + 2] = b + (255 - b) * t;
      }
    }
  }
}
