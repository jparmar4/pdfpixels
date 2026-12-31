/** Reads statement dates, fills in missing years and prepares Excel date cells. */

export type DateOrder = 'dmy' | 'mdy';

type Shape = 'iso' | 'num' | 'dMon' | 'monD';
interface Parts { shape: Shape; a: number; b: number; y?: number; sep: string; mon?: string; raw: string }

const MONTHS: [RegExp, number][] = [
  [/^(?:jan|ene|gen)/, 1], [/^(?:feb|fev|fév)/, 2], [/^(?:mar|mär|mrz|mrt|maer|maa)/, 3], [/^(?:apr|abr|avr)/, 4],
  [/^(?:may|mai|mag|mei)/, 5], [/^(?:jun|juin|giu)/, 6], [/^(?:jul|juil|lug)/, 7], [/^(?:aug|ago|ao[uû]|aou)/, 8],
  [/^(?:sep|set)/, 9], [/^(?:oct|okt|out|ott)/, 10], [/^nov/, 11], [/^(?:dec|déc|dez|dic)/, 12],
];
const MON = '(?:jan(?:uary|uar|uari|v(?:ier)?|eiro)?|ene(?:ro)?|gen(?:naio)?|feb(?:ruary|ruar|rero|braio|ruari)?|f[ée]v(?:r(?:ier)?|ereiro)?|m[aä]r(?:ch|z|s|zo|ço|co|ço)?|mrz|maerz|mrt|maart|apr(?:il|ile)?|abr(?:il)?|avr(?:il)?|may|mayo|mai|maio|mag(?:gio)?|mei|jun(?:e|i|io|ho)?|juin|giu(?:gno)?|jul(?:y|i|io|ho)?|juil(?:let)?|lug(?:lio)?|aug(?:ust|ustus|usti)?|ago(?:sto)?|ao[uû]t|sep(?:t(?:ember|iembre|embre)?)?|set(?:embro|tembre)?|oct(?:ober|ubre|obre)?|okt(?:ober)?|out(?:ubro)?|ott(?:obre)?|nov(?:ember|iembre|embro|embre)?|d[ée]c(?:ember|embre)?|dez(?:ember|embro)?|dic(?:iembre|embre)?)';
const ORD = '(?:st|nd|rd|th|er)?\\.?';
const Y4 = '(?:19[89]\\d|20\\d\\d)';

const monthOf = (s: string) => { const t = s.toLowerCase(); return MONTHS.find(([re]) => re.test(t))?.[1] ?? 0; };
const fullYear = (s: string) => (s.length === 2 ? 2000 + +s : +s);

const RE = {
  iso: new RegExp(`(${Y4})([-/.])(\\d{1,2})\\2(\\d{1,2})`),
  num: /(\d{1,2})([-/.])(\d{1,2})(?:\2(\d{4}|\d{2})|\.)?/,
  dMon: new RegExp(`(\\d{1,2})${ORD}([ ./-]{0,2}(?:de )?)${`(${MON})`}\\.?(?:(?:[ ,./-]{0,2}| de )'?(\\d{4}|\\d{2}))?`, 'i'),
  monD: new RegExp(`(${MON})\\.?([ ./-]?)(\\d{1,2})(?:st|nd|rd|th)?(?:(?:, ?|[ /-])(\\d{4}|\\d{2}))?`, 'i'),
};
const anchored = Object.fromEntries(Object.entries(RE).map(([k, r]) => [k, new RegExp(`^(?:${r.source})$`, r.flags)])) as Record<Shape, RegExp>;

