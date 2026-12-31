/**
 * Classical (non-model) document enhancement for scanned and photographed pages.
 * Pure pixel math on RGBA buffers, so it runs in a Web Worker, on the main thread, or in Node.
 */

export type EnhanceColorMode = 'color' | 'gray' | 'bw';

export interface EnhanceSettings {
  /** 0-100: flattens uneven lighting and pushes paper toward white. */
  whiten: number;
  /** 0-100: stretches ink toward black and paper toward white. */
  contrast: number;
  /** 0-100: edge-preserving noise reduction. */
  denoise: number;
  /** 0-100: unsharp masking of text edges. */
  sharpen: number;
  colorMode: EnhanceColorMode;
}

export type EnhancePresetId = 'balanced' | 'photo' | 'faded' | 'gentle' | 'bw';

export interface EnhancePreset {
  id: EnhancePresetId;
  label: string;
  hint: string;
  settings: EnhanceSettings;
}

export const ENHANCE_PRESETS: EnhancePreset[] = [
  {
    id: 'balanced',
    label: 'Clean scan',
    hint: 'Whitens gray or yellow paper and crisps text. Keeps ink and stamp colors.',
    settings: { whiten: 85, contrast: 55, denoise: 40, sharpen: 55, colorMode: 'color' },
  },
  {
    id: 'photo',
    label: 'Phone photo',
    hint: 'Stronger shadow removal and noise cleanup for pages shot with a camera.',
    settings: { whiten: 100, contrast: 65, denoise: 65, sharpen: 60, colorMode: 'color' },
  },
  {
    id: 'faded',
    label: 'Faded or soft text',
    hint: 'Darkens faint print and sharpens blurry or low-resolution scans.',
    settings: { whiten: 90, contrast: 80, denoise: 40, sharpen: 80, colorMode: 'color' },
  },
  {
    id: 'gentle',
    label: 'Gentle (keep photos)',
    hint: 'Light cleanup for pages that contain pictures, charts, or colored backgrounds.',
    settings: { whiten: 45, contrast: 30, denoise: 30, sharpen: 45, colorMode: 'color' },
  },
  {
    id: 'bw',
    label: 'Black & white',
    hint: 'High-contrast output for printing text-only pages.',
    settings: { whiten: 100, contrast: 80, denoise: 50, sharpen: 50, colorMode: 'bw' },
  },
];

export function getEnhancePreset(id: EnhancePresetId): EnhancePreset {
  return ENHANCE_PRESETS.find((preset) => preset.id === id) ?? ENHANCE_PRESETS[0];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const unit = (v: number) => clamp01((Number.isFinite(v) ? v : 0) / 100);

function percentile(hist: ArrayLike<number>, total: number, q: number): number {
  const target = total * q;
  let acc = 0;
  for (let i = 0; i < hist.length; i++) {
    acc += hist[i];
    if (acc >= target) return i;
  }
  return hist.length - 1;
}

interface BackgroundGrid {
  gw: number;
  gh: number;
  cell: number;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  paper: number;
  /** Smoothed paper brightness per cell. */
  l: Float32Array;
  /** 1 where a cell holds content (photo, solid block) rather than paper. */
  content: Uint8Array;
  /** Share of pixels inside each cell that sit near its paper level. */
  flat: Float32Array;
}

function gridPass(src: Float32Array, gw: number, gh: number, radius: number, mode: 'max' | 'min' | 'mean') {
  const out = new Float32Array(src.length);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let acc = mode === 'max' ? -Infinity : mode === 'min' ? Infinity : 0;
      let n = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= gh) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= gw) continue;
          const v = src[ny * gw + nx];
          if (mode === 'max') acc = v > acc ? v : acc;
          else if (mode === 'min') acc = v < acc ? v : acc;
          else acc += v;
          n++;
        }
      }
      out[y * gw + x] = mode === 'mean' ? acc / n : acc;
    }
  }
  return out;
}

