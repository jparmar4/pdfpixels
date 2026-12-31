import type { BankStatementParseResult, StatementSummary, TransactionRow } from '@/lib/bank-statement';
import type { PdfTextItem } from '@/lib/pdf-text';

/**
 * Reads a statement from positioned text. Columns come from where the dates
 * and amounts sit on the page, so empty cells, wrapped descriptions and
 * dates printed once per day survive. Returns null when the layout is not
 * clear enough; the caller then falls back to the line-based parser.
 */

type Role = 'date' | 'desc' | 'debit' | 'credit' | 'balance' | 'amount' | 'ref' | 'type' | 'skip';
type Dir = 'debit' | 'credit';
type Kind = 'opening' | 'closing' | 'carry';

interface Cell { text: string; x0: number; x1: number; h: number }
interface Line { cells: Cell[]; y: number; h: number; page: number; text: string }
interface Money { value: number; sign: -1 | 0 | 1 }
interface Col { role: Role; x0: number; x1: number; label: string }
interface Header { cols: Col[]; start: number; end: number }
interface Row {
  date: string;
  desc: string[];
  extra: string[];
  amount: number;
  dir?: Dir;
  sign: -1 | 0 | 1;
  balance?: number;
  section?: Dir;
}
interface Found { kind: Kind; value: number; label: string; date: string; at: number; inTable: boolean }

const MONTH = '(?:jan(?:uary|uar|v(?:ier)?)?|feb(?:ruary|ruar)?|f[ée]v(?:r(?:ier)?)?|fev(?:ereiro)?|m[aä]r(?:ch|z|s|ço|co)?|maerz|apr(?:il)?|abr(?:il)?|avr(?:il)?|may|mai|ma[iy]o|jun(?:e|i|io|ho)?|juin|jul(?:y|i|io|ho)?|juil(?:let)?|aug(?:ust)?|ago(?:sto)?|ao[uû]t|sep(?:t(?:ember|iembre)?)?|set(?:embro)?|oct(?:ober|ubre|obre)?|okt(?:ober)?|out(?:ubro)?|nov(?:ember|iembre|embro|embre)?|dec(?:ember)?|d[ée]c(?:embre)?|dez(?:ember|embro)?|dic(?:iembre)?|ene(?:ro)?|gen(?:naio)?|mag(?:gio)?|giu(?:gno)?|lug(?:lio)?|ott(?:obre)?|mrt|mei)';
const ORD = '(?:st|nd|rd|th)?';
const DATE_SRC = [
  String.raw`\d{4}[-/.]\d{1,2}[-/.]\d{1,2}`,
  String.raw`\d{1,2}[-/.]\d{1,2}[-/.](?:\d{4}|\d{2})`,
  String.raw`\d{1,2}${ORD}[ ./-]{0,2}${MONTH}\.?(?:[ ,./-]{1,2}(?:\d{4}|\d{2})(?![\d.,:/]\d|\d|\s?${MONTH}\b))?`,
  String.raw`${MONTH}\.?[ ./-]?\d{1,2}${ORD}(?:,? ?\d{4})?`,
  String.raw`\d{1,2}[/-]\d{1,2}`,
  String.raw`\d{2}\.\d{2}\.`,
].join('|');
const DATE_LEAD = new RegExp(String.raw`^(${DATE_SRC})\*?(?=$|[\s,|])`, 'i');
const DATE_ANY = new RegExp(String.raw`(?<![\w/.])(?:${DATE_SRC})(?![\w/])`, 'i');

const CUR = String.raw`(?:[A-Z]{1,2}\$|[$£€₹¥]|USD|EUR|GBP|INR|CAD|AUD|NZD|SGD|CHF|HKD|AED|ZAR|MYR|RM|PHP|Rs\.?)`;
const NUM_DOT = String.raw`(?:\d{1,3}(?:['’]\d{3})+|\d{1,3}(?:,\d{2,3})*|\d+)?\.\d{2}`;
const NUM_COMMA = String.raw`(?:\d{1,3}(?:[. '’]\d{3})+|\d+),\d{2}`;
const moneySrc = (num: string, tail: string) =>
  String.raw`[=]?\s*([-+])?\s*(\()?\s*(${CUR})?\s*([-+])?\s*(\()?\s*(${num})\s*(\))?\s*(${CUR})?\s*(${tail})?\s*([-+])?\s*(\))?`;
const TAIL_DOT = String.raw`\(?\s*(?:CR|DR|Cr|Dr|cr|dr|OD|D|C)\.?\s*\)?`;
const TAIL_COMMA = String.raw`\(?\s*(?:CR|DR|Cr|Dr|[SHDC])\.?\s*\)?`;
const MONEY = {
  '.': new RegExp(`^${moneySrc(NUM_DOT, TAIL_DOT)}$`),
  ',': new RegExp(`^${moneySrc(NUM_COMMA, TAIL_COMMA)}$`),
};
const MONEY_TAIL = {
  '.': new RegExp(String.raw`(?:^|\s)((?:[-+]\s?)?\(?${CUR}?\s?[-+]?${NUM_DOT}\)?(?:\s?(?:CR|DR|Cr|Dr)\.?)?-?)$`),
  ',': new RegExp(String.raw`(?:^|\s)((?:[-+]\s?)?\(?${CUR}?\s?[-+]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}\)?(?:\s?(?:€|EUR|[SHDC]))?-?)$`),
};
const MONEY_ANY = {
  '.': new RegExp(String.raw`(?:[-+]\s?)?\(?${CUR}?\s?[-+]?(?<![\d.,])(?:\d{1,3}(?:['’]\d{3})+|\d{1,3}(?:,\d{2,3})*|\d+)\.\d{2}(?![\d.]\d|\d|%)\)?(?:\s?(?:CR|DR|Cr|Dr)\b\.?)?(?:-(?!\d))?`, 'g'),
  ',': new RegExp(String.raw`(?:[-+]\s?)?\(?${CUR}?\s?[-+]?(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}(?!\d|%)\)?(?:\s?(?:€|EUR|[SH]\b))?(?:-(?!\d))?`, 'g'),
};

function clean(s: string): string {
  return s
    .replace(/[\u00a0\u2007\u2009\u202f]/g, ' ')
    .replace(/[\u2212\u2013\u2014\u2012]/g, '-')
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    // HDFC card statements draw the rupee sign with a font that maps it to "C".
    .replace(/^([-+]?) ?C ?(\d[\d,]*\.\d{2})$/, '$1₹$2');
}

function validDate(raw: string): boolean {
  const s = raw.trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return +m[1] > 1980 && +m[1] < 2100 && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?\.?$/);
  if (m) {
    const a = +m[1], b = +m[2];
    if (m[3]?.length === 4 && (+m[3] < 1980 || +m[3] > 2100)) return false;
    return a >= 1 && b >= 1 && a <= 31 && b <= 31 && (a <= 12 || b <= 12);
  }
  const day = s.match(/(?:^|\D)(\d{1,2})(?:\D|$)/);
  return !!day && +day[1] >= 1 && +day[1] <= 31;
}

/** Splits a leading date off a cell. */
function leadDate(text: string): { date: string; rest: string } | null {
  const m = text.match(DATE_LEAD);
  if (!m || !validDate(m[1])) return null;
  // "May 5" style words inside prose are rare at a cell start, but "out 5" is not a date.
  if (/^(?:out|set|mar|mag|gen|ott|mai|mei|dic|ago)\b/i.test(m[1]) && /\s\S/.test(text.slice(m[0].length)) && !/\d{4}/.test(m[1]) && !/^mar/i.test(m[1])) return null;
  return { date: m[1].replace(/\.$/, (d) => (/^\d{2}\.\d{2}\.$/.test(m[1]) ? '' : d)), rest: text.slice(m[0].length).replace(/^[\s,]+/, '').replace(/^\|?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?\s*/i, '') };
}

type Dec = '.' | ',';

function parseMoney(text: string, dec: Dec): Money | null {
  const s = text.trim();
  if (!s || s.length > 28 || !/\d/.test(s)) return null;
  const m = s.match(MONEY[dec]);
  if (!m) return null;
  const [, s1, p1, , s2, p2, num, p3, , tail, s3, p4] = m;
  const digits = dec === ',' ? num.replace(/[. '’]/g, '').replace(',', '.') : num.replace(/[,'’]/g, '');
  const value = Number(digits);
  if (!Number.isFinite(value) || value > 1e11) return null;
  const paren = !!(p1 || p2) && !!(p3 || p4);
  if ((p1 || p2 || p3 || p4) && !paren) return null;
  const t = (tail || '').replace(/[^a-z]/gi, '').toUpperCase();
  const signs = `${s1 || ''}${s2 || ''}${s3 || ''}`;
  let sign: -1 | 0 | 1 = 0;
  if (paren || signs.includes('-') || /^(?:DR|D|OD|S)$/.test(t)) sign = -1;
  else if (signs.includes('+') || /^(?:CR|C|H)$/.test(t)) sign = 1;
  return { value, sign };
}
const signed = (m: Money) => (m.sign < 0 ? -m.value : m.value);
const round = (v: number) => Math.round(v * 100) / 100;
const near = (a: number, b: number) => Math.abs(a - b) < 0.015;

function detectDecimal(items: PdfTextItem[]): Dec {
  let dot = 0, comma = 0;
  for (const it of items) {
    if (/\d\.\d{2}(?![\d.])/.test(it.str.replace(/\d{1,2}\.\d{1,2}\.\d{2,4}/g, ''))) dot++;
    if (/\d,\d{2}(?![\d,])/.test(it.str)) comma++;
  }
  return comma > dot ? ',' : '.';
}

function splitAt(c: Cell, index: number): [Cell, Cell] {
  const per = (c.x1 - c.x0) / Math.max(1, c.text.length);
  const left = c.text.slice(0, index).trimEnd();
  const right = c.text.slice(index).trimStart();
  return [
    { ...c, text: left, x1: c.x0 + per * left.length },
    { ...c, text: right, x0: c.x1 - per * right.length },
  ];
}