function build(shape: Shape, m: RegExpMatchArray): Parts | null {
  const raw = m[0];
  let p: Parts;
  if (shape === 'iso') p = { shape, y: +m[1], a: +m[3], b: +m[4], sep: m[2], raw };
  else if (shape === 'num') p = { shape, a: +m[1], b: +m[3], sep: m[2], y: m[4] ? fullYear(m[4]) : undefined, raw };
  else if (shape === 'dMon') p = { shape, a: monthOf(m[3]), b: +m[1], sep: m[2], mon: m[3], y: m[4] ? fullYear(m[4]) : undefined, raw };
  else p = { shape, a: monthOf(m[1]), b: +m[3], sep: m[2], mon: m[1], y: m[4] ? fullYear(m[4]) : undefined, raw };
  if (p.y !== undefined && (p.y < 1980 || p.y > 2100)) return null;
  if (p.a < 1 || p.b < 1 || p.a > 31 || p.b > 31) return null;
  if (shape === 'num' ? p.a > 12 && p.b > 12 : p.a > 12) return null;
  return p;
}

function parse(text: string): Parts | null {
  const s = text.trim().replace(/\*$/, '');
  if (!s || s.length > 30) return null;
  for (const k of ['iso', 'num', 'dMon', 'monD'] as Shape[]) {
    const m = s.match(anchored[k]);
    if (m) return build(k, m);
  }
  return null;
}

const DAY = 86400000;
function toDay(y: number, m: number, d: number): number | null {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.getTime() / DAY : null;
}
const md = (p: Parts, o: DateOrder): [number, number] => (p.shape === 'num' && o === 'dmy' ? [p.b, p.a] : [p.a, p.b]);
const dayOf = (p: Parts, o: DateOrder, y = p.y) => (y === undefined ? null : toDay(y, ...md(p, o)));

/** Works out day/month order from the values alone. */
function orderFromValues(ps: Parts[]): DateOrder | null {
  const nums = ps.filter((p) => p.shape === 'num');
  if (!nums.length) return null;
  const dmy = nums.some((p) => p.a > 12), mdy = nums.some((p) => p.b > 12);
  if (dmy !== mdy) return dmy ? 'dmy' : 'mdy';
  if (dmy) return null;
  if (nums.every((p) => p.sep === '.')) return 'dmy';
  const va = new Set(nums.map((p) => p.a)).size, vb = new Set(nums.map((p) => p.b)).size;
  if (va === 1 && vb >= 3) return 'mdy';
  if (vb === 1 && va >= 3) return 'dmy';
  return null;
}

const US_HINT = /\b(?:member fdic|fdic|routing|checking|zelle|n\.a\.|wells fargo|jpmorgan|chase|bank of america|navy federal|schwab|pnc|capital one|u\.s\. bank|credit union|social security|usd)\b/gi;
const DMY_HINT = /[£€₹]|\b(?:sort code|ifsc|upi|neft|imps|bsb|iban|fscs|cheque|inr|gbp|eur|aud|nzd|sgd|chf|zar|aed|inward|narration|particulars|kontostand|saldo|solde|barclays|lloyds|natwest|monzo|commbank|westpac|hdfc|icici|kotak|india|australia|singapore)\b/gi;
const US_TOOLS = /^(?:chase|bank-of-america|wells-fargo|capital-one|amex|us-bank|pnc-bank|navy-federal|charles-schwab)/;
const DMY_TOOLS = /^(?:hdfc|sbi|icici|axis|kotak|pnb|canara|bank-of-baroda|barclays|lloyds|natwest|santander|revolut|monzo|commbank|westpac|sparkasse)/;

function orderHint(text: string, tool = '', locale = ''): DateOrder | null {
  if (US_TOOLS.test(tool)) return 'mdy';
  if (DMY_TOOLS.test(tool)) return 'dmy';
  const us = (text.match(US_HINT) ?? []).length, other = (text.match(DMY_HINT) ?? []).length;
  if (us >= 2 && us > other * 2) return 'mdy';
  if (other >= 2 && other > us * 2) return 'dmy';
  if (locale === 'jp') return 'mdy';
  if (locale && locale !== 'en') return 'dmy';
  return null;
}

interface Hit { p: Parts; start: number; end: number }
const SCAN = new RegExp(`(?<![\\w/.-])(?:${[RE.iso, RE.num, RE.dMon, RE.monD].map((r) => r.source.replace(/\\2/g, '[-/.]')).join('|')})(?![\\w/]|\\.\\d)`, 'gi');

