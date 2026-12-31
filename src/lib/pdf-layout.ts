import type { PdfTextItem } from '@/lib/pdf-text';

/**
 * Layout reconstruction for the general PDF converters (Excel, CSV, Word,
 * Markdown, HTML, summary). Bank statements keep their own parser.
 */

export interface LayoutCell {
  text: string;
  x: number;
  right: number;
}

export interface LayoutRow {
  page: number;
  y: number;
  height: number;
  x: number;
  right: number;
  text: string;
  /** Fragments split at every gap wider than a normal word space. */
  parts: LayoutCell[];
}

export type LayoutBlock =
  | { kind: 'heading'; page: number; level: number; text: string; height: number }
  | { kind: 'para'; page: number; text: string; height: number }
  | { kind: 'li'; page: number; ordered: boolean; marker: string; start: number; text: string; height: number }
  | { kind: 'table'; page: number; rows: string[][]; height: number };

const BULLETS = '•●▪◦‣·∙■□➢➤►▶✓✔○◆❖\uf0b7\uf0a7\uf0d8\uf076\uf0fc\uf06c\uf0a8';
const BULLET_RE = new RegExp(`^(?:([${BULLETS}])\\s*|([\\-*–—])\\s+)(\\S.*)$`);
const ORDERED_RE = /^(\d{1,3})([.)])\s+(\S.*)$/;
const MARKER_ONLY_RE = new RegExp(`^(?:[${BULLETS}\\-*–—]|\\(?\\d{1,3}[.)]|[a-zA-Z][.)])$`);

