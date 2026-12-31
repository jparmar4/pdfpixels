/**
 * Traces a raster image into smooth SVG outlines.
 * Colors are chosen from the image itself, stacked so neighbouring shapes
 * never show hairline gaps, and outlined with simplified curves.
 */

export type TraceMode = 'mono' | '4col' | '8col' | '16col';
type RGB = [number, number, number];
type Pt = [number, number];

const COLORS: Record<TraceMode, number> = { mono: 1, '4col': 4, '8col': 8, '16col': 16 };
const hex = (c: RGB) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const dist = (a: ArrayLike<number>, r: number, g: number, b: number) => {
  const dr = a[0] - r, dg = a[1] - g, db = a[2] - b;
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
};

/** Weighted k-means over a 5-bit color histogram. */
export function pickPalette(d: ArrayLike<number>, k: number): RGB[] {
  const bins = new Float64Array(32768 * 4);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const o = (((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)) * 4;
    bins[o] += d[i]; bins[o + 1] += d[i + 1]; bins[o + 2] += d[i + 2]; bins[o + 3]++;
  }
  const pts: Array<[number, number, number, number]> = [];
  let total = 0;
  for (let o = 0; o < bins.length; o += 4) {
    const n = bins[o + 3];
    if (n) { pts.push([bins[o] / n, bins[o + 1] / n, bins[o + 2] / n, n]); total += n; }
  }
  if (!pts.length) return [];
  pts.sort((a, b) => b[3] - a[3]);
  const centers: RGB[] = [[pts[0][0], pts[0][1], pts[0][2]]];
  const near = pts.map((p) => dist(centers[0], p[0], p[1], p[2]));
  while (centers.length < k) {
    let best = -1, score = 0;
    for (let i = 0; i < pts.length; i++) {
      // Ignore near-duplicates and stray anti-aliasing pixels.
      if (near[i] < 9 * 18 * 18 || pts[i][3] < total * 0.0002) continue;
      const s = near[i] * Math.sqrt(pts[i][3]);
      if (s > score) { score = s; best = i; }
    }
    if (best < 0) break;
    const c: RGB = [pts[best][0], pts[best][1], pts[best][2]];
    centers.push(c);
    for (let i = 0; i < pts.length; i++) near[i] = Math.min(near[i], dist(c, pts[i][0], pts[i][1], pts[i][2]));
  }
  for (let it = 0; it < 8; it++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (const p of pts) {
      const s = sum[nearest(centers, p[0], p[1], p[2])];
      s[0] += p[0] * p[3]; s[1] += p[1] * p[3]; s[2] += p[2] * p[3]; s[3] += p[3];
    }
    sum.forEach((s, i) => { if (s[3]) centers[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    if (it === 7) {
      // Drop in-between tones that only exist along anti-aliased edges.
      const kept = centers.filter((c, i) => {
        if (sum[i][3] > total * 0.04 || k > 8) return true;
        return !centers.some((a, x) => sum[x][3] > sum[i][3] && centers.some((b, y) => y > x && sum[y][3] > sum[i][3] && between(c, a, b)));
      });
      return kept.length ? kept : centers;
    }
  }
  return centers;
}

function between(c: RGB, a: RGB, b: RGB) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const t = ((c[0] - a[0]) * ab[0] + (c[1] - a[1]) * ab[1] + (c[2] - a[2]) * ab[2]) / len;
  if (t <= 0.05 || t >= 0.95) return false;
  return dist(c, a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t) < 9 * 30 * 30;
}

function nearest(cs: RGB[], r: number, g: number, b: number) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < cs.length; i++) {
    const v = dist(cs[i], r, g, b);
    if (v < bd) { bd = v; best = i; }
  }
  return best;
}

/** Replaces isolated pixels with the majority of their neighbours. */
function despeckle(l: Int16Array, w: number, h: number) {
  const src = l.slice();
  const counts = new Int32Array(40);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, c = src[i];
      if (src[i - 1] === c && src[i + 1] === c) continue;
      if (src[i - w] === c && src[i + w] === c) continue;
      counts.fill(0);
      let top = c, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const v = src[i + dy * w + dx];
        if (++counts[v + 1] > n) { n = counts[v + 1]; top = v; }
      }
      if (counts[c + 1] <= 2 && n >= 5) l[i] = top;
    }
  }
}

