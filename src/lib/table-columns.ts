/**
 * Distributes `available` width across table columns. Each column first gets
 * room for its longest word, then the remainder goes to columns that want more,
 * so short values such as IDs and amounts are not split mid-word.
 */
export function fitTableColumns(natural: number[], minimum: number[], available: number): number[] {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const total = sum(natural);
  if (total <= available) return natural.map((w) => w + (available - total) / natural.length);
  const floor = minimum.map((w, i) => Math.min(w, natural[i]));
  const floorTotal = sum(floor);
  if (floorTotal >= available) return floor.map((w) => (w / floorTotal) * available);
  const spare = available - floorTotal;
  const wanted = total - floorTotal;
  return floor.map((w, i) => w + ((natural[i] - w) / wanted) * spare);
}

/** European Excel exports use ";" and some tools use tabs. */
export function detectCsvDelimiter(text: string): string {
  const head = (text.split(/\r?\n/, 1)[0] ?? '').replace(/"[^"]*"/g, '');
  let best = ',';
  let bestCount = head.split(',').length - 1;
  for (const candidate of [';', '\t', '|']) {
    const count = head.split(candidate).length - 1;
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}