/** Estimates the per-channel paper color across the page on a coarse grid. */
function estimateBackground(d: Uint8ClampedArray, lum: Uint8Array, w: number, h: number): BackgroundGrid {
  const cell = Math.max(6, Math.round(Math.max(w, h) / 44));
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  const n = gw * gh;
  const step = cell > 24 ? 2 : 1;
  const gl = new Float32Array(n);
  const gr = new Float32Array(n);
  const gg = new Float32Array(n);
  const gb = new Float32Array(n);
  const flat = new Float32Array(n);
  const hist = new Uint32Array(256);

  for (let gy = 0; gy < gh; gy++) {
    const y1 = Math.min(h, (gy + 1) * cell);
    for (let gx = 0; gx < gw; gx++) {
      const x1 = Math.min(w, (gx + 1) * cell);
      hist.fill(0);
      let count = 0;
      for (let y = gy * cell; y < y1; y += step) {
        for (let x = gx * cell; x < x1; x += step) {
          hist[lum[y * w + x]]++;
          count++;
        }
      }
      const lo = percentile(hist, count, 0.7);
      const hi = percentile(hist, count, 0.96);
      let near = 0;
      for (let v = Math.max(0, Math.floor(lo * 0.9)); v < 256; v++) near += hist[v];
      flat[gy * gw + gx] = count ? near / count : 0;
      let r = 0, g = 0, b = 0, l = 0, k = 0;
      for (let y = gy * cell; y < y1; y += step) {
        for (let x = gx * cell; x < x1; x += step) {
          const i = y * w + x;
          const v = lum[i];
          if (v < lo || v > hi) continue;
          r += d[i * 4];
          g += d[i * 4 + 1];
          b += d[i * 4 + 2];
          l += v;
          k++;
        }
      }
      const c = gy * gw + gx;
      k = k || 1;
      gl[c] = l / k;
      gr[c] = r / k;
      gg[c] = g / k;
      gb[c] = b / k;
    }
  }

  const sorted = Float32Array.from(gl).sort();
  const paper = sorted[Math.min(n - 1, Math.floor(n * 0.85))];

  // Cells covered by dense ink, logos, or photos are not paper: fill them from neighbours.
  const localMax = gridPass(gl, gw, gh, 2, 'max');
  const valid = new Uint8Array(n);
  let validCount = 0;
  const floor = Math.max(paper * 0.35, 30);
  let tr = 0, tg = 0, tb = 0;
  for (let i = 0; i < n; i++) {
    if (gl[i] >= floor && gl[i] >= localMax[i] * 0.72) {
      valid[i] = 1;
      validCount++;
      tr += gr[i]; tg += gg[i]; tb += gb[i];
    }
  }
  // The dark side of a hard shadow edge is still paper when it is flat, evenly lit
  // with its neighbours, and the same hue as the lit paper.
  if (validCount) {
    const sum = tr + tg + tb || 1;
    const hr = tr / sum, hb = tb / sum;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const i = y * gw + x;
        if (valid[i] || gl[i] < floor || flat[i] < 0.6) continue;
        const s = gr[i] + gg[i] + gb[i] || 1;
        if (Math.abs(gr[i] / s - hr) > 0.025 || Math.abs(gb[i] / s - hb) > 0.025) continue;
        let alike = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const j = ny * gw + nx;
          if (Math.abs(gl[j] - gl[i]) < gl[i] * 0.1 && flat[j] >= 0.6) alike++;
        }
        if (alike >= 3) {
          valid[i] = 1;
          validCount++;
        }
      }
    }
  }
  const content = new Uint8Array(n);
  for (let i = 0; i < n; i++) content[i] = valid[i] ? 0 : 1;
  if (validCount === 0) {
    gl.fill(255);
    gr.fill(255);
    gg.fill(255);
    gb.fill(255);
  } else {
    const channels = [gl, gr, gg, gb];
    let remaining = n - validCount;
    while (remaining > 0) {
      const filled: number[] = [];
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          const i = y * gw + x;
          if (valid[i]) continue;
          let k = 0;
          const acc = [0, 0, 0, 0];
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx, ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
              const j = ny * gw + nx;
              if (!valid[j]) continue;
              for (let c = 0; c < 4; c++) acc[c] += channels[c][j];
              k++;
            }
          }
          if (k) {
            for (let c = 0; c < 4; c++) channels[c][i] = acc[c] / k;
            filled.push(i);
          }
        }
      }
      for (const i of filled) valid[i] = 1;
      remaining -= filled.length;
    }
  }

  // Closing removes leftover dips from bold headings without moving shadow edges.
  const close = (src: Float32Array) => gridPass(gridPass(src, gw, gh, 1, 'max'), gw, gh, 1, 'min');
  const cl = close(gl);
  // Edge-aware smoothing keeps hard shadow boundaries in place.
  const smooth = (src: Float32Array, ref: Float32Array) => {
    const out = new Float32Array(n);
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const c = ref[y * gw + x];
        const tol = Math.max(8, c * 0.12);
        let acc = 0, wsum = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= gh) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= gw) continue;
            const j = ny * gw + nx;
            const diff = (ref[j] - c) / tol;
            const wt = Math.exp(-diff * diff) / (1 + dx * dx + dy * dy);
            acc += src[j] * wt;
            wsum += wt;
          }
        }
        out[y * gw + x] = acc / wsum;
      }
    }
    return out;
  };
  const cr = close(gr), cg = close(gg), cb = close(gb);
  return { gw, gh, cell, r: smooth(cr, cl), g: smooth(cg, cl), b: smooth(cb, cl), l: smooth(cl, cl), paper, content, flat };
}