/** Separates dates and amounts that a PDF generator glued to neighbouring text. */
function explode(c: Cell, dec: Dec): Cell[] {
  if (parseMoney(c.text, dec)) return [c];
  const out: Cell[] = [];
  let cur = c;
  for (let i = 0; i < 2; i++) {
    const d = leadDate(cur.text);
    if (!d || !d.rest) break;
    // Only split off unambiguous dates.
    if (/^(?:out|set|mag|gen|ott|dic|ago|mai|mei)\b/i.test(d.date) && !/\d{4}/.test(d.date)) break;
    if (!/\d{4}|^\d{1,2}[/-]\d{1,2}$/.test(d.date) && !new RegExp(MONTH, 'i').test(d.date)) break;
    const [a, b] = splitAt(cur, cur.text.length - d.rest.length);
    out.push(a);
    cur = b;
  }
  const glued = cur.text.match(/^(\S*\d[.,]\d{2}) (\d{1,2}[./-]\d{1,2}[./-]\d{2,4})$/);
  if (glued && parseMoney(glued[1], dec) && leadDate(glued[2])) return [...out, ...splitAt(cur, glued[1].length)];
  const tail: Cell[] = [];
  for (let i = 0; i < 4 && !parseMoney(cur.text, dec); i++) {
    const m = cur.text.match(MONEY_TAIL[dec]);
    if (!m || m.index === 0 || !parseMoney(m[1], dec)) break;
    const [a, b] = splitAt(cur, cur.text.length - m[1].length);
    if (!a.text) break;
    tail.unshift(b);
    cur = a;
  }
  return [...out, cur, ...tail];
}