function median(values: number[], fallback = 0): number {
  if (!values.length) return fallback;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function joinText(left: string, right: string): string {
  if (!left) return right;
  if (!right) return left;
  if (/\p{L}-$/u.test(left) && /^\p{Ll}/u.test(right)) return left + right;
  return `${left} ${right}`;
}

function isNumeric(text: string): boolean {
  return /^[-+(]?\s*[$€£¥₹]?\s*[-+]?[\d.,\s]*\d[\d.,\s]*\s*(%|[$€£¥₹]|[A-Z]{3}|CR|DR|Cr|Dr)?\)?$/.test(text.trim());
}

export function buildLayoutRows(items: PdfTextItem[]): LayoutRow[] {
  const byPage = new Map<number, PdfTextItem[]>();
  for (const item of items) {
    if (!item.str.trim()) continue;
    const list = byPage.get(item.page);
    if (list) list.push(item);
    else byPage.set(item.page, [item]);
  }

  const rows: LayoutRow[] = [];
  for (const page of [...byPage.keys()].sort((a, b) => a - b)) {
    const sorted = byPage.get(page)!.sort((a, b) => b.y - a.y || a.x - b.x);
    const clusters: PdfTextItem[][] = [];
    for (const item of sorted) {
      const cluster = clusters[clusters.length - 1];
      const anchor = cluster?.[0];
      if (anchor && Math.abs(anchor.y - item.y) <= Math.max(2.5, Math.min(anchor.height, item.height) * 0.5)) cluster.push(item);
      else clusters.push([item]);
    }

    for (const cluster of clusters) {
      cluster.sort((a, b) => a.x - b.x);
      const height = Math.max(...cluster.map((item) => item.height));
      const parts: LayoutCell[] = [];
      for (const item of cluster) {
        const prev = parts[parts.length - 1];
        const gap = prev ? item.x - prev.right : 0;
        if (prev && gap <= Math.max(3, item.height * 0.6)) {
          const space = gap > Math.max(0.8, item.height * 0.1) || /\s$/.test(prev.text) || /^\s/.test(item.str);
          prev.text += (space ? ' ' : '') + item.str;
          prev.right = Math.max(prev.right, item.x + item.width);
        } else {
          parts.push({ text: item.str, x: item.x, right: item.x + item.width });
        }
      }
      for (const part of parts) part.text = clean(part.text);
      // A list marker followed by a tab stop is still one line of prose.
      if (parts.length >= 2 && MARKER_ONLY_RE.test(parts[0].text) && parts[1].x - parts[0].right < height * 3.5 && !isNumeric(parts[1].text)) {
        parts.splice(0, 2, { text: `${parts[0].text} ${parts[1].text}`, x: parts[0].x, right: parts[1].right });
      }
      rows.push({
        page,
        y: cluster[0].y,
        height,
        x: parts[0].x,
        right: parts[parts.length - 1].right,
        text: parts.map((part) => part.text).join(' '),
        parts,
      });
    }
  }
  return rows;
}

type Span = { x: number; right: number };

function mergeSpans(spans: Span[], tolerance: number): Span[] {
  const merged: Span[] = [];
  for (const span of [...spans].sort((a, b) => a.x - b.x)) {
    const last = merged[merged.length - 1];
    if (last && span.x <= last.right + tolerance) last.right = Math.max(last.right, span.right);
    else merged.push({ x: span.x, right: span.right });
  }
  return merged;
}

function columnIndex(cell: Span, columns: Span[]): number {
  let best = 0;
  let bestScore = Number.NEGATIVE_INFINITY;
  columns.forEach((column, index) => {
    // Positive overlap wins; otherwise the nearest column.
    const score = Math.min(cell.right, column.right) - Math.max(cell.x, column.x);
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

/** Align a block of rows on the whitespace gutters shared by all of them. */
export function alignTable(rows: LayoutRow[]): { grid: string[][]; columns: Span[] } {
  const height = median(rows.map((row) => row.height), 10);
  const multi = rows.filter((row) => row.parts.length >= 2);
  const source = multi.length ? multi : rows;
  let columns = mergeSpans(source.flatMap((row) => row.parts), 1);

  // One wide cell (a title or total label) can bridge a gutter. Rebuild the
  // columns from the most common row shape when that recovers them.
  const counts = new Map<number, number>();
  for (const row of source) counts.set(row.parts.length, (counts.get(row.parts.length) || 0) + 1);
  const [mode, modeCount] = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] || [1, 0];
  if (columns.length < mode && modeCount >= 2) {
    const typical = mergeSpans(source.filter((row) => row.parts.length === mode).flatMap((row) => row.parts), 1);
    if (typical.length > columns.length) columns = typical;
  }

  // A left-aligned header above right-aligned numbers may not overlap them.
  // Fold a column used only by the first row into its unused neighbour.
  for (let pass = 0; pass < 12 && source.length >= 3 && columns.length > 1; pass++) {
    const used = (row: LayoutRow) => new Set(row.parts.map((part) => columnIndex(part, columns)));
    const head = used(source[0]);
    const body = new Set<number>();
    for (const row of source.slice(1)) for (const index of used(row)) body.add(index);
    const before = columns.length;
    for (let i = 0; i < columns.length; i++) {
      if (!head.has(i) || body.has(i)) continue;
      const candidates = [i + 1, i - 1].filter((j) => j >= 0 && j < columns.length && body.has(j) && !head.has(j));
      if (!candidates.length) continue;
      const j = candidates[0];
      const gap = j > i ? columns[j].x - columns[i].right : columns[i].x - columns[j].right;
      if (gap > height * 8) continue;
      const lo = Math.min(i, j);
      columns.splice(lo, 2, { x: columns[lo].x, right: columns[lo + 1].right });
      break;
    }
    if (columns.length === before) break;
  }
  return finishGrid(rows, columns, height);
}

function finishGrid(rows: LayoutRow[], columns: Span[], height: number) {
  const grid: string[][] = [];
  const gaps = rows.slice(1).map((row, i) => rows[i].y - row.y);
  const widestGap = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.8)] || 0;
  rows.forEach((row, index) => {
    const cells = columns.map(() => '');
    for (const part of row.parts) {
      const c = columnIndex(part, columns);
      cells[c] = cells[c] ? `${cells[c]} ${part.text}` : part.text;
    }
    // Wrapped text inside a cell: a sparser line tucked closely under the previous one.
    const prev = grid[grid.length - 1];
    const filled = cells.filter(Boolean).length;
    if (prev && index > 1 && filled < columns.length && filled < prev.filter(Boolean).length) {
      const gap = rows[index - 1].y - row.y;
      const tight = gap <= height * 1.5 && (widestGap > gap * 1.25 || !cells[0]);
      const continuation = cells.every((cell, c) => !cell || (prev[c] && !isNumeric(cell) && !isNumeric(prev[c])));
      if (tight && continuation && (!cells[0] || (filled === 1 && prev[0].length >= 12))) {
        cells.forEach((cell, c) => { prev[c] = joinText(prev[c], cell); });
        return;
      }
    }
    grid.push(cells);
  });
  return { grid, columns };
}

function looksTabular(row: LayoutRow): boolean {
  return row.parts.length >= 2;
}

/** Two columns of running prose should be read one after the other. */
function isProseColumns(grid: string[][]): boolean {
  if (grid.length < 6 || grid[0].length < 2 || grid[0].length > 3) return false;
  const cells = grid.flat().filter(Boolean);
  if (cells.some(isNumeric)) return false;
  const words = median(cells.map((cell) => cell.split(' ').length));
  const lowerStarts = cells.filter((cell) => /^\p{Ll}/u.test(cell)).length;
  return words >= 5 && lowerStarts / cells.length > 0.4;
}

type Segment = { kind: 'row'; row: LayoutRow } | { kind: 'table'; rows: LayoutRow[]; grid: string[][] };

function segmentRows(rows: LayoutRow[], forSheet: boolean): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  while (i < rows.length) {
    const row = rows[i];
    if (!looksTabular(row)) {
      segments.push({ kind: 'row', row });
      i++;
      continue;
    }
    let end = i + 1;
    while (end < rows.length && rows[end].page === row.page) {
      const next = rows[end];
      const gap = rows[end - 1].y - next.y;
      if (gap > Math.max(next.height, row.height) * (forSheet ? 6 : 4)) break;
      if (looksTabular(next)) { end++; continue; }
      const after = rows[end + 1];
      if (after && after.page === row.page && looksTabular(after) && gap <= next.height * 1.6 && next.parts[0].right - next.x < 220) {
        end++;
        continue;
      }
      break;
    }
    const block = rows.slice(i, end);
    const { grid, columns } = alignTable(block);
    const multiRows = block.filter(looksTabular).length;
    const wideGaps = block.some((r) => r.parts.some((p, k) => k > 0 && p.x - r.parts[k - 1].right > r.height * 1.1));
    const hasNumbers = grid.some((r) => r.some((cell) => cell && isNumeric(cell)));
    const accept = columns.length >= 2 && multiRows >= 2 && (forSheet || (wideGaps && (columns.length >= 3 || hasNumbers || multiRows >= 3)));

    if (accept && !forSheet && isProseColumns(grid)) {
      for (let c = 0; c < columns.length; c++) {
        for (const r of block) {
          const parts = r.parts.filter((part) => columnIndex(part, columns) === c);
          if (!parts.length) continue;
          segments.push({ kind: 'row', row: { ...r, parts, x: parts[0].x, right: parts[parts.length - 1].right, text: parts.map((p) => p.text).join(' ') } });
        }
      }
    } else if (accept) {
      segments.push({ kind: 'table', rows: block, grid });
    } else {
      for (const r of block) segments.push({ kind: 'row', row: r });
    }
    i = end;
  }
  return segments;
}

