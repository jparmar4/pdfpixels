export type ScanEnhancement = 'original' | 'gray' | 'boosted' | 'bw';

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