function scan(line: string): Hit[] {
  const hits: Hit[] = [];
  for (const m of line.matchAll(SCAN)) {
    // "12.50" in running text is money.
    if (/^\d{1,2}\.\d{1,2}$/.test(m[0])) continue;
    const p = parse(m[0]);
    if (p) hits.push({ p, start: m.index!, end: m.index! + m[0].length });
  }
  return hits;
}

const JOIN = /^\s*,?\s*(?:-|–|—|to|through|thru|until|till|and|bis|au|al|a|à|até|t\/m|tot|~)\s*$/i;
const END_LABEL = /(?:statement date|date of statement|statement closing date|closing date|billing date|bill date|period end(?:ing|ed)?|for the period ending|statement period ending|ending balance (?:on|as of)|closing balance (?:on|as of)|balance (?:on|as of|at)|as of|as at|as on|issued|rechnungsdatum|auszugsdatum|kontostand am|fecha de corte|arr[eê]t[eé] au)\s*[:-]?\s*(?:on\s*)?$/i;
const START_LABEL = /(?:(?:opening|beginning|starting|previous) balance (?:on|as of)|alter kontostand(?: vom| am)?)\s*[:-]?\s*$/i;
const DUE_LABEL = /(?:payment )?due(?: date| by| on)?\s*[:-]?\s*$/i;

interface Period { start: number; end: number; slackBefore: number; slackAfter: number; rank: number }

