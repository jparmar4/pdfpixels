/**
 * Alpha-matte refinement for foreground cutouts. All heavy filtering runs on
 * a bounded working resolution so cost and memory stay flat for large photos.
 */

/** Mean over a (2r+1)² window, O(n), with edge-aware normalization. */
export function boxMean(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let x = 0; x <= Math.min(r, w - 1); x++) sum += src[row + x];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1);
      if (x + r + 1 < w) sum += src[row + x + r + 1];
      if (x - r >= 0) sum -= src[row + x - r];
    }
  }
  const acc = new Float64Array(w);
  for (let y = 0; y <= Math.min(r, h - 1); y++) for (let x = 0; x < w; x++) acc[x] += tmp[y * w + x];
  for (let y = 0; y < h; y++) {
    const n = Math.min(h - 1, y + r) - Math.max(0, y - r) + 1;
    const row = y * w;
    for (let x = 0; x < w; x++) out[row + x] = acc[x] / n;
    if (y + r + 1 < h) for (let x = 0; x < w; x++) acc[x] += tmp[(y + r + 1) * w + x];
    if (y - r >= 0) for (let x = 0; x < w; x++) acc[x] -= tmp[(y - r) * w + x];
  }
  return out;
}

export type MatteCleanup = {
  /** Probabilities at or below this become fully transparent. */
  floor: number;
  /** Probabilities at or above this become fully opaque. */
  ceil: number;
  /** Drop detached regions smaller than this share of the largest region... */
  minIsland: number;
  /** ...unless they are at least this confident on average and not specks. */
  keepConfident: number;
};

/**
 * Cleans a model probability map in place: removes faint haze, detached
 * low-confidence blobs and specks, then stretches the transition band.
 */
export function cleanMatte(prob: Float32Array, w: number, h: number, o: MatteCleanup): void {
  const n = w * h;
  const label = new Int32Array(n);
  const queue = new Int32Array(n);
  const comps: Array<{ size: number; sum: number; peak: number }> = [];
  const seed = Math.max(o.floor, 0.3);

  for (let i = 0; i < n; i++) {
    if (label[i] || prob[i] < seed) continue;
    const id = comps.length + 1;
    let head = 0, tail = 0, sum = 0, peak = 0;
    queue[tail++] = i;
    label[i] = id;
    while (head < tail) {
      const p = queue[head++];
      const v = prob[p];
      sum += v;
      if (v > peak) peak = v;
      const x = p % w;
      const y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const q = ny * w + nx;
          if (!label[q] && prob[q] >= seed) {
            label[q] = id;
            queue[tail++] = q;
          }
        }
      }
    }
    comps.push({ size: tail, sum, peak });
  }

  const largest = comps.reduce((m, c) => Math.max(m, c.size), 0);
  const keep = new Uint8Array(comps.length + 1);
  comps.forEach((c, i) => {
    const mean = c.sum / c.size;
    const speck = c.size < Math.max(6, n * 0.0004);
    const weak = c.peak < 0.6 || mean < 0.5;
    const small = c.size < largest * o.minIsland;
    const kept = c.size === largest || (!speck && !weak && (!small || mean >= o.keepConfident));
    keep[i + 1] = kept ? 1 : 0;
  });

  // Soft pixels survive only near a kept region (hair, motion blur).
  const core = new Float32Array(n);
  for (let i = 0; i < n; i++) core[i] = keep[label[i]];
  const reach = Math.max(3, Math.round(Math.max(w, h) * 0.02));
  const near = boxMean(core, w, h, reach);

  const span = Math.max(1e-3, o.ceil - o.floor);
  for (let i = 0; i < n; i++) {
    if ((label[i] && !keep[label[i]]) || near[i] <= 1e-5) {
      prob[i] = 0;
      continue;
    }
    const t = Math.min(1, Math.max(0, (prob[i] - o.floor) / span));
    prob[i] = t;
  }
}

export type GuidedCoeffs = { a: [Float32Array, Float32Array, Float32Array]; b: Float32Array; w: number; h: number };

