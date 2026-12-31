import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as lib from 'pdf-lib';
import sharp from 'sharp';
import { isGhostscriptAvailable, runGhostscriptWithFallback } from '@/lib/ghostscript';
import type { PlaceablePage, Rect } from '@/lib/pdf-place-page';

/** Low-resolution ink map of one visible page, row 0 at the top. */
export interface InkMap { width: number; height: number; ink: Uint8Array }

/** Text run in visible bottom-left coordinates; `angle` is the counter-clockwise baseline direction. */
export interface LabelTextRun { x: number; y: number; angle: number; weight: number }

export interface FittedLabel {
  region: Rect;
  /** Counter-clockwise turn applied to the content. */
  turn: 0 | 90 | 180 | 270;
}

const DETECT_DPI = 50;

/** Renders every page once at low resolution. Returns null when detection is unavailable. */
export async function renderInkMaps(bytes: Uint8Array, pageCount: number): Promise<InkMap[] | null> {
  if (!isGhostscriptAvailable()) return null;
  const dir = await mkdtemp(path.join(os.tmpdir(), 'pdfpixels-label-'));
  try {
    const input = path.join(dir, 'in.pdf');
    await writeFile(input, bytes);
    await runGhostscriptWithFallback([
      '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dQUIET', '-sDEVICE=pnggray', `-r${DETECT_DPI}`,
      '-dUseCropBox', '-dAutoRotatePages=/None', `-sOutputFile=${path.join(dir, 'p-%04d.png')}`, input,
    ], { timeoutMs: 20_000 });
    const files = (await readdir(dir)).filter((f) => f.endsWith('.png')).sort();
    if (files.length !== pageCount) return null;
    const maps: InkMap[] = [];
    for (const f of files) {
      const { data, info } = await sharp(await readFile(path.join(dir, f))).greyscale().raw().toBuffer({ resolveWithObject: true });
      const ink = new Uint8Array(info.width * info.height);
      for (let i = 0; i < ink.length; i++) ink[i] = data[i * info.channels] < 215 ? 1 : 0;
      maps.push({ width: info.width, height: info.height, ink });
    }
    return maps;
  } catch {
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

interface Band { start: number; end: number; mass: number }

function bands(profile: number[], gap: number): Band[] {
  const out: Band[] = [];
  let cur: Band | null = null;
  profile.forEach((v, i) => {
    if (!v) return;
    if (cur && i - cur.end <= gap) { cur.end = i; cur.mass += v; }
    else { cur = { start: i, end: i, mass: v }; out.push(cur); }
  });
  return out;
}

/**
 * Drops detached slivers at either end: cut lines, and the first lines of a
 * packing slip that the fixed preset boundary happens to include.
 */
function trimBands(list: Band[], pxPerPt: number, innerLimit: number | null): Band[] {
  if (list.length < 2) return list;
  const main = list.reduce((a, b) => (b.mass > a.mass ? b : a));
  const total = list.reduce((s, b) => s + b.mass, 0);
  const size = (b: Band) => (b.end - b.start + 1) / pxPerPt;
  let lo = 0;
  let hi = list.length - 1;
  while (lo < hi && list[lo] !== main && size(list[lo]) <= 5) lo++;
  while (hi > lo && list[hi] !== main) {
    const b = list[hi];
    const cutOff = innerLimit !== null && (innerLimit - b.end) / pxPerPt <= 4
      && size(main) >= 200 && (b.start - list[hi - 1].end) / pxPerPt >= 12 && size(b) <= 40 && b.mass < total * 0.1;
    if (size(b) > 5 && !cutOff) break;
    hi--;
  }
  return list.slice(lo, hi + 1);
}

/** Finds the label inside `region` and the turn that makes it fill a portrait 4x6 sheet. */
export function fitLabel(
  map: InkMap,
  page: { width: number; height: number },
  region: Rect,
  innerEdge: 'bottom' | 'right',
  text: LabelTextRun[],
): FittedLabel | null {
  const sx = map.width / page.width;
  const sy = map.height / page.height;
  const x0 = Math.max(0, Math.floor(region.x * sx));
  const x1 = Math.min(map.width - 1, Math.ceil((region.x + region.width) * sx) - 1);
  const y0 = Math.max(0, Math.floor((page.height - region.y - region.height) * sy));
  const y1 = Math.min(map.height - 1, Math.ceil((page.height - region.y) * sy) - 1);
  if (x1 - x0 < 20 || y1 - y0 < 20) return null;

  const project = (ax: number, bx: number, ay: number, by: number, rows: boolean) => {
    const p = new Array<number>(rows ? by - ay + 1 : bx - ax + 1).fill(0);
    for (let y = ay; y <= by; y++) {
      for (let x = ax; x <= bx; x++) if (map.ink[y * map.width + x]) p[rows ? y - ay : x - ax]++;
    }
    return p;
  };
  const span = (ax: number, bx: number, ay: number, by: number, rows: boolean, inner: boolean) => {
    const scale = rows ? sy : sx;
    const profile = project(ax, bx, ay, by, rows);
    const list = trimBands(bands(profile, Math.round(6 * scale)), scale, inner ? profile.length - 1 : null);
    if (!list.length) return null;
    const off = rows ? ay : ax;
    return [off + list[0].start, off + list[list.length - 1].end] as const;
  };

  const vertical = innerEdge === 'bottom';
  const a = span(x0, x1, y0, y1, vertical, true);
  if (!a) return null;
  const b = vertical ? span(x0, x1, a[0], a[1], false, false) : span(a[0], a[1], y0, y1, true, false);
  if (!b) return null;
  const [ry0, ry1] = vertical ? a : b;
  const [rx0, rx1] = vertical ? b : a;

  const pad = 4;
  const left = Math.max(region.x, rx0 / sx - pad);
  const right = Math.min(region.x + region.width, (rx1 + 1) / sx + pad);
  const top = Math.min(region.y + region.height, page.height - ry0 / sy + pad);
  const bottom = Math.max(region.y, page.height - (ry1 + 1) / sy - pad);
  const fitted = { x: left, y: bottom, width: right - left, height: top - bottom };
  // Too little content to be a label: keep the preset crop.
  if (Math.min(fitted.width, fitted.height) < 120 || Math.max(fitted.width, fitted.height) < 200) return null;

  const votes = [0, 0, 0, 0];
  for (const t of text) {
    if (t.x < left || t.x > right || t.y < bottom || t.y > top) continue;
    votes[(((Math.round(t.angle / 90) % 4) + 4) % 4)] += t.weight;
  }
  const totalVotes = votes.reduce((s, v) => s + v, 0);
  const dir = votes.indexOf(Math.max(...votes));
  const known = totalVotes >= 10 && votes[dir] > totalVotes * 0.6;
  const aspect = fitted.width / fitted.height;

  let turn: FittedLabel['turn'] = 0;
  if (known && (dir === 1 || dir === 3)) {
    // Sideways text on a wide block is a rotated label.
    if (aspect > 0.9) turn = dir === 1 ? 270 : 90;
  } else if (aspect >= 1.25) {
    turn = 270;
  } else if (known && dir === 2) {
    turn = 180;
  }
  return { region: fitted, turn };
}

/** Draws the fitted label onto a portrait page, turning the content inside the page box. */
export function placeFittedLabel(source: PlaceablePage, onto: lib.PDFPage, target: { width: number; height: number }, fit: FittedLabel) {
  const { width: w, height: h } = target;
  const m = 4;
  const matrix = {
    0: [1, 0, 0, 1, 0, 0],
    90: [0, 1, -1, 0, w, 0],
    180: [-1, 0, 0, -1, w, h],
    270: [0, -1, 1, 0, 0, h],
  }[fit.turn] as [number, number, number, number, number, number];
  const swap = fit.turn === 90 || fit.turn === 270;
  onto.pushOperators(lib.pushGraphicsState(), lib.concatTransformationMatrix(...matrix));
  source.place(onto, { x: m, y: m, width: (swap ? h : w) - 2 * m, height: (swap ? w : h) - 2 * m }, fit.region);
  onto.pushOperators(lib.popGraphicsState());
}