function maxFilter(src: Float32Array, w: number, h: number, r: number, sign: 1 | -1) {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = -Infinity;
    for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, sign * src[y * w + k]);
    tmp[y * w + x] = sign * m;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = -Infinity;
    for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, sign * tmp[k * w + x]);
    out[y * w + x] = sign * m;
  }
  return out;
}

/**
 * Removes the narrow bands of leftover shading along hard shadow edges and page folds.
 * Only acts near strong lighting changes, so shaded table cells and photos elsewhere are untouched.
 */
function refineShadows(d: Uint8ClampedArray, lum: Uint8Array, w: number, h: number, bg: BackgroundGrid, whiten: number) {
  const { gw, gh, cell, l, content } = bg;
  const hi = gridPass(l, gw, gh, 2, 'max'), lo = gridPass(l, gw, gh, 2, 'min');
  // Ignore isolated rejected cells along the edge itself; protect larger content areas.
  const blocked = gridPass(Float32Array.from(content), gw, gh, 1, 'mean').map((v) => (v > 0.5 ? 1 : 0));
  const zone = new Float32Array(gw * gh);
  let any = false;
  for (let i = 0; i < zone.length; i++) {
    if (blocked[i]) continue;
    zone[i] = clamp01((1 - lo[i] / Math.max(1, hi[i]) - 0.08) / 0.1);
    if (zone[i] > 0) any = true;
  }
  if (!any) return;
  const mask = gridPass(zone, gw, gh, 1, 'mean');

  const s = Math.max(2, Math.round(Math.max(w, h) / 400));
  const sw = Math.ceil(w / s), sh = Math.ceil(h / s);
  const small = new Float32Array(sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    let acc = 0, k = 0;
    for (let yy = y * s; yy < Math.min(h, y * s + s); yy++) for (let xx = x * s; xx < Math.min(w, x * s + s); xx++) { acc += lum[yy * w + xx]; k++; }
    small[y * sw + x] = acc / k;
  }
  // A small window follows steep shadow edges; a wider one bridges thick strokes.
  const r = Math.max(2, Math.round(Math.max(sw, sh) / 160));
  const fine = maxFilter(maxFilter(small, sw, sh, r, 1), sw, sh, r, -1);
  const wide = maxFilter(maxFilter(small, sw, sh, r * 3, 1), sw, sh, r * 3, -1);
  const closed = gridPass(fine.map((v, i) => (v < wide[i] * 0.6 ? wide[i] : v)), sw, sh, 1, 'mean');
  const sorted = Float32Array.from(closed).sort();
  const target = sorted[Math.floor(sorted.length * 0.8)];
  const gain = new Float32Array(sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const i = y * sw + x;
    const c = Math.min(gh - 1, ((y * s) / cell) | 0) * gw + Math.min(gw - 1, ((x * s) / cell) | 0);
    // Deep, solid darkness is content, not leftover shading.
    const ratio = closed[i] / Math.max(1, target);
    const trust = clamp01((ratio - 0.45) / 0.15);
    gain[i] = 1 + (Math.max(1, 1 / Math.max(ratio, 0.55)) - 1) * mask[c] * trust * whiten;
  }
  for (let y = 0; y < h; y++) {
    const fy = Math.min(sh - 1, Math.max(0, (y + 0.5) / s - 0.5));
    const y0 = fy | 0, y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) / s - 0.5));
      const x0 = fx | 0, x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      const top = gain[y0 * sw + x0] + (gain[y0 * sw + x1] - gain[y0 * sw + x0]) * tx;
      const bot = gain[y1 * sw + x0] + (gain[y1 * sw + x1] - gain[y1 * sw + x0]) * tx;
      const g = top + (bot - top) * ty;
      if (g < 1.01) continue;
      const i = y * w + x, o = i * 4;
      d[o] *= g; d[o + 1] *= g; d[o + 2] *= g;
      lum[i] = (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29 + 128) >> 8;
    }
  }
}