/** Follows pixel edges around every filled area. Returns closed loops. */
export function traceLoops(mask: Uint8Array, w: number, h: number): Pt[][] {
  const W = w + 1;
  // Outgoing edge directions per vertex: 1 right, 2 down, 4 left, 8 up (clockwise).
  const edges = new Uint8Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      const v = y * W + x;
      if (y === 0 || !mask[i - w]) edges[v] |= 1;
      if (x === w - 1 || !mask[i + 1]) edges[v + 1] |= 2;
      if (y === h - 1 || !mask[i + w]) edges[v + W + 1] |= 4;
      if (x === 0 || !mask[i - 1]) edges[v + W] |= 8;
    }
  }
  const step: Record<number, number> = { 1: 1, 2: W, 4: -1, 8: -W };
  const loops: Pt[][] = [];
  for (let s = 0; s < edges.length; s++) {
    while (edges[s]) {
      const loop: Pt[] = [];
      let v = s;
      let dir = edges[s] & -edges[s];
      let prev = 0;
      do {
        if (dir !== prev) loop.push([v % W, (v / W) | 0]);
        edges[v] &= ~dir;
        v += step[dir];
        prev = dir;
        const e = edges[v];
        if (!e) break;
        const right = dir === 8 ? 1 : dir << 1;
        const left = dir === 1 ? 8 : dir >> 1;
        dir = e & right ? right : e & dir ? dir : left;
      } while (v !== s);
      if (loop.length >= 4) loops.push(loop);
    }
  }
  return loops;
}

function area(p: Pt[]) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return a / 2;
}

function rdp(p: Pt[], a: number, b: number, eps: number, keep: Uint8Array) {
  const stack: Array<[number, number]> = [[a, b]];
  while (stack.length) {
    const [i, j] = stack.pop()!;
    const [x1, y1] = p[i], [x2, y2] = p[j];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    let far = -1, fd = eps;
    for (let k = i + 1; k < j; k++) {
      const dd = Math.abs((p[k][0] - x1) * dy - (p[k][1] - y1) * dx) / len;
      if (dd > fd) { fd = dd; far = k; }
    }
    if (far > 0) { keep[far] = 1; stack.push([i, far], [far, j]); }
  }
}

function simplify(loop: Pt[], eps: number): Pt[] {
  // Midpoints of each step turn staircases into straight diagonals.
  const n = loop.length;
  const mid: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [x1, y1] = loop[i], [x2, y2] = loop[(i + 1) % n];
    const len = Math.abs(x2 - x1) + Math.abs(y2 - y1);
    if (len > 3) {
      const ux = Math.sign(x2 - x1) * 0.5, uy = Math.sign(y2 - y1) * 0.5;
      mid.push([x1 + ux, y1 + uy], [x2 - ux, y2 - uy]);
    } else mid.push([(x1 + x2) / 2, (y1 + y2) / 2]);
  }
  let far = 0, fd = -1;
  mid.forEach((q, i) => { const dd = (q[0] - mid[0][0]) ** 2 + (q[1] - mid[0][1]) ** 2; if (dd > fd) { fd = dd; far = i; } });
  const ring = [...mid, mid[0]];
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[far] = 1;
  rdp(ring, 0, far, eps, keep);
  rdp(ring, far, ring.length - 1, eps, keep);
  return mid.filter((_, i) => keep[i]);
}

const f = (n: number) => String(Math.round(n * 10) / 10);