function channels(rgb: Uint8Array, n: number, stride: number): [Float32Array, Float32Array, Float32Array] {
  const c: [Float32Array, Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k][i] = rgb[i * stride + k] / 255;
  return c;
}

/** Color guided filter (He et al.): fits alpha ≈ a·rgb + b in each window. */
export function guidedCoefficients(
  rgb: Uint8Array, stride: number, alpha: Float32Array, w: number, h: number, r: number, eps: number,
): GuidedCoeffs {
  const n = w * h;
  const I = channels(rgb, n, stride);
  const mul = (x: Float32Array, y: Float32Array) => {
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = x[i] * y[i];
    return boxMean(o, w, h, r);
  };
  const [mR, mG, mB] = I.map((c) => boxMean(c, w, h, r));
  const mP = boxMean(alpha, w, h, r);
  const cR = mul(I[0], alpha), cG = mul(I[1], alpha), cB = mul(I[2], alpha);
  const rr = mul(I[0], I[0]), rg = mul(I[0], I[1]), rb = mul(I[0], I[2]);
  const gg = mul(I[1], I[1]), gb = mul(I[1], I[2]), bb = mul(I[2], I[2]);
  const aR = new Float32Array(n), aG = new Float32Array(n), aB = new Float32Array(n), b = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const vrr = rr[i] - mR[i] * mR[i] + eps, vrg = rg[i] - mR[i] * mG[i], vrb = rb[i] - mR[i] * mB[i];
    const vgg = gg[i] - mG[i] * mG[i] + eps, vgb = gb[i] - mG[i] * mB[i], vbb = bb[i] - mB[i] * mB[i] + eps;
    const pr = cR[i] - mR[i] * mP[i], pg = cG[i] - mG[i] * mP[i], pb = cB[i] - mB[i] * mP[i];
    const irr = vgg * vbb - vgb * vgb, irg = vgb * vrb - vrg * vbb, irb = vrg * vgb - vgg * vrb;
    const igg = vrr * vbb - vrb * vrb, igb = vrb * vrg - vrr * vgb, ibb = vrr * vgg - vrg * vrg;
    const inv = 1 / (vrr * irr + vrg * irg + vrb * irb);
    aR[i] = (irr * pr + irg * pg + irb * pb) * inv;
    aG[i] = (irg * pr + igg * pg + igb * pb) * inv;
    aB[i] = (irb * pr + igb * pg + ibb * pb) * inv;
    b[i] = mP[i] - aR[i] * mR[i] - aG[i] * mG[i] - aB[i] * mB[i];
  }
  return { a: [boxMean(aR, w, h, r), boxMean(aG, w, h, r), boxMean(aB, w, h, r)], b: boxMean(b, w, h, r), w, h };
}

/** Precomputed bilinear sampling positions from `dst` to `src` resolution. */
function axis(dst: number, src: number) {
  const i0 = new Int32Array(dst), i1 = new Int32Array(dst), f = new Float32Array(dst);
  for (let i = 0; i < dst; i++) {
    const s = Math.min(src - 1, Math.max(0, ((i + 0.5) * src) / dst - 0.5));
    i0[i] = Math.floor(s);
    i1[i] = Math.min(src - 1, i0[i] + 1);
    f[i] = s - i0[i];
  }
  return { i0, i1, f };
}

export type RefineOptions = {
  /** Filter radius in working pixels. */
  radius: number;
  eps: number;
  /** 0 keeps the model matte, 1 uses the filtered matte fully. */
  strength: number;
};

/**
 * Upscales a working-resolution matte to full size with a fast guided filter,
 * so edges snap to real image edges. Refinement is limited to the transition
 * band; solid interior and empty background stay untouched.
 */