function findPeriods(lines: string[], order: DateOrder): Period[] {
  const out: Period[] = [];
  const add = (s: number | null, e: number | null, rank: number, before = 10, after = 5) => {
    if (s !== null && e !== null && e >= s && e - s <= 400) out.push({ start: s, end: e, slackBefore: before, slackAfter: after, rank });
  };
  let open: number | null = null;
  let shortEnd: Parts | null = null;
  const shortRange = new RegExp(`\\b(${MON})\\.? (\\d{1,2}) ?[-–] ?(\\d{1,2}),? (${Y4})\\b`, 'i');
  const shortRange2 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? ?(?:-|–|to) ?(\\d{1,2})(?:st|nd|rd|th)? (${MON})\\.?,? (${Y4})\\b`, 'i');
  lines.forEach((line, li) => {
    let m = line.match(shortRange);
    if (m) add(toDay(+m[4], monthOf(m[1]), +m[2]), toDay(+m[4], monthOf(m[1]), +m[3]), 3);
    m = line.match(shortRange2);
    if (m) add(toDay(+m[4], monthOf(m[3]), +m[1]), toDay(+m[4], monthOf(m[3]), +m[2]), 3);
    const hits = scan(line);
    hits.forEach((h, i) => {
      const next = hits[i + 1];
      if (next && next.p.y !== undefined && JOIN.test(line.slice(h.end, next.start)) && !(/and/i.test(line.slice(h.end, next.start)) && !/between|from|period/i.test(line))) {
        const e = dayOf(next.p, order);
        if (e !== null) {
          let s = dayOf(h.p, order, h.p.y ?? next.p.y);
          if (h.p.y === undefined && s !== null && s > e) s = dayOf(h.p, order, next.p.y - 1);
          add(s, e, 3);
        }
      }
      if (h.p.y === undefined) {
        if (!shortEnd && /(?:ending|closing) balance (?:on|as of)\s*$/i.test(line.slice(0, h.start))) shortEnd = h.p;
        return;
      }
      const d = dayOf(h.p, order);
      if (d === null) return;
      let before = line.slice(Math.max(0, h.start - 45), h.start);
      // Labels often sit on the line above their value.
      if (i === 0 && li > 0 && !before.trim()) {
        const above = lines[li - 1];
        const at = above.search(/statement date|closing date|billing date|date of statement/i);
        if (at >= 0 && at < 40) { add(d - 100, d, 1, 0, 3); return; }
        before = above.slice(-45);
      }
      if (START_LABEL.test(before)) { open ??= d; return; }
      if (DUE_LABEL.test(before)) { add(d - 95, d - 10, 0, 0, 0); return; }
      if (END_LABEL.test(before)) {
        if (open !== null && d > open) add(open, d, 2);
        else add(d - 100, d, 1, 0, 3);
      }
    });
  });
  if (open !== null) add(open, open + 95, 0, 3, 0);
  // Wells Fargo prints the closing date alone at the top and "Ending balance on 11/30" below.
  const se = shortEnd as Parts | null;
  if (se) {
    const [m, dd] = md(se, order);
    for (const line of lines.slice(0, 15)) for (const h of scan(line)) {
      if (h.p.y === undefined || h.p.shape === 'num') continue;
      if (h.p.a === m && h.p.b === dd) { const e = dayOf(h.p, order); if (e !== null) add(e - 100, e, 1, 0, 3); }
    }
  }
  return out;
}

const EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Appends the year in the style the statement uses. */
function withYear(p: Parts, y: number): string {
  const raw = p.raw.replace(/[.,]$/, '');
  if (p.shape === 'num') return `${raw}${p.sep}${y}`;
  if (p.shape === 'dMon') return `${raw}${p.sep === '-' || p.sep === '/' ? p.sep : ' '}${y}`;
  return p.sep === '' ? `${EN[p.a - 1]} ${p.b}, ${y}` : `${raw}, ${y}`;
}

function assign(ps: Parts[], per: Period, order: DateOrder): (number | null)[] {
  const y0 = new Date(per.start * DAY).getUTCFullYear(), y1 = new Date(per.end * DAY).getUTCFullYear();
  return ps.map((p) => {
    let best: number | null = null, bestD = Infinity;
    for (let y = y0 - 1; y <= y1 + 1; y++) {
      const d = dayOf(p, order, y);
      if (d === null || d < per.start - per.slackBefore || d > per.end + per.slackAfter) continue;
      const dist = d < per.start ? per.start - d : d > per.end ? d - per.end : 0;
      if (dist < bestD) { bestD = dist; best = y; }
    }
    return best;
  });
}

export interface DateContext { order?: DateOrder }

/**
 * Adds the year to dates printed without one. Leaves every date untouched
 * unless the document states a period that covers nearly all of them.
 */
export function completeStatementDates<T extends { date: string }>(rows: T[], lines: string[], tool = '', locale = ''): { rows: T[]; context: DateContext } {
  const parsed = rows.map((r) => parse(r.date));
  const known = parsed.filter((p): p is Parts => !!p);
  const head = lines.slice(0, 400).map((l) => l.replace(/\s+/g, ' ').replace(/[–—]/g, '-'));
  const docText = head.join('\n');
  const docDates = head.flatMap((l) => scan(l).map((h) => h.p)).filter((p) => p.shape === 'num' && p.y !== undefined);
  const strict = (ps: Parts[]) => {
    const n = ps.filter((p) => p.shape === 'num');
    const a = n.some((p) => p.a > 12), b = n.some((p) => p.b > 12);
    return a === b ? null : a ? 'dmy' : 'mdy';
  };
  const order: DateOrder | null = strict(known) ?? strict(docDates) ?? orderFromValues(known) ?? orderHint(docText, tool, locale);
  const context: DateContext = order ? { order } : {};
  const missing = known.filter((p) => p.y === undefined);
  if (!missing.length) return { rows, context };
  const numeric = missing.some((p) => p.shape === 'num');
  if (numeric && !order) return { rows, context };
  const o = order ?? 'mdy';

  const periods = findPeriods(head, o);
  // Years printed on some rows of the same table.
  const dated = known.filter((p) => p.y !== undefined).map((p) => dayOf(p, o)).filter((d): d is number => d !== null);
  if (dated.length) {
    const lo = Math.min(...dated), hi = Math.max(...dated);
    if (hi - lo <= 300) periods.push({ start: lo, end: hi, slackBefore: 45, slackAfter: 45, rank: 1 });
  }
  const fits = periods
    .map((per) => ({ per, years: assign(missing, per, o) }))
    .map((f) => ({ ...f, hit: f.years.filter((y) => y !== null).length }))
    .filter((f) => f.hit >= Math.max(1, Math.ceil(missing.length * 0.9)))
    .sort((a, b) => b.per.rank - a.per.rank || b.hit - a.hit || (a.per.end - a.per.start) - (b.per.end - b.per.start));
  const best = fits[0];
  if (!best) return { rows, context };
  // Two equally good periods that disagree mean we can't tell.
  const clash = fits.some((f) => f.per.rank === best.per.rank && f.hit === best.hit && f.years.some((y, i) => y !== null && best.years[i] !== null && y !== best.years[i]));
  if (clash) return { rows, context };

  let k = 0;
  return {
    context,
    rows: rows.map((r, i) => {
      const p = parsed[i];
      if (!p || p.y !== undefined) return r;
      const y = best.years[k++];
      return y === null ? r : { ...r, date: withYear(p, y) };
    }),
  };
}

/** Excel serial numbers for a column of dates; null where a date can't be read safely. */
export function excelDateColumn(values: string[], hint?: DateOrder | null, locale = ''): { serials: (number | null)[]; format: string } {
  const ps = values.map((v) => parse(v || ''));
  const known = ps.filter((p): p is Parts => !!p && p.y !== undefined);
  const nums = known.filter((p) => p.shape === 'num');
  const a = nums.some((p) => p.a > 12), b = nums.some((p) => p.b > 12);
  const order: DateOrder | null = a && b ? null : a ? 'dmy' : b ? 'mdy' : hint || orderFromValues(known) || orderHint('', '', locale);
  const serials = ps.map((p) => {
    if (!p || p.y === undefined || (p.shape === 'num' && !order)) return null;
    const d = dayOf(p, order ?? 'mdy');
    return d === null ? null : d + 25569;
  });
  const first = known[0];
  let format = 'yyyy-mm-dd';
  if (first?.shape === 'num') {
    const sep = first.sep === '/' ? '/' : `\\${first.sep}`;
    format = (order === 'dmy' ? ['dd', 'mm', 'yyyy'] : ['mm', 'dd', 'yyyy']).join(sep);
  } else if (first?.shape === 'dMon') format = 'dd mmm yyyy';
  else if (first?.shape === 'monD') format = 'mmm d, yyyy';
  return { serials, format };
}

/** Turns ISO date text in one column of a simple workbook into real date cells. */
export async function withExcelDates(blob: Blob, column = 'A'): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const stylesFile = zip.file('xl/styles.xml'), sheetFile = zip.file('xl/worksheets/sheet1.xml');
  if (!stylesFile || !sheetFile) return blob;
  let styles = await stylesFile.async('string');
  let sheet = await sheetFile.async('string');
  const count = styles.match(/<cellXfs count="(\d+)">/);
  if (!count || !styles.includes('</cellXfs>')) return blob;
  const id = +count[1];
  let changed = false;
  sheet = sheet.replace(new RegExp(`<c r="(${column}\\d+)"[^>]*t="inlineStr"[^>]*><is><t[^>]*>(\\d{4})-(\\d{2})-(\\d{2})</t></is></c>`, 'g'), (whole, ref: string, y: string, m: string, d: string) => {
    const day = toDay(+y, +m, +d);
    if (day === null) return whole;
    changed = true;
    return `<c r="${ref}" s="${id}"><v>${day + 25569}</v></c>`;
  });
  if (!changed) return blob;
  // Built-in format 14 is the reader's short date.
  styles = styles.replace(count[0], `<cellXfs count="${id + 1}">`).replace('</cellXfs>', '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>');
  if (!sheet.includes('<cols>')) sheet = sheet.replace('<sheetData>', '<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="3" width="32" customWidth="1"/></cols><sheetData>');
  zip.file('xl/styles.xml', styles);
  zip.file('xl/worksheets/sheet1.xml', sheet);
  return new Blob([await zip.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' })], { type: blob.type });
}