/** Separable box blur with a running sum. */
function boxBlur(src: Uint8Array, dst: Uint8Array, tmp: Uint8Array, w: number, h: number, r: number) {
  const size = r * 2 + 1;
  const half = size >> 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let k = -r; k <= r; k++) sum += src[row + (k < 0 ? 0 : k >= w ? w - 1 : k)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = ((sum + half) / size) | 0;
      const add = x + r + 1;
      const sub = x - r;
      sum += src[row + (add >= w ? w - 1 : add)] - src[row + (sub < 0 ? 0 : sub)];
    }
  }
  const sums = new Int32Array(w);
  for (let k = -r; k <= r; k++) {
    const row = (k < 0 ? 0 : k >= h ? h - 1 : k) * w;
    for (let x = 0; x < w; x++) sums[x] += tmp[row + x];
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const add = Math.min(h - 1, y + r + 1) * w;
    const sub = Math.max(0, y - r) * w;
    for (let x = 0; x < w; x++) {
      dst[row + x] = ((sums[x] + half) / size) | 0;
      sums[x] += tmp[add + x] - tmp[sub + x];
    }
  }
}

const NOISE_BANDS = 8;

/**
 * Estimates grain per region from differences between nearby pixels.
 * Measured before brightening (which clips at white) and scaled by `gainAt`.
 */
function estimateNoise(lum: Uint8Array, w: number, h: number, gap: number, gainAt?: (x: number, y: number) => number) {
  const bands = NOISE_BANDS;
  const map = new Float32Array(bands * bands);
  const levels: number[] = [];
  const stride = Math.max(1, Math.floor(Math.sqrt((w * h) / 200000)));
  const hist = new Uint32Array(256);
  for (let by = 0; by < bands; by++) {
    for (let bx = 0; bx < bands; bx++) {
      hist.fill(0);
      let total = 0;
      const xs = Math.floor((bx * w) / bands), ys = Math.floor((by * h) / bands);
      const y1 = Math.floor(((by + 1) * h) / bands), x1 = Math.min(w - gap, Math.floor(((bx + 1) * w) / bands));
      for (let y = ys; y < y1; y += stride) {
        for (let x = xs; x < x1; x += stride) {
          const i = y * w + x;
          hist[Math.abs(lum[i] - lum[i + gap])]++;
          total++;
        }
      }
      if (total < 20) continue;
      // Interpolated median absolute difference, converted to a standard deviation.
      const target = total / 2;
      let acc = 0, m = 0;
      while (m < 255 && acc + hist[m] < target) acc += hist[m++];
      const median = Math.max(0, m - 0.5 + (target - acc) / Math.max(1, hist[m]));
      const gain = gainAt ? gainAt((xs + x1) / 2, (ys + y1) / 2) : 1;
      const level = Math.min(24, median * 1.05 * gain);
      map[by * bands + bx] = level;
      levels.push(level);
    }
  }
  if (!levels.length) return { typical: 0, high: 0, map };
  levels.sort((p, q) => p - q);
  const typical = Math.min(16, levels[Math.floor(levels.length * 0.5)]);
  const high = levels[Math.floor(levels.length * 0.85)];
  // Dense text or photos inflate a region's estimate, so cap and smooth it.
  for (let i = 0; i < map.length; i++) map[i] = Math.min(map[i], high);
  const smooth = gridPass(map, bands, bands, 1, 'mean');
  return { typical, high, map: smooth.map((v, i) => Math.max(v, (v + map[i]) / 2)) };
}