/** Drop running headers, footers and bare page numbers repeated across pages. */
function stripRunningLines(rows: LayoutRow[]): LayoutRow[] {
  const pages = new Map<number, LayoutRow[]>();
  for (const row of rows) {
    const list = pages.get(row.page);
    if (list) list.push(row);
    else pages.set(row.page, [row]);
  }
  if (pages.size < 2) return rows;
  const pageNumber = /^[-–\s]*(?:(?:page|seite|página|pagina|p\.)\s*)?\d{1,4}(?:\s*(?:\/|of|von|de|sur|di)\s*\d{1,4})?[-–\s]*$/i;
  const key = (row: LayoutRow, edge: string) => `${edge}|${Math.round(row.y / 4)}|${pageNumber.test(row.text) ? '#' : row.text}`;
  const edges = (list: LayoutRow[]) => [[list[0], 'top'], [list[list.length - 1], 'bottom']] as const;
  const counts = new Map<string, number>();
  for (const list of pages.values()) {
    if (list.length < 3) continue;
    for (const [row, edge] of edges(list)) counts.set(key(row, edge), (counts.get(key(row, edge)) || 0) + 1);
  }
  const drop = new Set<LayoutRow>();
  for (const list of pages.values()) {
    if (list.length < 3) continue;
    for (const [row, edge] of edges(list)) {
      const count = counts.get(key(row, edge)) || 0;
      if (count >= 2 && count >= pages.size * 0.6 && row.parts.length < 3 && row.text.length < 120) drop.add(row);
    }
  }
  return rows.filter((row) => !drop.has(row));
}