export function refineMatte(
  alpha: Float32Array, workRgb: Uint8Array, w: number, h: number,
  fullRgba: Uint8Array, W: number, H: number, o: RefineOptions,
): Uint8Array {
  const n = w * h;
  const g = guidedCoefficients(workRgb, 3, alpha, w, h, o.radius, o.eps);
  const mean = boxMean(alpha, w, h, o.radius);
  const band = new Float32Array(n);
  for (let i = 0; i < n; i++) band[i] = mean[i] > 0.002 && mean[i] < 0.998 ? 1 : 0;

  const ax = axis(W, w), ay = axis(H, h);
  const [aR, aG, aB] = g.a;
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const r0 = ay.i0[y] * w, r1 = ay.i1[y] * w, fy = ay.f[y];
    for (let x = 0; x < W; x++) {
      const p00 = r0 + ax.i0[x], p01 = r0 + ax.i1[x], p10 = r1 + ax.i0[x], p11 = r1 + ax.i1[x];
      const p = y * W + x;
      if (!band[p00] && !band[p01] && !band[p10] && !band[p11]) {
        out[p] = alpha[p00] > 0.5 ? 255 : 0;
        continue;
      }
      const fx = ax.f[x];
      const w00 = (1 - fx) * (1 - fy), w01 = fx * (1 - fy), w10 = (1 - fx) * fy, w11 = fx * fy;
      const base = alpha[p00] * w00 + alpha[p01] * w01 + alpha[p10] * w10 + alpha[p11] * w11;
      const i = p * 4;
      const q =
        ((aR[p00] * w00 + aR[p01] * w01 + aR[p10] * w10 + aR[p11] * w11) * fullRgba[i] +
          (aG[p00] * w00 + aG[p01] * w01 + aG[p10] * w10 + aG[p11] * w11) * fullRgba[i + 1] +
          (aB[p00] * w00 + aB[p01] * w01 + aB[p10] * w10 + aB[p11] * w11) * fullRgba[i + 2]) / 255 +
        (g.b[p00] * w00 + g.b[p01] * w01 + g.b[p10] * w10 + g.b[p11] * w11);
      let v = base + (Math.min(1, Math.max(0, q)) - base) * o.strength;
      // Trim the faint skirt the filter leaves around edges.
      v = Math.min(1, Math.max(0, (v - 0.06) / 0.88));
      out[p] = Math.round(v * 255);
    }
  }
  return out;
}

/**
 * Removes background color bleeding into semi-transparent edge pixels
 * (blur-fusion foreground estimation, Forte & Pitié 2021). Returns a new
 * RGBA buffer with `mask` as alpha.
 */
export function decontaminate(rgba: Uint8Array, mask: Uint8Array, W: number, H: number): Uint8Array {
  const out = new Uint8Array(rgba.length);
  out.set(rgba);
  let edges = 0;
  for (let p = 0; p < mask.length; p++) {
    const a = rgba[p * 4 + 3] === 255 ? mask[p] : Math.round((mask[p] * rgba[p * 4 + 3]) / 255);
    out[p * 4 + 3] = a;
    if (a > 0 && a < 255) edges++;
  }
  if (!edges) return out;

  // Estimate local foreground and background colors on a reduced grid.
  const step = Math.max(1, Math.ceil(Math.max(W, H) / 768));
  const w = Math.ceil(W / step), h = Math.ceil(H / step), n = w * h;
  const A = new Float32Array(n);
  const C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let cnt = 0, sa = 0, sr = 0, sg = 0, sb = 0;
      for (let yy = y * step; yy < Math.min(H, (y + 1) * step); yy++) {
        for (let xx = x * step; xx < Math.min(W, (x + 1) * step); xx++) {
          const p = yy * W + xx;
          sa += mask[p]; sr += rgba[p * 4]; sg += rgba[p * 4 + 1]; sb += rgba[p * 4 + 2];
          cnt++;
        }
      }
      const k = 1 / (255 * cnt), i = y * w + x;
      A[i] = sa * k; C[0][i] = sr * k; C[1][i] = sg * k; C[2][i] = sb * k;
    }
  }

  const r = Math.max(4, Math.round(Math.max(w, h) / 40));
  // Weight confident pixels so mixed edge colors don't pollute the estimates.
  const fw = new Float32Array(n), bw = new Float32Array(n);
  for (let i = 0; i < n; i++) { fw[i] = A[i] ** 3; bw[i] = (1 - A[i]) ** 3; }
  const fSum = boxMean(fw, w, h, r), bSum = boxMean(bw, w, h, r);
  const estimate = (weight: Float32Array, sum: Float32Array) => C.map((c) => {
    const t = new Float32Array(n);
    for (let i = 0; i < n; i++) t[i] = c[i] * weight[i];
    const m = boxMean(t, w, h, r);
    for (let i = 0; i < n; i++) m[i] = sum[i] > 1e-4 ? m[i] / sum[i] : c[i];
    return m;
  });
  const F = estimate(fw, fSum), B = estimate(bw, bSum);

  for (let y = 0; y < H; y++) {
    const row = ((y / step) | 0) * w;
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const m = mask[p];
      if (m === 0 || m === 255) continue;
      const i = row + ((x / step) | 0);
      if (fSum[i] <= 1e-4 || bSum[i] <= 1e-4) continue;
      const a = m / 255;
      for (let c = 0; c < 3; c++) {
        const v = rgba[p * 4 + c] / 255;
        const f = F[c][i] + a * (v - a * F[c][i] - (1 - a) * B[c][i]);
        out[p * 4 + c] = Math.round(Math.min(1, Math.max(0, f)) * 255);
      }
    }
  }
  return out;
}