/** Edge-preserving sigma filter: averages only neighbours close in brightness. */
function denoisePlane(src: Uint8Array, dst: Uint8Array, w: number, h: number, strength: number, radius: number, noise: number) {
  const sigma = Math.min(48, 5 + strength * 14 + noise * (1 + strength * 1.8));
  const weight = new Float32Array(256);
  for (let i = 0; i < 256; i++) weight[i] = Math.exp(-(i * i) / (2 * sigma * sigma));
  dst.set(src);
  const offsets: number[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if ((dx || dy) && dx * dx + dy * dy <= radius * radius + 1) offsets.push(dy * w + dx);
    }
  }
  const off = Int32Array.from(offsets);
  const mix = Math.min(1, 0.4 + strength);
  for (let y = radius; y < h - radius; y++) {
    for (let x = radius; x < w - radius; x++) {
      const i = y * w + x;
      const v = src[i];
      let sum = v;
      let total = 1;
      for (let k = 0; k < off.length; k++) {
        const o = src[i + off[k]];
        const wt = weight[o > v ? o - v : v - o];
        sum += o * wt;
        total += wt;
      }
      dst[i] = (v + (sum / total - v) * mix + 0.5) | 0;
    }
  }
}

/** Brightness of the ink: a low percentile among pixels clearly darker than paper. */
function inkLevel(hist: Uint32Array, total: number, paper: number, noise: number) {
  const limit = Math.max(1, Math.floor(paper - Math.max(25, noise * 4)));
  let dark = 0;
  for (let i = 0; i < limit; i++) dark += hist[i];
  if (dark < total * 0.002) return 60;
  return percentile(hist, dark, 0.15);
}

function buildToneCurve(lum: Uint8Array, contrast: number, whiten: number, mode: EnhanceColorMode, noise: number) {
  const hist = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < lum.length; i += 3) {
    hist[lum[i]]++;
    total++;
  }
  const paper = percentile(hist, total, 0.75);
  // Share of pixels that are paper-like; its lower tail shows how far noise reaches.
  const paperFloor = percentile(hist, total, 0.4);
  // Limited so sparse or very faint pages are not over-stretched.
  const ink = Math.max(0, Math.min(inkLevel(hist, total, paper, noise), paper - 70, 170));
  const curve = new Uint8Array(256);

  if (mode === 'bw') {
    // Otsu threshold between ink and paper.
    let sumAll = 0;
    for (let i = 0; i < 256; i++) sumAll += i * hist[i];
    let wB = 0, sumB = 0, best = 0, threshold = 170;
    for (let i = 0; i < 256; i++) {
      wB += hist[i];
      if (!wB) continue;
      const wF = total - wB;
      if (!wF) break;
      sumB += i * hist[i];
      const diff = sumB / wB - (sumAll - sumB) / wF;
      const between = wB * wF * diff * diff;
      if (between > best) {
        best = between;
        threshold = i;
      }
    }
    const spread = 34 - contrast * 22;
    threshold = Math.max(90, Math.min(paper - 28 - noise * 3 - spread * 0.5, threshold + (contrast - 0.5) * 30));
    for (let i = 0; i < 256; i++) {
      const t = clamp01((i - (threshold - spread)) / (2 * spread));
      curve[i] = Math.round(255 * t * t * (3 - 2 * t));
    }
    return { curve, stretch: 1 };
  }

  // Faint print needs a fuller stretch to reach the same darkness.
  const faint = clamp01((ink - 60) / 90);
  const black = ink * Math.min(1.05, contrast * (1.2 + faint * 0.6)) + Math.max(0, contrast - 0.5) * 30 * (1 - faint);
  // Clean pages keep a higher white point so faint marks survive.
  const grain = clamp01(noise / 4);
  const tail = Math.min(Math.max(0, paper - paperFloor), 4 + noise * 2);
  const clean = Math.min(255, paper) - 4 - grain * 4 - Math.max(tail, noise * 2) - contrast * (3 + grain * 5);
  const white = Math.max(black + 60, Math.max(150, 255 - (255 - clean) * Math.min(1, Math.max(whiten * 1.1, contrast * 0.6))));
  const gamma = 1 + contrast * 0.6;
  for (let i = 0; i < 256; i++) {
    const t = clamp01((i - black) / (white - black));
    curve[i] = Math.round(255 * Math.pow(t, gamma));
  }
  return { curve, stretch: Math.min(2.5, 255 / Math.max(60, white - black)) };
}