function bodyHeightOf(rows: LayoutRow[]): number {
  const weight = new Map<number, number>();
  for (const row of rows) {
    const h = Math.round(row.height * 2) / 2;
    weight.set(h, (weight.get(h) || 0) + row.text.length);
  }
  return [...weight.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 11;
}

function headingFor(row: LayoutRow, body: number): number | null {
  if (row.text.length > 90 || isNumeric(row.text)) return null;
  if (row.height >= body * 1.7) return 1;
  if (row.height >= body * 1.38) return 2;
  if (row.height >= body * 1.16 && row.text.length <= 70) return 3;
  if (/^[A-Z][A-Z0-9\s/&-]{2,40}$/.test(row.text) && row.text.split(' ').length <= 5 && /[A-Z]{3}/.test(row.text)) return 2;
  return null;
}

export function buildLayoutBlocks(items: PdfTextItem[]): LayoutBlock[] {
  const all = buildLayoutRows(items);
  const rows = stripRunningLines(all);
  const body = bodyHeightOf(rows);
  const segments = segmentRows(rows, false);

  // Typical line pitch and right margin per page.
  const pitch = new Map<number, number>();
  const margin = new Map<number, number>();
  const gapsByPage = new Map<number, number[]>();
  rows.forEach((row, i) => {
    margin.set(row.page, Math.max(margin.get(row.page) || 0, row.right));
    const prev = rows[i - 1];
    if (prev && prev.page === row.page && Math.abs(prev.height - row.height) < 0.6) {
      const gap = (prev.y - row.y) / row.height;
      if (gap > 0.9 && gap < 2.6) {
        const list = gapsByPage.get(row.page);
        if (list) list.push(gap);
        else gapsByPage.set(row.page, [gap]);
      }
    }
  });
  const everyGap = [...gapsByPage.values()].flat().sort((a, b) => a - b);
  const docPitch = everyGap[Math.floor(everyGap.length * 0.3)] || 1.25;
  for (const [page, gaps] of gapsByPage) pitch.set(page, [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.3)]);

  const blocks: LayoutBlock[] = [];
  let prev: LayoutRow | null = null;
  let open: LayoutBlock | null = null;

  const continues = (row: LayoutRow): boolean => {
    if (!prev || !open || prev.page !== row.page) return false;
    const gap = prev.y - row.y;
    const limit = Math.min(2.2, Math.max(1.3, (pitch.get(row.page) || docPitch) * 1.2)) * row.height;
    if (gap <= 0 || gap > limit || Math.abs(prev.height - row.height) > 1) return false;
    const right = margin.get(row.page) || prev.right;
    const width = Math.max(1, right - Math.min(prev.x, row.x));
    const nextWord = row.text.split(' ')[0].length * row.height * 0.5;
    const prevIsFull = prev.right >= right - Math.max(width * 0.2, nextWord + row.height * 2);
    return prevIsFull && prev.text.length >= 30;
  };

  for (const segment of segments) {
    if (segment.kind === 'table') {
      blocks.push({ kind: 'table', page: segment.rows[0].page, rows: segment.grid, height: segment.rows[0].height });
      prev = null;
      open = null;
      continue;
    }
    const row = segment.row;
    const level = headingFor(row, body);
    const bullet = level ? null : BULLET_RE.exec(row.text);
    const ordered = level || bullet ? null : ORDERED_RE.exec(row.text);
    let block: LayoutBlock | null = null;

    if (level) {
      if (open?.kind === 'heading' && open.level === level && prev && prev.page === row.page && prev.y - row.y > 0 && prev.y - row.y < row.height * 1.5 && Math.abs(prev.height - row.height) < 0.6) {
        open.text = joinText(open.text, row.text);
      } else block = { kind: 'heading', page: row.page, level, text: row.text, height: row.height };
    } else if (bullet) {
      block = { kind: 'li', page: row.page, ordered: false, marker: '•', start: 1, text: bullet[3], height: row.height };
    } else if (ordered) {
      block = { kind: 'li', page: row.page, ordered: true, marker: ordered[1] + ordered[2], start: Number(ordered[1]), text: ordered[3], height: row.height };
    } else if (open && (open.kind === 'para' || open.kind === 'li') && continues(row) && row.x >= prev!.x - row.height * 2.5 && row.x <= prev!.x + row.height * 4) {
      open.text = joinText(open.text, row.text);
    } else {
      block = { kind: 'para', page: row.page, text: row.text, height: row.height };
    }
    if (block) {
      blocks.push(block);
      open = block;
    }
    prev = row;
  }
  return blocks;
}

/** Rows for spreadsheets. Each table keeps its own columns; prose stays in column A. */
export function buildSheetRows(items: PdfTextItem[]): string[][] {
  const segments = segmentRows(buildLayoutRows(items), true);
  const out: string[][] = [];
  const seenHeaders = new Set<string>();
  let lastTablePage = 0;
  let lastHeader = '';
  for (const segment of segments) {
    if (segment.kind === 'table') {
      const header = segment.grid[0].join('\u0001');
      const page = segment.rows[0].page;
      // Skip a column header that is repeated at the top of following pages.
      const repeated = page !== lastTablePage && header === lastHeader && seenHeaders.has(header) && !segment.grid[0].some((c) => c && isNumeric(c));
      out.push(...(repeated ? segment.grid.slice(1) : segment.grid));
      if (!repeated) lastHeader = header;
      seenHeaders.add(header);
      lastTablePage = page;
    } else {
      const { row } = segment;
      const wide = row.parts.some((p, k) => k > 0 && p.x - row.parts[k - 1].right > row.height * 1.5);
      out.push(wide ? row.parts.map((p) => p.text) : [row.text]);
    }
  }
  return out;
}