function buildLines(items: PdfTextItem[], dec: Dec): Line[] {
  const pages = new Map<number, PdfTextItem[]>();
  for (const it of items) {
    if (!it.str.trim()) continue;
    const list = pages.get(it.page);
    if (list) list.push(it); else pages.set(it.page, [it]);
  }
  const lines: Line[] = [];
  for (const page of [...pages.keys()].sort((a, b) => a - b)) {
    const sorted = pages.get(page)!.sort((a, b) => b.y - a.y || a.x - b.x);
    let group: PdfTextItem[] = [];
    const flush = () => {
      if (!group.length) return;
      group.sort((a, b) => a.x - b.x);
      const merged: Cell[] = [];
      const raw: Cell[] = group.map((it) => ({ text: clean(it.str), x0: it.x, x1: it.x + it.width, h: it.height })).filter((c) => c.text);
      for (let ci = 0; ci < raw.length; ci++) {
        let cell = raw[ci];
        // Rejoin dates emitted word by word ("02" "Nov" "2026").
        if (cell.text.length <= 10 && ci + 1 < raw.length) {
          let joined = cell.text, take = 0;
          for (let k = 1; k <= 2 && ci + k < raw.length; k++) {
            const nx = raw[ci + k];
            if (nx.x0 - raw[ci + k - 1].x1 > cell.h * 0.9) break;
            joined += ' ' + nx.text;
            if (/[a-z]/i.test(joined) && leadDate(joined)?.rest === '') take = k;
          }
          if (take) {
            cell = { ...cell, text: raw.slice(ci, ci + take + 1).map((c) => c.text).join(' '), x1: raw[ci + take].x1 };
            ci += take;
          }
        }
        const prev = merged[merged.length - 1];
        const gap = prev ? cell.x0 - prev.x1 : Infinity;
        if (prev && gap < Math.max(2.5, cell.h * 0.55)) {
          const joined = prev.text + (gap > cell.h * 0.12 ? ' ' : '') + cell.text;
          const atomic = (t: string) => !!parseMoney(t, dec) || leadDate(t)?.rest === '';
          const glue = parseMoney(joined, dec) || leadDate(joined)?.rest === '' || (!atomic(prev.text) && !atomic(cell.text));
          if (glue || gap < 0.5) {
            prev.text = joined;
            prev.x1 = Math.max(prev.x1, cell.x1);
            continue;
          }
        }
        merged.push(cell);
      }
      const cells = merged.flatMap((c) => explode(c, dec)).filter((c) => c.text);
      if (cells.length) lines.push({ cells, y: group[0].y, h: Math.max(...cells.map((c) => c.h)), page, text: cells.map((c) => c.text).join(' ') });
      group = [];
    };
    for (const it of sorted) {
      if (group.length && group[0].y - it.y > Math.max(2.5, Math.min(it.height, group[0].height) * 0.45)) flush();
      group.push(it);
    }
    flush();
  }
  return lines;
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function headerRole(label: string): Role | null {
  const raw = label.trim();
  if (raw === '#' || raw === 'No.' || raw === 'No') return 'skip';
  const t = fold(raw).replace(/(?:&|\band)\s*time\b/, '')
    .replace(/\((?:[^)]{0,12})\)/g, (m) => (/dr|cr|debit|credit|\+|-/.test(m) ? m : ' '))
    .replace(/\b(?:inr|usd|gbp|eur|cad|aud|nzd|sgd|chf|rs|in)\b(?=\s*$)/, (m) => (m === 'in' ? m : ' '))
    .replace(/[^a-z0-9+\-/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 48 || /\d{2}/.test(t)) return null;
  if (/^(?:s|sr|sl|sl no|serial|seq)\s*(?:no|num|number)?$|^(?:no|nr|item|init br|init|init\.? branch|branch|branch code|br|sol|sol id|alpha|cod|rewards?|reward points|points|pi|mode)$/.test(t)) return 'skip';
  if (/^(?:(?:trans(?:action)?|txn|tran|trn|trnsc|post(?:ed|ing)?|value|val|book(?:ing)?|eff(?:ective)?|entry|process(?:ed|ing)?|trade|settle(?:ment)?|activity|clearing|tran\/post|trans\/post)\s*)?(?:date|dt|datum|data|fecha)s?(?:\s*(?:posted|of transaction|processed|transaction|value|valeur|operation|mov|movimento|lancamento|utc|gmt|completed|started|utc\)?|of|\/\s*(?:time|value date)))*$/.test(t)
    || /^(?:posted|posting|buchung|buchungstag|buchungsdatum|valuta|wert|wertstellung|wertstellungstag|bu-tag|bu tag|trans|post|boekdatum|rentedatum|f valor|f operacion)$/.test(t)) return 'date';
  if (/total|opening|beginning|previous|starting|summary|minimum|limit|available|average|interest rate|due\b/.test(t)) return null;
  const debit = /withdraw|debit|money out|paid out|payments? out|outgoings?|spent|subtractions?|subtracted|deduct|charges?\b|\bdr\b|payouts?|outflow|money paid|ausgang|belastung|\bsoll\b|lastschrift|ausgaben|\bdebet\b|\bdebe\b|cargos?|saidas?|\bdare\b|uscite|addebit|\baf\b|checks? (?:and|&)|payments?$/.test(t);
  const credit = /deposit|credit|money in|paid in|payments? in|incoming|received|additions?|added|receipts?|\bcr\b|inflow|eingang|gutschrift|\bhaben\b|einnahmen|\bhaber\b|abonos?|entradas?|\bavere\b|entrate|accredit|\bbij\b/.test(t);
  const desc = /desc|particular|narrat|detail|payee|merchant|remark|memo|transaction|activity|erlauterung|vorgang|verwendungszweck|buchungstext|buchungsinformation|text|libelle|operation|historico|lancamento|descri|concept|omschrijving|causale|descrizione|movimento|movimiento|reference|explanation|what/.test(t);
  if (/balance|\bbal\b|saldo|solde|kontostand/.test(t)) return 'balance';
  if (/^(?:dr\s*\/?\s*cr|cr\s*\/?\s*dr|d\s*\/\s*c|c\s*\/\s*d|debit\s*\/\s*credit|credit\s*\/\s*debit|type|txn type|tran type|transaction type|trans type|payment type|category|code|cod|af bij|s\/h|cd)$/.test(t)) return 'type';
  if (debit && credit) return desc && /desc|detail|particular/.test(t) ? 'desc' : 'amount';
  if (/^(?:chq|cheq|check|chk|ref|instrument|instr|voucher|doc|dcto|utr|trace)/.test(t) && !desc) return 'ref';
  if (/^(?:chq|cheq|check|chk|ref|instrument)[\s./a-z]{0,20}(?:no|num|number|id|#)?$/.test(t) && !/desc|detail|particular|narrat/.test(t)) return 'ref';
  if (debit && !/desc|detail|particular|narrat/.test(t)) return 'debit';
  if (credit && !/desc|detail|particular|narrat/.test(t)) return 'credit';
  if (/^(?:(?:trans(?:action)?|txn|net|gross|billed|billing|posted|\$)\s*)?(?:amount|amt|amounts|value|sum|betrag|umsatz|montant|valor|importe|importo|bedrag|mutatie)s?(?:\s|$|\(|\/)/.test(t)) return 'amount';
  if (desc) return 'desc';
  return null;
}

const isMoneyRole = (r: Role) => r === 'debit' || r === 'credit' || r === 'balance' || r === 'amount';
const overlap = (a: { x0: number; x1: number }, b: { x0: number; x1: number }) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);

function hasMoney(line: Line, dec: Dec) { return line.cells.some((c) => parseMoney(c.text, dec)); }
function hasDate(line: Line) { return line.cells.some((c) => { const d = leadDate(c.text); return !!d && (d.rest === '' || /\d{4}|^\d/.test(d.date)); }); }

/** Splits header labels that were merged into one cell. */
function splitHeaderCell(c: Cell): Cell[] {
  if (c.text.length < 14 || !/\s/.test(c.text)) return [c];
  const whole = headerRole(c.text);
  const words = c.text.split(' ');
  if (whole && whole !== 'desc' && words.length <= 3) return [c];
  if (whole === 'desc' && !/\b(?:date|debit|credit|withdrawals?|deposits?|balance|amount|paid|money)\b/i.test(c.text)) return [c];
  const vocab = /^(?:(?:tran(?:s(?:action)?)?|txn|value|post(?:ing)?)\s+date|date|narration|particulars|description|details|chq\.?\/ref\.?\s?no\.?|chq\.?\s?no\.?|cheque no\.?|ref no\.?|withdrawals?(?: amt\.?)?|deposits?(?: amt\.?)?|debits?|credits?|(?:closing )?balance|amount|money (?:in|out)|paid (?:in|out)|(?:debit|credit|balance) chf)$/i;
  const parts: Cell[] = [];
  let i = 0, pos = 0;
  const per = (c.x1 - c.x0) / c.text.length;
  while (i < words.length) {
    let took = 0;
    for (let n = Math.min(3, words.length - i); n >= 1; n--) {
      if (vocab.test(words.slice(i, i + n).join(' '))) { took = n; break; }
    }
    if (!took) return [c];
    const text = words.slice(i, i + took).join(' ');
    parts.push({ text, x0: c.x0 + pos * per, x1: c.x0 + (pos + text.length) * per, h: c.h });
    pos += text.length + 1;
    i += took;
  }
  return parts.length >= 2 && new Set(parts.map((p) => headerRole(p.text))).size >= 2 ? parts : [c];
}

function headerFrom(lines: Line[], start: number, count: number): Header | null {
  const band = lines.slice(start, start + count);
  const groups: { x0: number; x1: number; parts: string[] }[] = [];
  for (const line of band) {
    for (const cell of line.cells.flatMap(splitHeaderCell)) {
      const g = groups.find((g) => overlap(g, cell) > Math.min(g.x1 - g.x0, cell.x1 - cell.x0) * 0.3);
      if (g) { g.parts.push(cell.text); g.x0 = Math.min(g.x0, cell.x0); g.x1 = Math.max(g.x1, cell.x1); }
      else groups.push({ x0: cell.x0, x1: cell.x1, parts: [cell.text] });
    }
  }
  groups.sort((a, b) => a.x0 - b.x0);
  const cols: Col[] = [];
  let unknown = 0;
  for (const g of groups) {
    const label = g.parts.join(' ');
    const role = headerRole(label);
    if (role) cols.push({ role, x0: g.x0, x1: g.x1, label });
    else unknown++;
  }
  const n = (r: Role) => cols.filter((c) => c.role === r).length;
  if (n('date') > 2 || n('balance') > 1 || n('debit') > 1 || n('credit') > 1 || n('amount') > 2) return null;
  if (!(n('debit') || n('credit') || n('amount'))) return null;
  if (!n('date') && !(n('desc') && cols.length >= 3)) return null;
  // A bare currency heading after debit and credit columns is the balance.
  if (n('debit') && n('credit') && !n('balance')) {
    const g = groups[groups.length - 1];
    if (g && /^(?:[A-Z]{3}|[$£€₹])$/.test(g.parts.join(' '))) { cols.push({ role: 'balance', x0: g.x0, x1: g.x1, label: g.parts[0] }); unknown--; }
  }
  if (cols.length < 2 || unknown > Math.max(1, cols.length - 1)) return null;
  if (cols.some((c) => isMoneyRole(c.role) && /\b(?:due|and other|other credits)\b/i.test(c.label))) return null;
  if (cols.length === 2 && cols.some((c) => c.role !== 'date' && /^payments?$/i.test(c.label.trim()))) return null;
  if (n('amount') && (n('debit') || n('credit')) && !n('balance')) return null;
  // A lone debit or credit column beside nothing else is a signed amount.
  if ((n('debit') + n('credit')) === 1 && !n('amount')) cols.find((c) => c.role === 'debit' || c.role === 'credit')!.role = 'amount';
  return { cols, start, end: start + count - 1 };
}

function headerish(line: Line, dec: Dec): boolean {
  return line.text.length < 160 && !hasMoney(line, dec) && !hasDate(line) && !/\d{3}/.test(line.text);
}

function findHeader(lines: Line[], i: number, dec: Dec): Header | null {
  if (!headerish(lines[i], dec)) return null;
  // A heading on its own line above the table is not part of the header.
  const lone = lines[i].cells.length === 1 && lines[i + 1] && lines[i + 1].cells.length >= 3 && !lines[i + 1].cells.some((c) => overlap(c, lines[i].cells[0]) > 0 && /^(?:date|amount|\()/i.test(c.text));
  if (lone && headerFrom(lines, i + 1, 1)) return null;
  let best: Header | null = null;
  let bestScore = 0;
  for (let count = 1; count <= 3 && i + count <= lines.length; count++) {
    const last = lines[i + count - 1];
    if (count > 1 && (last.page !== lines[i].page || !headerish(last, dec) || lines[i + count - 2].y - last.y > last.h * 2)) break;
    if (count > 1 && (sectionOf(last.text, true) || sectionOf(lines[i].text, true)) && last.cells.length === 1) break;
    const h = headerFrom(lines, i, count);
    if (!h) continue;
    const score = h.cols.length + (h.cols.some((c) => c.role === 'date') ? 1 : 0);
    if (score > bestScore) { best = h; bestScore = score; }
  }
  if (!best) return null;
  // Absorb the lower half of wrapped headings.
  const nxt = lines[best.end + 1];
  if (nxt && best.end - best.start < 2 && nxt.page === lines[i].page && headerish(nxt, dec) && lines[best.end].y - nxt.y < nxt.h * 1.6
    && nxt.cells.every((c) => lines.slice(i, best!.end + 1).some((l) => l.cells.some((h) => overlap(h, c) > 0)) && c.text.split(' ').length <= 3)) {
    best = headerFrom(lines, i, best.end - i + 2) ?? { ...best, end: best.end + 1 };
  }
  // The first line of a multi-line header must itself belong to it.
  if (best.end > best.start && !headerFrom(lines, i, 1)) {
    const rest = headerFrom(lines, i + 1, best.end - i);
    if (rest && rest.cols.length >= best.cols.length) return null;
  }
  return best;
}

const OPEN_RE = /\b(?:(?:opening|beginning|starting|start|previous|prior|initial|brought forward|old|last statement)\s*(?:ledger |statement |account |book )?bal(?:ance)?|bal(?:ance)?\s*(?:brought|b\/?f|carried over|forward from|at start|at beginning)|brought\s*f(?:or)?w(?:ar)?d|b\/f|bfwd|balance from (?:previous|last) statement|(?:previous|last) statement(?:'s)? (?:balance|dues?)|last (?:month|statement)'?s? balance|alter kontostand|anfangssaldo|anfangsbestand|saldo (?:anterior|inicial|iniziale|precedente)|ancien solde|solde (?:initial|precedent)|beginsaldo|vorig saldo)\b/;
const CLOSE_RE = /\b(?:(?:closing|ending|end|new|final|carried forward)\s*(?:ledger |statement |account |book )?bal(?:ance)?|bal(?:ance)?\s*(?:carried|c\/?f|at end|at close)|carried\s*f(?:or)?w(?:ar)?d|c\/f|cfwd|neuer kontostand|endsaldo|schlussbestand|saldo (?:final|finale)|nouveau solde|solde final|eindsaldo|nieuw saldo|closing totals?|total amount due|total dues?)\b/;
const NEUTRAL_RE = /^(?:your\s+)?(?:account\s+|statement\s+|ledger\s+)?(?:balance|kontostand|saldo|solde)\s*(?:(?:as\s+)?(?:on|at|of)|am|au|em|al|per|,|:)/;

function balanceKind(text: string): Kind | 'neutral' | null {
  const t = fold(text).replace(/^[\s*\-=(]*(?:\d{4}\s+)?/, '').replace(/^(?:your|statement|account)\s+/, '');
  if (t.length > 90) return null;
  const o = t.match(OPEN_RE), c = t.match(CLOSE_RE);
  if (o && c) return null;
  if (o && o.index! < 24) return 'opening';
  if (c && c.index! < 24) return 'closing';
  if (NEUTRAL_RE.test(t)) return 'neutral';
  return null;
}

const CARD_CREDIT_SEC = /^(?:payments?|payments?,?\s*(?:and|&|\/|,)?\s*(?:other\s+)?(?:credits?|adjustments?)(?:\s*(?:and|&|,)\s*(?:other\s+)?(?:credits?|adjustments?))*|credits?(?:\s*(?:and|&)\s*adjustments?)?|other credits|payments? and credits?|payments?, credits?(?:,)? and adjustments|refunds?(?: and credits)?)$/;
const CREDIT_SEC = /^(?:(?:other|electronic|miscellaneous|misc\.?|customer|card|ach)\s+)?(?:deposits?|credits?|additions?|money in|funds received|incoming(?: payments| transfers)?|receipts)(?:\s*(?:,|and|&|\/)\s*(?:other\s+|electronic\s+)?(?:deposits?|credits?|additions?|interest|transfers?|adjustments?))*$/;
const CARD_DEBIT_SEC = /^(?:(?:standard\s+|new\s+)?(?:purchases?|charges)|transactions|purchases?,?\s*(?:and|&)\s*(?:other\s+)?(?:adjustments?|debits?|charges)|purchases and adjustments|purchases, balance transfers (?:&|and) cash advances|cash advances?|interest charged|fees(?: charged)?|new charges|transactions, fees (?:&|and) charges)$/;
const DEBIT_SEC = /^(?:(?:other|electronic|miscellaneous|misc\.?|card|atm|debit card|banking|daily|ach|service)\s*(?:\/|and|&)?\s*)*(?:(?:atm|debit|card|banking|electronic|other|online)\s*(?:\/|and|&)?\s*)*(?:withdrawals?|debits?|subtractions?|deductions?|purchases?|payments?|checks?(?: paid| cleared)?|fees?(?: charged)?|charges|money out|outgoing(?: payments| transfers)?)(?:\s*(?:,|and|&|\/)\s*(?:other\s+|electronic\s+|debit card\s+)*(?:withdrawals?|debits?|subtractions?|deductions?|purchases?|payments?|charges|checks?|fees?|transfers?|adjustments?))*$/;

function sectionOf(text: string, card: boolean): Dir | null {
  const t = fold(text).replace(/\s*[-:(]*\s*(?:continued|cont'?d|cont\.?)\)?\s*$/, '').replace(/[:\s]+$/, '').replace(/^[*#\s]+/, '').trim();
  if (!t || t.length > 60 || /\d/.test(t)) return null;
  if (card) {
    if (CARD_CREDIT_SEC.test(t)) return 'credit';
    if (CARD_DEBIT_SEC.test(t)) return 'debit';
  }
  if (CREDIT_SEC.test(t)) return 'credit';
  if (DEBIT_SEC.test(t) && !/^payments?$/.test(t)) return 'debit';
  return null;
}

const STOP_RE = /^(?:[*#+\-=(\s]*)(?:min(?:imum|\.)? (?:payment|amount)(?: due)?\b|minimum dues?\b|(?:grand |page |sub ?|section |account |transaction |daily |period )?totals?\b|sub-?total|end of (?:statement|report|transactions)|statement summary|account summary|balance summary|summary\b|daily (?:ending |ledger |closing )?balance|ending daily balance|this is a (?:computer|system)|computer generated|system generated|generated (?:on|by|through)|legends?\b|abbreviations|disclaimer|important|notice|in case of errors|unless |please (?:examine|review|check|note|do not|notify|report)|notes?\s*[:-]|member fdic|interest charge calculation|year[- ]to[- ]date|fees? (?:summary|paid)|continued on|page\s*(?:no\.?)?\s*[:.]?\s*\d+|seite \d+|pagina \d+|der kontostand|hinweis|www\.|https?:)/i;
const DAILY_RE = /daily (?:ending |ledger |closing )?balances?|balance summary|ending daily balances? summary/i;

interface Parsed {
  line: Line;
  date?: string;
  money: { m: Money; cell: Cell; role?: Role }[];
  desc: string[];
  extra: string[];
  dir?: Dir;
  text: string;
}

function dirWord(t: string): Dir | undefined {
  const s = fold(t).replace(/[().]/g, '').trim();
  if (/^(?:dr|d|debit|db|withdrawal|af|s|soll)$/.test(s)) return 'debit';
  if (/^(?:cr|c|credit|deposit|bij|h|haben)$/.test(s)) return 'credit';
  return undefined;
}

interface Layout { cols: Col[]; dateCol?: { x0: number; x1: number }; date2?: { x0: number; x1: number }; money: Col[]; inferred: boolean }

/** Snaps header money columns to where the amounts are actually printed. */
function buildLayout(header: Header | null, body: Line[], dec: Dec): Layout | null {
  const dateCells: Cell[] = [];
  const moneyCells: Cell[] = [];
  const hDates = header?.cols.filter((c) => c.role === 'date') ?? [];
  const hMoney = header?.cols.filter((c) => isMoneyRole(c.role)) ?? [];
  for (const line of body) {
    const ds = line.cells.filter((c) => leadDate(c.text)?.rest === '');
    const ms = line.cells.filter((c) => parseMoney(c.text, dec));
    if (ds.length) dateCells.push(ds[0]);
    if (ms.length && (ds.length || line.cells.length > 1)) moneyCells.push(...ms);
  }
  const cluster = (cells: Cell[], key: (a: Cell, b: { x0: number; x1: number }) => boolean) => {
    const out: { x0: number; x1: number; n: number }[] = [];
    for (const c of [...cells].sort((a, b) => a.x1 - b.x1)) {
      const g = out.find((g) => key(c, g));
      if (g) { g.n++; g.x0 = Math.min(g.x0, c.x0); g.x1 = Math.max(g.x1, c.x1); } else out.push({ x0: c.x0, x1: c.x1, n: 1 });
    }
    return out;
  };
  const dGroups = cluster(dateCells, (a, b) => Math.abs(a.x0 - b.x0) < 14 || overlap(a, b) > 4).sort((a, b) => b.n - a.n);
  let dateCol: { x0: number; x1: number } | undefined = dGroups[0];
  if (hDates[0]) {
    const nearH = dGroups.find((g) => overlap(g, hDates[0]) > -20);
    dateCol = nearH ? { x0: Math.min(nearH.x0, hDates[0].x0), x1: Math.max(nearH.x1, hDates[0].x1) } : hDates[0];
  }
  if (!dateCol) return null;

  // Group amounts by shared right or left edge.
  const mGroups = cluster(moneyCells, (a, b) => Math.abs(a.x1 - b.x1) < 6 || Math.abs(a.x0 - b.x0) < 3 || overlap(a, b) > (a.x1 - a.x0) * 0.6)
    .sort((a, b) => a.x0 - b.x0);

  if (!header) {
    const strong = mGroups.filter((g) => g.n >= Math.max(2, dateCells.length * 0.15));
    if (!strong.length || strong.length > 3) return null;
    const roles: Role[] = strong.length === 1 ? ['amount'] : strong.length === 2 ? ['amount', 'balance'] : ['debit', 'credit', 'balance'];
    return { cols: [], dateCol, money: strong.map((g, i) => ({ role: roles[i], x0: g.x0, x1: g.x1, label: '' })), inferred: true };
  }

  const dist = (a: { x0: number; x1: number }, b: { x0: number; x1: number }) => -overlap(a, b);
  const money: Col[] = hMoney.map((c) => ({ ...c }));
  // Pair groups with header columns, closest first, one group per column.
  const pairs: { g: number; c: number; d: number }[] = [];
  mGroups.forEach((g, gi) => hMoney.forEach((c, ci) => pairs.push({ g: gi, c: ci, d: dist(g, c) - Math.min(g.n, 20) * 0.5 })));
  pairs.sort((a, b) => a.d - b.d);
  const usedG = new Set<number>(), usedC = new Set<number>();
  for (const p of pairs) {
    if (usedG.has(p.g) || usedC.has(p.c)) continue;
    const g = mGroups[p.g];
    if (overlap(g, hMoney[p.c]) < -60) continue;
    usedG.add(p.g); usedC.add(p.c);
    money[p.c] = { ...hMoney[p.c], x0: Math.min(g.x0, hMoney[p.c].x0), x1: Math.max(g.x1, hMoney[p.c].x1) };
    (money[p.c] as Col & { data?: typeof g }).data = g;
  }
  // Headings are often centred over left-aligned text: move each to where its text starts.
  const starts = cluster(body.filter((l) => hasMoney(l, dec)).flatMap((l) => l.cells.filter((c) => !parseMoney(c.text, dec) && leadDate(c.text)?.rest !== '' && /\w{2}/.test(c.text))), (a, b) => Math.abs(a.x0 - b.x0) < 4)
    .filter((g) => g.n >= 2).sort((a, b) => a.x0 - b.x0);
  const cols = header.cols.map((c) => ({ ...c }));
  const movable = cols.filter((c) => !isMoneyRole(c.role) && c.role !== 'date');
  const taken = new Set<number>();
  for (let k = movable.length - 1; k >= 0; k--) {
    const c = movable[k];
    const idx = cols.indexOf(c);
    const floor = idx > 0 ? cols[idx - 1].x1 - 5 : -Infinity;
    let pick = -1;
    starts.forEach((g, gi) => {
      if (taken.has(gi) || g.x0 < floor || g.x0 > c.x1) return;
      if (pick < 0 || g.n > starts[pick].n) pick = gi;
    });
    if (pick >= 0 && starts[pick].x0 < c.x0) { taken.add(pick); c.x0 = starts[pick].x0; }
    else if (pick >= 0) taken.add(pick);
  }
  return { cols, dateCol, date2: hDates[1], money, inferred: false };
}

function moneyColFor(layout: Layout, cell: Cell): Col | null {
  let best: Col | null = null, bestD = Infinity;
  for (const c of layout.money) {
    const data = (c as Col & { data?: { x0: number; x1: number } }).data;
    const ref = data ?? c;
    const d = Math.min(Math.abs(ref.x1 - cell.x1), Math.abs(ref.x0 - cell.x0), Math.abs(c.x1 - cell.x1) + 4, Math.abs(c.x0 - cell.x0) + 4);
    const score = overlap(ref, cell) > 0 ? d - 30 : d;
    if (score < bestD) { bestD = score; best = c; }
  }
  if (!best) return null;
  const limit = layout.money.length === 1 ? 90 : 45;
  return overlap(best, cell) > -limit ? best : null;
}

function inCol(cell: Cell, col?: { x0: number; x1: number }, slack = 18) {
  return !!col && overlap(cell, col) > -slack;
}

function parseLine(line: Line, layout: Layout, dec: Dec): Parsed {
  const p: Parsed = { line, money: [], desc: [], extra: [], text: '' };
  const textCols = layout.cols.filter((c) => !isMoneyRole(c.role));
  const texts: string[] = [];
  const firstMoneyX = Math.min(...layout.money.map((c) => c.x0));
  const lastMoneyX = Math.max(...layout.money.map((c) => c.x1));
  for (const cell of line.cells) {
    // Text well right of the last amount column is a sidebar.
    if (!layout.inferred && cell.x0 > lastMoneyX + 25 && !textCols.some((c) => c.x0 > firstMoneyX) && !dirWord(cell.text)) continue;
    const d = leadDate(cell.text);
    if (d && d.rest === '') {
      if (!p.date && inCol(cell, layout.dateCol)) { p.date = d.date; continue; }
      if (inCol(cell, layout.date2, 10) && !textCols.some((c) => c.role === 'desc' && Math.abs(c.x0 - cell.x0) < 4)) continue;
      if (p.date && !texts.length && cell.x0 > (layout.dateCol?.x0 ?? 0) && cell.x0 - (layout.dateCol?.x1 ?? 0) < 90
        && (!textCols.some((c) => c.role === 'desc' && cell.x0 >= c.x0 - 6) || line.cells.some((c) => c.x0 > cell.x1 && !parseMoney(c.text, dec) && /[a-z]{2}/i.test(c.text)))) continue;
    }
    const m = parseMoney(cell.text, dec);
    if (m) {
      const col = moneyColFor(layout, cell);
      if (col && !p.money.some((x) => x.role === col.role && col.role !== 'amount')) { p.money.push({ m, cell, role: col.role }); continue; }
      if (col && col.role === 'amount') { p.money.push({ m, cell, role: 'amount' }); continue; }
    }
    texts.push(cell.text);
    // Nearest text column at or left of the cell.
    let col: Col | undefined;
    for (const c of textCols) if (c.x0 <= cell.x0 + 12 || overlap(c, cell) > (cell.x1 - cell.x0) * 0.5) col = c;
    const dw = dirWord(cell.text);
    if (dw && line.cells.length === 1 && /^(?:dr|cr)\.?$/i.test(cell.text)) { p.dir = dw; return p; }
    const before = p.money[p.money.length - 1];
    if (dw && before && before.role === 'balance' && cell.x0 > before.cell.x0 && /^(?:dr|cr)\.?$/i.test(cell.text)) {
      before.m = { ...before.m, sign: dw === 'debit' ? -1 : 1 };
      continue;
    }
    if (dw && (col?.role === 'type' || (cell.x0 > firstMoneyX - 60 && !textCols.some((c) => c.role === 'desc' && c.x0 > firstMoneyX)) || (layout.inferred && /^(?:dr|cr)\.?$/i.test(cell.text)))) { p.dir = dw; continue; }
    if (/^[-–]+$/.test(cell.text) && cell.x0 > firstMoneyX - 20) continue;
    if (col?.role === 'skip' || (cell.x0 > lastMoneyX && /^\w{1,6}$/.test(cell.text))) continue;
    if (col?.role === 'date' && !textCols.some((c) => c.role === 'desc') ) { p.desc.push(cell.text); continue; }
    if (col?.role === 'ref' || col?.role === 'type') { if (!/^[-0]+$/.test(cell.text)) p.extra.push(cell.text); continue; }
    if (layout.inferred && layout.dateCol && cell.x1 < layout.dateCol.x0 && /^\d{1,4}$/.test(cell.text)) continue;
    p.desc.push(cell.text);
  }
  p.text = texts.join(' ');
  if (!p.money.length) {
    const loose = line.cells.filter((c) => parseMoney(c.text, dec));
    if (loose.length === 1) {
      const label = texts.filter((t) => t !== loose[0].text).join(' ');
      const k = balanceKind(label);
      if (k && k !== 'neutral') {
        p.money.push({ m: parseMoney(loose[0].text, dec)!, cell: loose[0], role: 'balance' });
        p.desc = [label]; p.extra = []; p.text = label;
      }
    }
  }
  return p;
}

const flow = (p: Parsed) => p.money.filter((x) => x.role !== 'balance' && x.m.value !== 0);
const balOf = (p: Parsed) => p.money.find((x) => x.role === 'balance');

type Mode = 'below' | 'above' | 'middle';

function detectMode(ps: Parsed[]): Mode {
  let above = 0, below = 0;
  const anchors = ps.map((p, i) => (flow(p).length ? i : -1)).filter((i) => i >= 0);
  if (anchors.length < 2) return 'below';
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p.date && !p.money.length && !balanceKind(p.text)) {
      for (let j = i + 1; j < Math.min(ps.length, i + 6); j++) {
        if (ps[j].date || ps[j].line.page !== p.line.page) break;
        if (flow(ps[j]).length) { above++; break; }
      }
    }
  }
  if (above >= 1) return 'above';
  // Loose text directly above the first amount on a page.
  for (let k = 0; k < anchors.length; k++) {
    const i = anchors[k];
    const prev = ps[i - 1];
    const first = k === 0 || ps[anchors[k - 1]].line.page !== ps[i].line.page;
    if (first && prev && !prev.money.length && prev.line.page === ps[i].line.page && prev.line.y - ps[i].line.y < ps[i].line.h * 1.9 && prev.desc.length
      && Math.abs(prev.line.h - ps[i].line.h) < 1.5 && Math.abs(prev.line.cells[0].x0 - (ps[i].line.cells.find((c) => c.text === ps[i].desc[0])?.x0 ?? prev.line.cells[0].x0)) < 6) above++;
    const next = ps[i + 1];
    const last = k === anchors.length - 1 || ps[anchors[k + 1]].line.page !== ps[i].line.page;
    if (last && next && !next.money.length && next.line.page === ps[i].line.page && ps[i].line.y - next.line.y < ps[i].line.h * 2.2) below++;
  }
  // Vertically centred rows: text sits evenly above and below the amount.
  let both = 0;
  for (const i of anchors) {
    const a = ps[i - 1], b = ps[i + 1], c = ps[i];
    if (!a || !b || a.money.length || b.money.length || a.date || b.date || a.line.page !== c.line.page || b.line.page !== c.line.page) continue;
    const up = a.line.y - c.line.y, down = c.line.y - b.line.y;
    if (up < c.line.h * 1.8 && Math.abs(up - down) < Math.max(1, up * 0.12) && (!c.desc.length || up < c.line.h * 1.5)) both++;
  }
  if (both >= 2 && (above || anchors.some((i) => !ps[i].desc.length))) return 'middle';
  if (!above) return 'below';
  return below > above ? 'below' : 'above';
}

function findSummaryBalances(lines: Line[], dec: Dec, skip: Set<number>): Found[] {
  const out: Found[] = [];
  const push = (kind: Kind | 'neutral', value: number, label: string, at: number) => {
    out.push({ kind: kind === 'neutral' ? 'carry' : kind, value, label, date: label.match(DATE_ANY)?.[0] ?? '', at, inTable: false });
  };
  for (let i = 0; i < lines.length; i++) {
    if (skip.has(i)) continue;
    const line = lines[i];
    // Inline "Opening balance on Nov 1   $1,234.00", possibly two pairs per line.
    let label = '';
    let hit = false;
    for (const cell of line.cells) {
      const m = parseMoney(cell.text, dec);
      if (m) {
        const k = label && balanceKind(label);
        if (k) { push(k, signed(m), label, i); hit = true; }
        label = '';
        continue;
      }
      const inner = [...cell.text.matchAll(MONEY_ANY[dec])];
      if (inner.length === 1) {
        const lab = cell.text.slice(0, inner[0].index).trim();
        const k = lab && balanceKind(lab);
        const mm = parseMoney(inner[0][0], dec);
        if (k && mm) { push(k, signed(mm), lab, i); hit = true; label = ''; continue; }
      }
      label = label && balanceKind(cell.text) ? cell.text : (label ? `${label} ${cell.text}` : cell.text);
      if (label.length > 90) label = cell.text;
    }
    if (hit || hasMoney(line, dec)) continue;
    // Column-style summary: labels on one or two lines, values beneath.
    if (!/bal|saldo|solde|kontostand|beginning|ending|opening|closing/i.test(line.text)) continue;
    let j = i + 1;
    const heads = line.cells.map((c) => ({ ...c }));
    while (j < lines.length && j <= i + 2 && !hasMoney(lines[j], dec) && lines[j].page === line.page) {
      for (const c of lines[j].cells) {
        const h = heads.find((h) => overlap(h, c) > 0);
        if (h) { h.text += ' ' + c.text; h.x0 = Math.min(h.x0, c.x0); h.x1 = Math.max(h.x1, c.x1); }
      }
      j++;
    }
    const vals = lines[j];
    if (!vals || vals.page !== line.page || skip.has(j)) continue;
    const ms = vals.cells.map((c) => ({ ...c, text: c.text.replace(/(\d)\s+[-+=]$/, '$1') })).filter((c) => parseMoney(c.text, dec));
    if (ms.length < 2) continue;
    for (const h of heads) {
      const k = balanceKind(h.text);
      if (!k || k === 'neutral') continue;
      const v = ms.map((c) => ({ c, d: Math.min(Math.abs(c.x0 - h.x0), Math.abs(c.x1 - h.x1), Math.abs((c.x0 + c.x1 - h.x0 - h.x1) / 2)) })).sort((a, b) => a.d - b.d)[0];
      if (v && v.d < 50) push(k, signed(parseMoney(v.c.text, dec)!), h.text, i);
    }
  }
  return out;
}

const CARD_DOC = /minimum (?:payment|amount) due|min\.? (?:payment|amount) due|minimum dues?\b|payment due date|credit limit|new balance|minimum payment|total amount due|credit card statement/i;
const CARD_PAY = /payment.{0,30}thank\s*you|thank\s*you|cc payment|credit card payment|payment by|payment via|autopay|auto[- ]?pay|automatic payment|online payment|mobile payment|internet payment|payment received|pymt|bbps|direct debit payment|payment - /i;
const CREDIT_HINT = /\b(?:deposit|payroll|salary|refund|reversal|interest (?:paid|earned|payment|credit)|credit interest|dividend|cash ?back|received|transfer from|payment from|direct dep|gehalt|gutschrift|erstattung|salaire|salario|stipendio)\b/i;

interface Segment { layout: Layout; rows: Parsed[]; section?: Dir; start: number }

export function parseStatementLayout(items: PdfTextItem[]): BankStatementParseResult | null {
  const dec = detectDecimal(items);
  const lines = buildLines(items, dec);
  if (lines.length < 3) return null;
  const docText = lines.map((l) => l.text).join('\n');
  const cardDoc = (docText.match(new RegExp(CARD_DOC.source, 'gi')) ?? []).length >= 2 || /minimum (?:payment|amount) due|payment due date/i.test(docText);

  const daily = parseDailyGroups(lines, dec);
  if (daily) return daily;
  const checkRows = takeCheckGrid(lines, dec);

  // Locate headers.
  const headers: Header[] = [];
  for (let i = 0; i < lines.length; i++) {
    const h = findHeader(lines, i, dec);
    if (!h) continue;
    // Must be followed by transaction-like rows.
    const ahead = lines.slice(h.end + 1, h.end + 14);
    if (!ahead.some((l) => hasDate(l)) || !ahead.some((l) => hasMoney(l, dec))) continue;
    if (!ahead.some((l, k) => l.cells.some((c) => leadDate(c.text)?.rest === '') && ahead.slice(k, k + 4).some((n) => hasMoney(n, dec) && n.cells.length >= 2))) continue;
    headers.push(h);
    i = h.end;
  }

  const consumed = new Set<number>();
  const segments: Segment[] = [];
  const sectionBefore = (idx: number): Dir | undefined => {
    for (let k = idx - 1; k >= Math.max(0, idx - 4); k--) {
      if (lines[k].page !== lines[idx].page) break;
      for (const c of [lines[k].text, ...lines[k].cells.map((c) => c.text)]) {
        const s = sectionOf(c, cardDoc);
        if (s) return s;
      }
      if (hasDate(lines[k]) && hasMoney(lines[k], dec)) break;
    }
    return undefined;
  };

  const collect = (layout: Layout, from: number, to: number, section: Dir | undefined, allowCarry: boolean): number => {
    let seg: Segment = { layout, rows: [], section, start: from };
    segments.push(seg);
    let lastIdx = from - 1;
    let page = lines[from]?.page;
    let stopped = false;
    let loose = 0;
    for (let i = from; i < to; i++) {
      const line = lines[i];
      if (line.page !== page) {
        page = line.page;
        if (!allowCarry) break;
        // Continue on the next page only at its first dated row.
        let k = i;
        const grouped = seg.rows.some((r) => !r.date && flow(r).length);
        while (k < to && lines[k].page === page && !(hasDate(lines[k]) && (hasMoney(lines[k], dec) || [1, 2, 3].some((o) => lines[k + o] && hasMoney(lines[k + o], dec))))) {
          if (grouped && hasMoney(lines[k], dec)) {
            const q = parseLine(lines[k], layout, dec);
            if (flow(q).length && !STOP_RE.test(lines[k].text) && (q.desc.length || lines[k - 1])) break;
          }
          if (DAILY_RE.test(lines[k].text)) { k = to; break; }
          k++;
        }
        if (k >= to || lines[k].page !== page) { i = k - 1; if (k < to) { stopped = true; } continue; }
        const probe = parseLine(lines[k], layout, dec);
        if (!probe.date && !grouped) { stopped = true; i = k; continue; }
        let s = k;
        while (s > i && k - s < 3 && !hasMoney(lines[s - 1], dec) && lines[s - 1].y - lines[s].y < lines[s].h * 1.8 && seg.rows.length && detectMode(seg.rows) !== 'below') s--;
        i = s;
        stopped = false; loose = 0;
        seg = { layout, rows: [], section: sectionBefore(k) ?? seg.section, start: s };
        segments.push(seg);
      }
      const ln = lines[i];
      const p = parseLine(ln, layout, dec);
      const sec = !p.date && !hasMoney(ln, dec) ? sectionOf(ln.text, cardDoc) : null;
      if (sec) { seg = { layout, rows: [], section: sec, start: i }; segments.push(seg); stopped = false; loose = 0; continue; }
      if (DAILY_RE.test(ln.text) && !p.date && !hasMoney(ln, dec)) break;
      const kind = balanceKind(p.text);
      const folded = fold(ln.text);
      const isSummary = (OPEN_RE.test(folded) && CLOSE_RE.test(folded)) || (!p.date && ln.cells.filter((c) => parseMoney(c.text, dec)).length >= 3 && !p.desc.length);
      const isTotal = isSummary || (!p.date && flow(p).length >= 2 && !balOf(p)) || (!p.date && (STOP_RE.test(ln.text) || STOP_RE.test(p.text))) || (!!p.date && /^(?:sub)?totals?\b/i.test(p.text) && !/total\s+(?:energies|wine|fitness)/i.test(p.text) && p.text.split(' ').length <= 4);
      if (stopped) {
        if (p.date && flow(p).length && !isTotal && !kind && (p.desc.length || p.extra.length || seg.rows.some((r) => r.date && flow(r).length && !r.desc.length && !r.extra.length))) { stopped = false; loose = 0; seg = { layout, rows: [], section: seg.section, start: i }; segments.push(seg); }
        else if (kind && hasMoney(ln, dec) && !flow(p).length) { seg.rows.push(p); consumed.add(i); continue; }
        else continue;
      }
      if (isTotal && !kind) {
        if (seg.rows.some((r) => flow(r).length)) { stopped = true; continue; }
        continue;
      }
      // Several date/amount pairs on one line belong to a daily balance grid.
      if (ln.cells.filter((c) => leadDate(c.text)?.rest === '').length >= 2 && !p.desc.length && p.money.length + ln.cells.filter((c) => parseMoney(c.text, dec)).length >= 3 && ln.cells.filter((c) => parseMoney(c.text, dec)).length >= 2) { stopped = true; continue; }
      if (!p.date && !p.money.length) {
        if (!p.text && !p.dir && !hasMoney(ln, dec)) continue;
        loose++;
        if (hasMoney(ln, dec) && !kind) { if (seg.rows.length) stopped = true; continue; }
        if (loose > 8) { stopped = true; continue; }
      } else loose = 0;
      if (kind === 'closing' && p.money.length && !/carried|c\/f|cfwd/i.test(p.text) && seg.rows.some((r) => flow(r).length)) {
        seg.rows.push(p);
        consumed.add(i);
        stopped = true;
        continue;
      }
      seg.rows.push(p);
      consumed.add(i);
      lastIdx = i;
    }
    return lastIdx;
  };

  const infer = () => {
    const cand = lines.filter((l) => {
      const ds = l.cells.filter((c) => leadDate(c.text)?.rest === '');
      const ms = l.cells.filter((c) => parseMoney(c.text, dec));
      return ds.length >= 1 && ds.length <= 2 && ms.length >= 1 && ms.length <= 3 && l.cells.length > ds.length + ms.length && !balanceKind(l.cells.filter((c) => !ds.includes(c) && !ms.includes(c)).map((c) => c.text).join(' '));
    });
    const layout = cand.length >= 3 ? buildLayout(null, cand, dec) : null;
    if (!layout) return;
    const first = lines.indexOf(cand[0]);
    let from = first;
    while (from > 0 && first - from < 3 && lines[from - 1].page === lines[first].page && !hasMoney(lines[from - 1], dec) && !sectionOf(lines[from - 1].text, cardDoc) && lines[from - 1].y - lines[from].y < lines[first].h * 1.8 && Math.abs(lines[from - 1].h - lines[first].h) < 1.5 && !lines[from - 1].cells.some((c) => headerRole(c.text) || /^(?:in|out|\(.*\))$/i.test(c.text))) from--;
    collect(layout, from, lines.length, sectionBefore(first), true);
  };
  if (headers.length) {
    headers.forEach((h, hi) => {
      const to = headers[hi + 1]?.start ?? lines.length;
      const body: Line[] = [];
      for (let i = h.end + 1; i < to; i++) {
        if (DAILY_RE.test(lines[i].text) && !hasMoney(lines[i], dec) && body.length) break;
        body.push(lines[i]);
      }
      const samePage = body.filter((l) => l.page === lines[h.end].page);
      const layout = buildLayout(h, samePage.filter((l) => hasMoney(l, dec)).length >= 6 ? samePage : body, dec)
        ?? buildLayout(h, body, dec);
      if (!layout) return;
      // A later one-amount table listing balances ("SALDO INVEST ...") is not activity.
      if (segments.length && layout.money.length === 1 && segments[0].layout.money.some((c) => c.role === 'balance')) {
        const listed = body.filter((l) => hasDate(l) && hasMoney(l, dec));
        if (listed.length && listed.filter((l) => /\b(?:saldo|balance|solde|kontostand)\b/i.test(l.text)).length > listed.length / 2) return;
      }
      for (let i = h.start; i <= h.end; i++) consumed.add(i);
      collect(layout, h.end + 1, to, sectionBefore(h.start), true);
    });
  }
  const found1 = segments.reduce((n, s) => n + s.rows.filter((r) => flow(r).length).length, 0);
  if (found1 === 0 || (found1 === 1 && !checkRows.length)) {
    segments.length = 0;
    consumed.clear();
    infer();
  }

  const all = segments.flatMap((s) => s.rows);
  if (!all.some((p) => flow(p).length) && !checkRows.length) return null;
  const mode = detectMode(all);
  // Dates share the amount line, with the wrapped text printed above it.
  const leadAbove = mode === 'above' && !all.some((p) => p.date && !p.money.length && !balanceKind(p.text));

  // Typical spacing inside a row.
  const gaps: number[] = [];
  for (const s of segments) for (let i = 1; i < s.rows.length; i++) {
    const a = s.rows[i - 1], b = s.rows[i];
    if (!b.money.length && !b.date || !a.money.length && !a.date) gaps.push(a.line.y - b.line.y);
  }
  gaps.sort((a, b) => a - b);
  const tight = gaps.length ? gaps[Math.floor(gaps.length * 0.25)] : 0;

  const rows: Row[] = [];
  const found: Found[] = [];
  let lastDate = '';
  const undated = all.filter((p) => flow(p).length && !p.date && !balanceKind(p.text)).length;

  for (const seg of segments) {
    const ps = seg.rows;
    const isAnchor = (p: Parsed) => flow(p).length > 0 && !(balanceKind(p.text) && !balOf(p) && (seg.layout.inferred || p.money.length === 1) && isPureBalance(p.text));
    const owner = new Array<number>(ps.length).fill(-1);
    const maxGap = (p: Parsed) => Math.max(p.line.h * 2.1, Math.min(tight * 1.35, p.line.h * 3));
    const close = (i: number, j: number) => ps[i].line.page === ps[j].line.page && Math.abs(ps[i].line.y - ps[j].line.y) <= maxGap(ps[i]);
    const free = (p: Parsed) => !p.money.length && !(balanceKind(p.text) && p.date && isPureBalance(p.text));
    const anchors = ps.map((p, i) => (isAnchor(p) ? i : -1)).filter((i) => i >= 0);
    const leftEdge = (p: Parsed) => p.line.cells[0].x0;

    if (mode === 'below') {
      for (const a of anchors) {
        owner[a] = a;
        const descX = ps[a].line.cells.find((c) => c.text === ps[a].desc[0])?.x0;
        for (let j = a + 1; j < ps.length && j <= a + 8; j++) {
          const p = ps[j];
          if (!free(p) || p.date || !close(j - 1, j)) break;
          if (p.line.h > ps[a].line.h * 1.25) break;
          if (descX !== undefined && leftEdge(p) < descX - 25 && !(seg.layout.dateCol && leftEdge(p) > seg.layout.dateCol.x1)) break;
          if (descX !== undefined && leftEdge(p) < descX - 25 && ps[a].date && leftEdge(p) <= (seg.layout.dateCol?.x0 ?? 0) + 5) break;
          if (tight && ps[j - 1].line.y - p.line.y > Math.max(tight * 1.6, p.line.h * 1.9) && gaps.length > 3) break;
          owner[j] = a;
        }
      }
    } else if (mode === 'above') {
      for (const a of anchors) {
        owner[a] = a;
        if (ps[a].date && !leadAbove) continue;
        for (let j = a - 1; j >= 0 && j >= a - 8; j--) {
          const p = ps[j];
          if (!free(p) || owner[j] >= 0 || !close(j, j + 1)) break;
          if (ps[a].date && (p.date || ps[j].line.y - ps[j + 1].line.y > tight * 1.25)) break;
          if (p.line.h > ps[a].line.h * 1.25) break;
          owner[j] = a;
          if (p.date) break;
        }
      }
    } else {
      // Each block is centred on its amount, so it reaches as far below as above.
      const ok = (i: number, a: number) => i >= 0 && i < ps.length && owner[i] < 0 && free(ps[i]) && !ps[i].date && ps[i].line.page === ps[a].line.page;
      for (const a of anchors) owner[a] = a;
      for (const a of anchors) {
        let top = a;
        while (ok(top - 1, a) && ps[top - 1].line.y - ps[top].line.y < ps[a].line.h * 1.9 && (top < a || ps[top - 1].line.y - ps[a].line.y < ps[a].line.h * 1.9)) { top--; owner[top] = a; }
        const reach = ps[top].line.y - ps[a].line.y;
        for (let j = a + 1; ok(j, a) && ps[a].line.y - ps[j].line.y <= reach + ps[a].line.h * 0.4; j++) owner[j] = a;
      }
    }

    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (owner[i] >= 0 && owner[i] !== i) continue;
      if (owner[i] < 0) {
        if (p.date) lastDate = p.date;
        const kind = balanceKind(p.text);
        const m = balOf(p) ?? (p.money.length === 1 ? p.money[0] : undefined);
        if (kind && m) found.push({ kind: kind === 'neutral' ? 'carry' : kind, value: signed(m.m), label: p.text, date: p.date ?? '', at: rows.length, inTable: true });
        else if (kind) {
          const loose = p.line.cells.map((c) => parseMoney(c.text, dec)).filter((x): x is Money => !!x);
          if (loose.length === 1) found.push({ kind: kind === 'neutral' ? 'carry' : kind, value: signed(loose[0]), label: p.desc.filter((t) => !parseMoney(t, dec)).join(' '), date: p.date ?? '', at: rows.length, inTable: true });
        }
        continue;
      }
      const members = ps.filter((_, k) => owner[k] === i);
      const date = members.find((q) => q.date)?.date;
      if (date) lastDate = date;
      else if (!lastDate || (undated === 0)) continue;
      const f = flow(p);
      const pick = f.find((x) => x.role === 'debit' || x.role === 'credit') ?? f[f.length - 1];
      const b = balOf(p) ?? members.map(balOf).find(Boolean);
      const dir: Dir | undefined = pick.role === 'debit' || pick.role === 'credit' ? pick.role : p.dir ?? members.find((q) => q.dir)?.dir;
      rows.push({
        date: date ?? lastDate,
        desc: members.flatMap((q) => q.desc),
        extra: members.flatMap((q) => q.extra),
        amount: pick.m.value,
        dir,
        sign: pick.m.sign,
        balance: b ? signed(b.m) : undefined,
        section: seg.section,
      });
    }
  }
  rows.push(...checkRows);
  if (rows.length < 2) return null;

  // Balances printed outside the table.
  const outside = findSummaryBalances(lines, dec, consumed);
  const tableFound = found;
  const withBal = rows.filter((r) => r.balance !== undefined).length;

  // Work out the order of rows from the running balance.
  const delta = (r: Row) => (r.dir === 'credit' ? r.amount : r.dir === 'debit' ? -r.amount : r.sign < 0 ? -r.amount : r.sign > 0 ? r.amount : NaN);
  let fwd = 0, back = 0;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    if (a.balance === undefined || b.balance === undefined) continue;
    const da = delta(a), db = delta(b);
    const diff = b.balance - a.balance;
    if (Number.isNaN(db) ? near(Math.abs(diff), b.amount) : near(diff, db)) fwd++;
    if (Number.isNaN(da) ? near(Math.abs(diff), a.amount) : near(-diff, da)) back++;
  }
  let reversed = back > fwd && back >= 1;
  if (fwd === back) {
    const d0 = dateKey(rows[0].date, rows), d1 = dateKey(rows[rows.length - 1].date, rows);
    if (d0 !== null && d1 !== null && d0 > d1 && !rows.some((r) => r.section)) reversed = true;
  }

  const pickBal = (kind: 'opening' | 'closing'): Found | undefined => {
    const inT = tableFound.filter((f) => f.kind === kind);
    const outT = outside.filter((f) => f.kind === kind);
    const neutral = [...tableFound, ...outside].filter((f) => f.kind === 'carry');
    if (kind === 'opening') {
      const first = reversed ? inT[inT.length - 1] : inT[0];
      return outT[0] && first && !near(outT[0].value, first.value) && first.at > 0 && !reversed ? outT[0] : first ?? outT[0] ?? neutralFallback(neutral, 0);
    }
    const last = reversed ? inT[0] : inT[inT.length - 1];
    if (last && !reversed && last.at < rows.length && outT.length) return outT[0];
    if (last && !reversed && last.at < rows.length) return undefined;
    return last ?? outT[outT.length - 1] ?? neutralFallback(neutral, 1);
  };
  const neutralFallback = (n: Found[], which: 0 | 1): Found | undefined => {
    const uniq = n.filter((f, i) => n.findIndex((g) => g.value === f.value && g.label === f.label) === i);
    if (uniq.length >= 2) return which ? uniq[uniq.length - 1] : uniq[0];
    if (uniq.length === 1 && !which && !tableFound.some((f) => f.kind === 'opening') && !outside.some((f) => f.kind === 'opening')) return uniq[0];
    return undefined;
  };
  let openF = pickBal('opening');
  let closeF = pickBal('closing');

  if (reversed) rows.reverse();

  // Direction for single-amount layouts.
  const open = rows.filter((r) => !r.dir);
  const isCard = cardDoc && withBal === 0 && !rows.some((r) => r.dir);
  if (open.length) {
    const neg = open.filter((r) => r.sign < 0).length;
    const pos = open.filter((r) => r.sign > 0).length;
    const cardFlip = withBal === 0 && (isCard || open.some((r) => r.sign < 0 && CARD_PAY.test(r.desc.join(' ')) && /thank/i.test(r.desc.join(' '))));
    for (const r of open) {
      if (cardFlip) {
        // Card statements mark only the payments, with a minus, a plus or CR.
        if (r.sign < 0 || (r.sign > 0 && neg === 0)) r.dir = 'credit';
        else if (neg > 0 || pos > 0) r.dir = 'debit';
        else r.dir = r.section ?? (CARD_PAY.test(r.desc.join(' ')) ? 'credit' : 'debit');
        continue;
      }
      if (r.sign < 0) r.dir = 'debit';
      else if (r.sign > 0) r.dir = 'credit';
      else if (r.section) r.dir = r.section;
    }
    // Running balance arithmetic settles whatever is left, and overrules guesses.
    if (withBal) solveWithBalances(rows, openF?.value, new Set(open));
    const signedStyle = neg > 0 && pos === 0;
    for (const r of open) {
      if (r.dir) continue;
      if (signedStyle) r.dir = 'credit';
      else if (pos > 0 && neg === 0 && r.sign === 0) r.dir = 'debit';
      else r.dir = CREDIT_HINT.test(r.desc.join(' ')) ? 'credit' : 'debit';
    }
    // Without balances or signs, try flipping everything if only that reconciles.
    if (!withBal && !cardFlip && neg === 0 && openF && closeF && !open.some((r) => r.section) && rows.length === open.length) {
      const net = rows.reduce((s, r) => s + delta(r), 0);
      if (!near(openF.value + net, closeF.value) && near(openF.value - net, closeF.value)) for (const r of open) r.dir = r.dir === 'credit' ? 'debit' : 'credit';
    }
  }

  // Three inferred columns may be printed credit-first.
  if (segments[0]?.layout.inferred && segments[0].layout.money.length === 3) {
    let good = 0, bad = 0;
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1].balance, b = rows[i].balance;
      if (a === undefined || b === undefined) continue;
      if (near(a + delta(rows[i]), b)) good++; else if (near(a - delta(rows[i]), b)) bad++;
    }
    if (bad > good) for (const r of rows) r.dir = r.dir === 'credit' ? 'debit' : 'credit';
  }

  const totalDebits = round(rows.reduce((s, r) => s + (r.dir === 'debit' ? r.amount : 0), 0));
  const totalCredits = round(rows.reduce((s, r) => s + (r.dir === 'credit' ? r.amount : 0), 0));
  const netChange = round(totalCredits - totalDebits);

  // Distrust a summary balance that contradicts the running balance.
  const first = rows[0];
  if (openF && !openF.inTable && first.balance !== undefined && !near(openF.value + delta(first), first.balance)) {
    const alt = [...tableFound, ...outside].find((f) => near(f.value + delta(first), first.balance!));
    openF = alt;
  }
  const lastBal = [...rows].reverse().find((r) => r.balance !== undefined);
  if (closeF && !closeF.inTable && lastBal && rows[rows.length - 1] === lastBal && !near(closeF.value, lastBal.balance!)) {
    closeF = [...tableFound, ...outside].find((f) => f !== openF && near(f.value, lastBal.balance!));
  }

  const card = isCard || (withBal === 0 && !!openF && !!closeF && !near(netChange, 0) && near(openF.value - netChange, closeF.value) && !near(openF.value + netChange, closeF.value));

  const fmt = (v: number | undefined) => (v === undefined ? '' : (round(v) || 0).toFixed(2));
  const transactions: TransactionRow[] = rows.map((r) => ({
    date: r.date,
    description: [...r.desc, ...r.extra].join(' ').replace(/\s+/g, ' ').trim() || 'Transaction',
    debit: r.dir === 'debit' ? fmt(r.amount) : '',
    credit: r.dir === 'credit' ? fmt(r.amount) : '',
    balance: fmt(r.balance),
  }));
  const balRow = (f: Found, fallback: string): TransactionRow => ({
    date: f.inTable ? f.date : '',
    description: f.label.replace(/(?:\s+[A-Z]?\$|[\s:=-])+$/, '').trim() || fallback,
    debit: '', credit: '', balance: fmt(f.value),
  });
  if (openF) transactions.unshift(balRow(openF, 'Opening Balance'));
  if (closeF) transactions.push(balRow(closeF, 'Closing Balance'));

  const summary: StatementSummary = {
    totalDebits, totalCredits, netChange,
    totalRows: transactions.length,
    openingBalance: openF ? round(openF.value) : undefined,
    closingBalance: closeF ? round(closeF.value) : undefined,
  };
  if (card) summary.creditCard = true;
  return { transactions, summary, failure: null };
}

function isPureBalance(text: string): boolean {
  const t = fold(text).replace(/[^a-z/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.split(' ').length <= 9 && /bal|forward|b\/f|c\/f|fwd|kontostand|saldo|solde|closing totals/.test(t);
}

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function dateKey(s: string, rows: Row[]): number | null {
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return +m[1] * 400 + +m[2] * 32 + +m[3];
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?/);
  if (m) {
    const parts = rows.map((r) => r.date.match(/^(\d{1,2})[-/.](\d{1,2})/)).filter(Boolean) as RegExpMatchArray[];
    const dayFirst = parts.some((p) => +p[1] > 12) || (!parts.some((p) => +p[2] > 12) && new Set(parts.map((p) => p[1])).size > new Set(parts.map((p) => p[2])).size);
    const y = m[3] ? (+m[3] % 100) + 2000 : 2000;
    return y * 400 + (dayFirst ? +m[2] * 32 + +m[1] : +m[1] * 32 + +m[2]);
  }
  const mon = MONTH_KEYS.indexOf((s.match(/[a-z]{3}/i)?.[0] ?? '').toLowerCase());
  const day = s.match(/\d{1,2}/);
  if (mon < 0 || !day) return null;
  const yr = s.match(/\d{4}/);
  return (yr ? +yr[0] : 2000) * 400 + (mon + 1) * 32 + +day[0];
}

/** Assigns directions so that each run of rows lands on the next printed balance. */
function solveWithBalances(rows: Row[], opening: number | undefined, flexible: Set<Row>) {
  let prev = opening;
  let run: Row[] = [];
  const fixed = (r: Row) => (r.dir === 'credit' ? r.amount : r.dir === 'debit' ? -r.amount : 0);
  for (const r of rows) {
    run.push(r);
    if (r.balance === undefined) continue;
    if (prev !== undefined) {
      const target = r.balance - prev;
      const unknown = run.filter((x) => !x.dir);
      const base = run.reduce((s, x) => s + fixed(x), 0);
      if (unknown.length === 0 && !near(base, target)) {
        const flex = run.filter((x) => flexible.has(x) && x.sign === 0);
        if (flex.length === 1 && run.length === 1 && near(-base, target)) flex[0].dir = flex[0].dir === 'credit' ? 'debit' : 'credit';
      } else if (unknown.length && unknown.length <= 14) {
        const need = target - base;
        const total = unknown.reduce((s, x) => s + x.amount, 0);
        // credits - debits = need  =>  credits = (need + total) / 2
        const want = Math.round(((need + total) / 2) * 100);
        const cents = unknown.map((x) => Math.round(x.amount * 100));
        let mask = -1;
        if (want >= 0 && want <= Math.round(total * 100)) {
          for (let k = 0; k < 1 << unknown.length; k++) {
            let s = 0;
            for (let b = 0; b < cents.length; b++) if (k & (1 << b)) s += cents[b];
            if (Math.abs(s - want) <= 1) { mask = k; break; }
          }
        }
        if (mask >= 0) unknown.forEach((x, b) => { x.dir = mask & (1 << b) ? 'credit' : 'debit'; });
      }
    }
    prev = r.balance;
    run = [];
  }
}

/** Statements grouped by day under "Total de entradas/saídas" headings (Nubank). */
function parseDailyGroups(lines: Line[], dec: Dec): BankStatementParseResult | null {
  const group = /total de (entradas|saidas)/;
  if (!lines.some((l) => group.test(fold(l.text)))) return null;
  const rows: TransactionRow[] = [];
  let paused = false, date = '', dir: Dir | null = null, page = 0, open: number | undefined, close: number | undefined, deb = 0, cred = 0;
  for (const l of lines) {
    const t = fold(l.text);
    const cell = [...l.cells].reverse().find((c) => parseMoney(c.text, dec));
    const m = cell ? parseMoney(cell.text, dec) : null;
    if (m && /^saldo inicial/.test(t)) open ??= signed(m);
    if (m && /^saldo final/.test(t)) close = signed(m);
    if (l.page !== page) { page = l.page; paused = !!dir; }
    const g = t.match(group);
    if (g) {
      const d = leadDate(l.text);
      if (d) date = d.date;
      if (date) { dir = g[1] === 'entradas' ? 'credit' : 'debit'; paused = false; }
      continue;
    }
    if (!dir) continue;
    if (/^tem alguma duvida|^o saldo liquido|^nao nos responsabilizamos/.test(t)) { paused = true; continue; }
    // A day can carry on after the next page's heading.
    if (paused) { if (/valores em r\$/.test(t)) paused = false; continue; }
    const text = l.cells.filter((c) => c !== cell).map((c) => c.text).join(' ').replace(/[\s-]+$/, '');
    if (m) {
      if (dir === 'credit') cred += m.value; else deb += m.value;
      rows.push({ date, description: text || 'Transaction', debit: dir === 'debit' ? m.value.toFixed(2) : '', credit: dir === 'credit' ? m.value.toFixed(2) : '', balance: '' });
    } else if (rows.length) rows[rows.length - 1].description += ' ' + text;
  }
  if (rows.length < 2) return null;
  if (open !== undefined) rows.unshift({ date: '', description: 'Saldo inicial', debit: '', credit: '', balance: open.toFixed(2) });
  if (close !== undefined) rows.push({ date: '', description: 'Saldo final', debit: '', credit: '', balance: close.toFixed(2) });
  return { transactions: rows, failure: null, summary: { totalDebits: round(deb), totalCredits: round(cred), netChange: round(cred - deb), totalRows: rows.length, openingBalance: open, closingBalance: close } };
}

/** Pulls out "Checks" tables printed two or three across and blanks those lines. */
function takeCheckGrid(lines: Line[], dec: Dec): Row[] {
  const out: Row[] = [];
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].text;
    if ((head.match(/che(?:ck|que)/gi) ?? []).length < 2 || (head.match(/amount/gi) ?? []).length < 2 || hasMoney(lines[i], dec)) continue;
    const blank = (k: number) => { lines[k] = { ...lines[k], cells: [], text: '' }; };
    blank(i);
    for (let j = i + 1; j < lines.length && lines[j].page === lines[i].page; j++) {
      const cells = lines[j].cells.flatMap((c) => (parseMoney(c.text, dec) || leadDate(c.text)?.rest === '' ? [c.text] : c.text.split(/\s+/)));
      const got: Row[] = [];
      let date = '', num = '';
      for (const c of cells) {
        const m = parseMoney(c, dec);
        if (m) {
          if (date && num) got.push({ date, desc: [`Check ${num}`], extra: [], amount: m.value, dir: 'debit', sign: -1 });
          date = ''; num = '';
        } else if (leadDate(c)?.rest === '') date = leadDate(c)!.date;
        else if (/^\d{2,8}\*?$/.test(c)) num = c.replace('*', '');
      }
      if (!got.length) { if (j > i + 2 || hasMoney(lines[j], dec)) break; continue; }
      out.push(...got);
      blank(j);
      i = j;
    }
  }
  for (let i = lines.length - 1; i >= 0; i--) if (!lines[i].cells.length) lines.splice(i, 1);
  return out;
}