/** Smooths gentle turns with quadratic curves and keeps sharp corners. */
function toPath(p: Pt[], w: number, h: number): string {
  const n = p.length;
  const onEdge = (q: Pt) => q[0] <= 0.5 || q[1] <= 0.5 || q[0] >= w - 0.5 || q[1] >= h - 0.5;
  const pts = p.map((q): Pt => [q[0] <= 0.5 ? 0 : q[0] >= w - 0.5 ? w : q[0], q[1] <= 0.5 ? 0 : q[1] >= h - 0.5 ? h : q[1]]);
  const sharp = pts.map((q, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const ux = q[0] - a[0], uy = q[1] - a[1], vx = b[0] - q[0], vy = b[1] - q[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    const cos = (ux * vx + uy * vy) / (lu * lv);
    return onEdge(p[i]) || (cos < 0.5 && Math.min(lu, lv) > 4) || cos < -0.2;
  });
  const mid = (i: number): Pt => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const start = sharp[0] ? pts[0] : mid(n - 1);
  let d = `M${f(start[0])} ${f(start[1])}`;
  for (let i = 0; i < n; i++) {
    const q = pts[i], j = (i + 1) % n;
    const end = sharp[j] ? pts[j] : mid(i);
    if (sharp[i]) d += `L${f(end[0])} ${f(end[1])}`;
    else d += `Q${f(q[0])} ${f(q[1])} ${f(end[0])} ${f(end[1])}`;
  }
  return d + 'Z';
}

function otsu(hist: Float64Array, total: number) {
  let sum = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  let wB = 0, sB = 0, best = 0, t = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist[v];
    if (!wB) continue;
    if (wB === total) break;
    sB += v * hist[v];
    const m = sB / wB - (sum - sB) / (total - wB);
    const between = wB * (total - wB) * m * m;
    if (between > best) { best = between; t = v; }
  }
  return t;
}

export function traceToSvg(img: { width: number; height: number; data: ArrayLike<number> }, mode: TraceMode): string {
  const { width: w, height: h, data: d } = img;
  const N = w * h;
  const labels = new Int16Array(N).fill(-1);
  let palette: RGB[];

  if (mode === 'mono') {
    const lum = new Uint8Array(N);
    const hist = new Float64Array(256);
    let opaque = 0;
    for (let i = 0; i < N; i++) {
      lum[i] = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
      if (d[i * 4 + 3] >= 128) { hist[lum[i]]++; opaque++; }
    }
    let t = otsu(hist, opaque);
    // A single-tone shape on transparency is traced by its silhouette.
    let lo = 0, hi = 255, acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc < opaque * 0.03) lo = v; if (acc < opaque * 0.97) hi = v; }
    if (opaque < N * 0.97 && hi - lo < 60) t = 255;
    for (let i = 0; i < N; i++) if (d[i * 4 + 3] >= 128 && lum[i] <= t) labels[i] = 0;
    palette = [[15, 23, 42]];
  } else {
    palette = pickPalette(d, COLORS[mode]);
    const cache = new Int16Array(32768).fill(-1);
    const count = new Int32Array(palette.length);
    for (let i = 0; i < N; i++) {
      if (d[i * 4 + 3] < 128) continue;
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      if (cache[key] < 0) cache[key] = nearest(palette, r, g, b);
      labels[i] = cache[key];
      count[cache[key]]++;
    }
    // Most common color at the bottom.
    const order = palette.map((_, i) => i).sort((a, b) => count[b] - count[a]);
    const rank = new Int16Array(palette.length);
    order.forEach((c, i) => { rank[c] = i; });
    palette = order.map((c) => palette[c]);
    for (let i = 0; i < N; i++) if (labels[i] >= 0) labels[i] = rank[labels[i]];
  }
  despeckle(labels, w, h);

  const mask = new Uint8Array(N);
  let changes = 0;
  for (let i = 1; i < N; i++) if (labels[i] !== labels[i - 1]) changes++;
  // Busy photos shed more specks than clean logos.
  const minArea = changes > N * 0.08 ? 14 : 6;
  let body = '';
  palette.forEach((color, layer) => {
    let any = false;
    for (let i = 0; i < N; i++) { mask[i] = labels[i] === layer ? 1 : 0; if (mask[i]) any = true; }
    if (!any) return;
    // Reach a few pixels under the layers painted above, hiding seams.
    for (let pass = 0; pass < 3 && layer < palette.length - 1; pass++) {
      const prev = mask.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!prev[i] && labels[i] > layer && ((x > 0 && prev[i - 1]) || (x < w - 1 && prev[i + 1]) || (y > 0 && prev[i - w]) || (y < h - 1 && prev[i + w]))) mask[i] = 1;
      }
    }
    let path = '';
    for (const loop of traceLoops(mask, w, h)) {
      if (Math.abs(area(loop)) < minArea) continue;
      const pts = simplify(loop, 0.75);
      if (pts.length >= 3) path += toPath(pts, w, h);
    }
    if (path) body += `<path fill="${hex(color)}" fill-rule="evenodd" d="${path}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`;
}
