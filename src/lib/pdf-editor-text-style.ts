export type EditorFontFamily = 'sans' | 'serif' | 'mono';

export interface TextStyleGuess { family: EditorFontFamily; bold: boolean; italic: boolean }

/** Closest standard font for an embedded PDF font. */
export function guessTextStyle(
  generic: string | undefined,
  font?: { name?: string; bold?: boolean; black?: boolean; italic?: boolean; isMonospace?: boolean } | null,
): TextStyleGuess {
  const name = (font?.name || '').replace(/^[A-Z]{6}\+/, '');
  let family: EditorFontFamily = generic === 'serif' ? 'serif' : generic === 'monospace' ? 'mono' : 'sans';
  if (font?.isMonospace || /courier|consol|mono|menlo/i.test(name)) family = 'mono';
  else if (/sans|arial|helvet|calibri|verdana|tahoma|roboto|segoe|lato|inter\b/i.test(name)) family = 'sans';
  else if (/times|georgia|garamond|cambria|serif|minion|palatino|bookman|roman/i.test(name)) family = 'serif';
  return {
    family,
    bold: Boolean(font?.bold || font?.black || /bold|black|heavy|demi|semibold/i.test(name)),
    italic: Boolean(font?.italic || /italic|oblique/i.test(name)),
  };
}

/** Splits one baseline row where a wide gap separates table cells or columns. */
export function splitRowAtGaps<T extends { x: number; width: number; height: number }>(sorted: T[]): T[][] {
  const out: T[][] = [];
  let end = -Infinity;
  for (const item of sorted) {
    const cur = out[out.length - 1];
    if (cur && item.x - end <= Math.max(cur[0].height, item.height) * 1.5) {
      cur.push(item);
      end = Math.max(end, item.x + item.width);
    } else {
      out.push([item]);
      end = item.x + item.width;
    }
  }
  return out;
}

const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** Background is the most common colour in the box; ink is the colour furthest from it. */
export function sampleTextColors(data: Uint8ClampedArray): { background: string; ink: string } | null {
  const buckets = new Map<number, { n: number; sum: number[] }>();
  for (let i = 0; i < data.length; i += 4) {
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { n: 0, sum: [0, 0, 0] }));
    b.n++;
    b.sum[0] += data[i]; b.sum[1] += data[i + 1]; b.sum[2] += data[i + 2];
  }
  const all = [...buckets.values()].map((b) => ({ n: b.n, c: b.sum.map((v) => v / b.n) }));
  if (!all.length) return null;
  const bg = all.reduce((a, b) => (b.n > a.n ? b : a));
  const dist = (c: number[]) => Math.hypot(c[0] - bg.c[0], c[1] - bg.c[1], c[2] - bg.c[2]);
  const total = data.length / 4;
  const solid = all.filter((b) => b.n >= Math.max(2, total * 0.004));
  const far = Math.max(0, ...solid.map((b) => dist(b.c)));
  if (far < 60) return null;
  // Anti-aliasing blends edges toward the background; keep the strongest shades.
  const ink = solid.filter((b) => dist(b.c) >= far * 0.85).reduce((a, b) => (b.n > a.n ? b : a));
  return { background: hex(bg.c), ink: hex(ink.c) };
}