/** True when nearly every pixel is pure black or white, as in fax and 1-bit scans. */
export function isBilevel(d: Uint8ClampedArray, lum?: Uint8Array): boolean {
  const n = d.length >> 2;
  const step = Math.max(1, Math.floor(n / 100000));
  let mid = 0, dark = 0, total = 0, tinted = 0;
  for (let i = 0; i < n; i += step) {
    const o = i * 4, r = d[o], g = d[o + 1], b = d[o + 2];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 12 && ++tinted > 20) return false;
    const v = lum ? lum[i] : g;
    total++;
    if (v < 40) dark++;
    else if (v < 215) mid++;
  }
  return total > 0 && dark > 0 && mid < total * 0.03 && mid < dark * 0.6 + total * 0.004;
}

/**
 * Enhances an RGBA page bitmap in place.
 * `detailScale` is how many output pixels cover one source pixel (1 when not enlarged),
 * so filters match the size of the original scan detail.
 */
export function enhanceDocument(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  settings: EnhanceSettings,
  detailScale = 1,
): void {
  const n = w * h;
  if (w < 8 || h < 8 || d.length < n * 4) return;
  const whiten = unit(settings.whiten);
  const contrast = unit(settings.contrast);
  const denoise = unit(settings.denoise);
  const sharpen = unit(settings.sharpen);
  const mode = settings.colorMode;
  if (!whiten && !contrast && !denoise && !sharpen && mode === 'color') return;

  // Filter sizes follow the page: 1 unit is about one pixel at 150 DPI on A4.
  const px = Math.max(0.6, Math.max(w, h) / 1750);
  const scale = Math.max(1, Math.min(3, detailScale || 1));

  let lum = new Uint8Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) lum[i] = (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29 + 128) >> 8;

  if (isBilevel(d, lum)) {
    // Fax-style scans have no tones to recover; filtering would only thicken strokes.
    for (let i = 0, o = 0; i < n; i++, o += 4) d[o] = d[o + 1] = d[o + 2] = lum[i];
    return;
  }

  let effectiveWhiten = whiten;
  const gap = Math.max(1, Math.round(scale * 2));
  let noiseInfo: ReturnType<typeof estimateNoise> | null = null;
  if (whiten > 0) {
    const bg = estimateBackground(d, lum, w, h);
    // Light text on a dark page: flattening would destroy it.
    if (bg.paper < 70) effectiveWhiten = 0;
    else {
      const { gw, gh, cell } = bg;
      const gain = (src: Float32Array) => src.map((v) => 1 + (255 / Math.max(v, 40) - 1) * whiten);
      const gR = gain(bg.r), gG = gain(bg.g), gB = gain(bg.b);
      noiseInfo = estimateNoise(lum, w, h, gap, (x, y) => gG[Math.min(gh - 1, (y / cell) | 0) * gw + Math.min(gw - 1, (x / cell) | 0)]);
      const x0s = new Int32Array(w), x1s = new Int32Array(w), txs = new Float32Array(w);
      for (let x = 0; x < w; x++) {
        const f = Math.min(gw - 1, Math.max(0, (x + 0.5) / cell - 0.5));
        x0s[x] = Math.floor(f);
        x1s[x] = Math.min(gw - 1, x0s[x] + 1);
        txs[x] = f - x0s[x];
      }
      const rowR = new Float32Array(gw), rowG = new Float32Array(gw), rowB = new Float32Array(gw);
      for (let y = 0; y < h; y++) {
        const f = Math.min(gh - 1, Math.max(0, (y + 0.5) / cell - 0.5));
        const y0 = Math.floor(f), y1 = Math.min(gh - 1, y0 + 1), ty = f - y0;
        for (let c = 0; c < gw; c++) {
          const a = y0 * gw + c, b = y1 * gw + c;
          rowR[c] = gR[a] + (gR[b] - gR[a]) * ty;
          rowG[c] = gG[a] + (gG[b] - gG[a]) * ty;
          rowB[c] = gB[a] + (gB[b] - gB[a]) * ty;
        }
        for (let x = 0; x < w; x++) {
          const i = y * w + x, o = i * 4;
          const a = x0s[x], b = x1s[x], t = txs[x];
          const kr = rowR[a] + (rowR[b] - rowR[a]) * t;
          const kg = rowG[a] + (rowG[b] - rowG[a]) * t;
          const kb = rowB[a] + (rowB[b] - rowB[a]) * t;
          // Correct the paper tint in proportion to how much paper shows through,
          // so neutral ink on yellowed paper does not pick up the opposite tint.
          const kl = (kr * 77 + kg * 150 + kb * 29) / 256;
          const share = Math.min(1, (lum[i] * kl) / 160);
          const r = d[o] * (kl + (kr - kl) * share);
          const g = d[o + 1] * (kl + (kg - kl) * share);
          const bl = d[o + 2] * (kl + (kb - kl) * share);
          d[o] = r;
          d[o + 1] = g;
          d[o + 2] = bl;
          lum[i] = (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29 + 128) >> 8;
        }
      }
      refineShadows(d, lum, w, h, bg, whiten);
    }
  }

  let work = new Uint8Array(n);
  const { typical: noise, high, map: noiseMap } = noiseInfo ?? estimateNoise(lum, w, h, gap);
  if (denoise > 0) {
    const radius = Math.max(1, Math.min(2, Math.round((0.6 + denoise * 0.8) * Math.max(px, scale * 0.9))));
    denoisePlane(lum, work, w, h, denoise, radius, noise * 0.7 + high * 0.3);
    [lum, work] = [work, lum];

    // Clear grain from bare paper. Grain averages out over a small window while
    // strokes stay darker, so faint print survives even in noisy shadows.
    if (high > 2 && effectiveWhiten > 0) {
      const soft = new Uint8Array(n);
      boxBlur(lum, soft, work, w, h, Math.max(2, Math.min(5, Math.round(1.6 * Math.max(px, scale)))));
      const hist = new Uint32Array(256);
      let total = 0;
      for (let i = 0; i < n; i += 5) {
        hist[soft[i]]++;
        total++;
      }
      const paper = percentile(hist, total, 0.6);
      const strength = Math.min(1, effectiveWhiten * 1.2) * Math.min(1, 0.6 + denoise);
      const band = NOISE_BANDS;
      const row = new Float32Array(w);
      const cols = new Float32Array(w);
      for (let x = 0; x < w; x++) cols[x] = Math.min(band - 1, Math.max(0, ((x + 0.5) / w) * band - 0.5));
      const line = new Float32Array(band);
      for (let y = 0; y < h; y++) {
        const fy = Math.min(band - 1, Math.max(0, ((y + 0.5) / h) * band - 0.5));
        const y0 = Math.floor(fy), y1 = Math.min(band - 1, y0 + 1), ty = fy - y0;
        for (let c = 0; c < band; c++) line[c] = Math.min(40, 4 + (noiseMap[y0 * band + c] * (1 - ty) + noiseMap[y1 * band + c] * ty) * (1.1 + denoise * 0.8));
        for (let x = 0; x < w; x++) {
          const x0 = cols[x] | 0, x1 = Math.min(band - 1, x0 + 1);
          row[x] = line[x0] + (line[x1] - line[x0]) * (cols[x] - x0);
        }
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const reach = row[x];
          let depth = paper - soft[i];
          if (depth >= reach * 1.8) continue;
          // Pale colored ink (stamps, ballpoint) is content even when its brightness is close to paper.
          const o = i * 4;
          const tint = Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]);
          if (tint > 18) depth += (tint - 18) * 1.5;
          if (depth >= reach * 1.8) continue;
          const weight = strength * clamp01((reach * 1.8 - depth) / (reach * 0.8));
          lum[i] = (lum[i] + (Math.max(paper, 250) - lum[i]) * weight + 0.5) | 0;
        }
      }
    }
  }

  const { curve, stretch } = buildToneCurve(lum, contrast, effectiveWhiten, mode, (mode === 'bw' ? high : noise) * (1 - denoise * 0.4));

  let blurred: Uint8Array | null = null;
  if (sharpen > 0) {
    const radius = Math.max(1, Math.min(4, Math.round(Math.max(px * 0.9, scale * 0.8))));
    blurred = new Uint8Array(n);
    boxBlur(lum, blurred, work, w, h, radius);
    // A second pass approximates a Gaussian and avoids boxy halos.
    if (radius > 1) {
      const again = new Uint8Array(n);
      boxBlur(blurred, again, work, w, h, Math.max(1, radius >> 1));
      blurred = again;
    }
  }
  const amount = sharpen * 2.2;
  const core = 1.5 + denoise * 2 + high * 0.6;

  for (let i = 0, o = 0; i < n; i++, o += 4) {
    let v = lum[i];
    if (blurred) {
      let diff = v - blurred[i];
      const mag = diff < 0 ? -diff : diff;
      if (mag > core) {
        diff = (diff < 0 ? -(mag - core) : mag - core) * amount;
        // Limit overshoot so edges stay crisp without glowing halos.
        if (diff > 40) diff = 40 + (diff - 40) * 0.25;
        else if (diff < -70) diff = -70 + (diff + 70) * 0.25;
        v += diff;
        v = v < 0 ? 0 : v > 255 ? 255 : v | 0;
      }
    }
    const out = curve[v];
    if (mode !== 'color') {
      d[o] = d[o + 1] = d[o + 2] = out;
      continue;
    }
    const r = d[o], g = d[o + 1], b = d[o + 2];
    const base = (r * 77 + g * 150 + b * 29 + 128) >> 8;
    const hiC = Math.max(r, g, b), loC = Math.min(r, g, b);
    const chroma = hiC - loC;
    // Drop faint color casts (JPEG fringes, paper tint).
    const cast = Math.max(effectiveWhiten, 0.5);
    const keep = chroma >= 40 ? 1 : 1 - cast * clamp01((40 - chroma) / 28);
    const k = keep * Math.min(1.8, Math.max(0.85, out / Math.max(1, base))) * (1 + contrast * 0.25) * Math.min(1, (255 - out) / 24, out / 16);
    let nr = out + (r - base) * k, ng = out + (g - base) * k, nb = out + (b - base) * k;

    // Stamps and colored ink: deepen the ink in proportion instead of crushing it to black.
    const inkDepth = 255 - loC;
    // Near-black ink often carries a slight cast from the scanner, so it needs more color to count.
    const floorC = 12 + Math.max(0, 110 - base) * 0.45;
    const colorful = chroma > floorC ? clamp01((chroma / Math.max(inkDepth, 30) - 0.25) / 0.2) * clamp01((chroma - floorC) / 16) : 0;
    if (colorful > 0) {
      const boost = Math.min(1.8, 1 + (stretch - 1) * 0.6 + contrast * 0.3, Math.max(1, 225 / inkDepth)) * (0.75 + 0.25 * clamp01((inkDepth - 40) / 60));
      const sharpenShift = (lum[i] - v) * 0.6;
      // Carry over the cleanup applied to this pixel's brightness.
      const cleaned = clamp01((255 - lum[i]) / Math.max(1, 255 - base));
      const fade = Math.min(1, cleaned + 0.15);
      const gainC = boost * fade;
      const cr = 255 - (255 - r) * gainC - sharpenShift;
      const cg = 255 - (255 - g) * gainC - sharpenShift;
      const cb = 255 - (255 - b) * gainC - sharpenShift;
      nr += (cr - nr) * colorful;
      ng += (cg - ng) * colorful;
      nb += (cb - nb) * colorful;
    }
    d[o] = nr;
    d[o + 1] = ng;
    d[o + 2] = nb;
  }
}