/**
 * Flat vector-style graphics (logos, icons, mock shapes) on one solid color
 * confuse photo-trained models. Returns a keyed matte for such images, or
 * null for anything that looks like a photograph.
 */
export function flatGraphicMatte(rgb: Uint8Array, w: number, h: number): Float32Array | null {
  const n = w * h;
  if (w < 16 || h < 16) return null;
  const dist = (p: number, r: number, g: number, b: number) =>
    Math.max(Math.abs(rgb[p * 3] - r), Math.abs(rgb[p * 3 + 1] - g), Math.abs(rgb[p * 3 + 2] - b));

  // The dominant border color must cover nearly the whole frame edge.
  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
  const counts = new Map<number, number>();
  let top = 0, topN = 0;
  for (const p of border) {
    const k = ((rgb[p * 3] >> 3) << 10) | ((rgb[p * 3 + 1] >> 3) << 5) | (rgb[p * 3 + 2] >> 3);
    const c = (counts.get(k) || 0) + 1;
    counts.set(k, c);
    if (c > topN) { topN = c; top = p; }
  }
  const [br, bg, bb] = [rgb[top * 3], rgb[top * 3 + 1], rgb[top * 3 + 2]];
  if (border.filter((p) => dist(p, br, bg, bb) <= 10).length < border.length * 0.85) return null;

  // Flood the backdrop in from the edge; enclosed areas stay foreground.
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  const visit = (p: number) => {
    if (!isBg[p] && dist(p, br, bg, bb) <= 18) { isBg[p] = 1; queue[tail++] = p; }
  };
  for (const p of border) visit(p);
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < n - w) visit(p + w);
  }
  const fgCount = n - tail;
  if (fgCount < n * 0.01 || fgCount > n * 0.9) return null;

  // Photographs have texture; flat fills don't.
  let flat = 0, exact = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (isBg[p]) { if (dist(p, br, bg, bb) <= 6) exact++; continue; }
      const r = rgb[p * 3], g = rgb[p * 3 + 1], b = rgb[p * 3 + 2];
      if (dist(p + 1, r, g, b) <= 4 && dist(p + w, r, g, b) <= 4) flat++;
    }
  }
  // Tolerances leave room for JPEG noise around edges.
  if (exact < tail * 0.8 || flat < fgCount * 0.7) return null;

  const out = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    if (isBg[p]) continue;
    // Soften anti-aliased edge pixels.
    out[p] = Math.min(1, Math.max(0.35, (dist(p, br, bg, bb) - 12) / 50));
  }
  return out;
}
