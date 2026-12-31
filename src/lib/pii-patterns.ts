export type PiiCategory =
  | 'ssn'
  | 'ein'
  | 'card'
  | 'phone'
  | 'email'
  | 'iban'
  | 'aadhaar'
  | 'pan'
  | 'nationalId'
  | 'custom';

export interface PiiPatternSpec {
  type: PiiCategory;
  label: string;
  regex: RegExp;
}

/**
 * Shared Tier-1 & international regex rules used by both client-side and server-side
 * PDF redaction scanners. Note: avoid matching SSN inside EIN (XX-XXXXXXX vs XXX-XX-XXXX)
 * and restrict Card numbers to 13-19 digits with optional groups.
 */
export const PII_PATTERN_SPECS: PiiPatternSpec[] = [
  {
    type: 'ssn',
    label: 'US SSN',
    regex: /\b(?!000|666|9\d{2})\d{3}[-\s](?!00)\d{2}[-\s](?!0000)\d{4}\b/g,
  },
  {
    type: 'ein',
    label: 'US EIN / Tax ID',
    regex: /\b\d{2}-\d{7}\b/g,
  },
  {
    type: 'card',
    label: 'Credit / Debit Card',
    regex: /\b(?:\d[ -]?){13,18}\d\b/g,
  },
  {
    type: 'email',
    label: 'Email Address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: 'phone',
    label: 'Phone Number',
    regex: /(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g,
  },
  {
    type: 'iban',
    label: 'IBAN',
    regex: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/g,
  },
  {
    type: 'aadhaar',
    label: 'Aadhaar',
    regex: /\b\d{4}\s\d{4}\s\d{4}\b/g,
  },
  {
    type: 'pan',
    label: 'PAN',
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  },
];

/**
 * International formats added by the browser scanner: CPF/CNPJ (Brazil),
 * DNI/NIE (Spain), codice fiscale (Italy), NIR (France) and common
 * European, Brazilian and Japanese phone layouts.
 */
export const INTL_PII_PATTERN_SPECS: PiiPatternSpec[] = [
  { type: 'nationalId', label: 'CPF', regex: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g },
  { type: 'nationalId', label: 'CNPJ', regex: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g },
  { type: 'nationalId', label: 'DNI/NIE', regex: /\b(?:\d{8}|[XYZ]-?\d{7})-?[A-HJ-NP-TV-Z]\b/g },
  { type: 'nationalId', label: 'Codice fiscale', regex: /\b[A-Z]{6}\d{2}[A-EHLMPR-T]\d{2}[A-Z]\d{3}[A-Z]\b/g },
  { type: 'nationalId', label: 'NIR', regex: /\b[12] ?\d{2} ?(?:0[1-9]|1[0-2]) ?\d{2} ?\d{3} ?\d{3} ?\d{2}\b/g },
  { type: 'phone', label: 'Phone Number', regex: /\+\d{1,3}[ .-]?(?:\(0?\d{1,4}\)[ .-]?)?\d{1,5}(?:[ .-]?\d{2,5}){1,4}\b/g },
  { type: 'phone', label: 'Phone Number', regex: /\(\d{2}\) ?9?\d{4}-?\d{4}\b/g },
  { type: 'phone', label: 'Phone Number', regex: /\b0\d{1,4}[-/ ]\d{2,4}[- ]?\d{3,8}\b/g },
  { type: 'phone', label: 'Phone Number', regex: /\b0[1-9](?:[ .]\d{2}){4}\b/g },
  { type: 'phone', label: 'Phone Number', regex: /\b[6-9]\d{2} \d{2,3} \d{2,3}(?: \d{2})?\b/g },
];

export type PiiSummary = Record<PiiCategory, number> & { total: number };

export function createEmptyPiiSummary(): PiiSummary {
  return {
    ssn: 0,
    ein: 0,
    card: 0,
    phone: 0,
    email: 0,
    iban: 0,
    aadhaar: 0,
    pan: 0,
    nationalId: 0,
    custom: 0,
    total: 0,
  };
}

/** Case-insensitive matchers for user-entered, comma-separated search terms. */
export function customTermSpecs(input: string, wholeWord = false): PiiPatternSpec[] {
  return Array.from(new Set(input.split(/[,;\n、，]/).map((s) => s.trim()).filter(Boolean)))
    .sort((a, b) => b.length - a.length)
    .slice(0, 50)
    .map((term) => {
      const body = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      const edge = '[\\p{L}\\p{N}_]';
      return { type: 'custom' as const, label: term, regex: new RegExp(wholeWord ? `(^|[^${edge.slice(1, -1)}])(${body})(?!${edge})` : body, 'giu') };
    });
}

/** Specific formats first so they name a merged match. */
export function orderedPiiPatterns(enabled?: PiiCategory[]): PiiPatternSpec[] {
  const allowed = enabled ? new Set(enabled) : null;
  const rank = (type: PiiCategory) => (type === 'iban' ? 0 : type === 'nationalId' ? 1 : type === 'phone' ? 3 : 2);
  return [...INTL_PII_PATTERN_SPECS, ...PII_PATTERN_SPECS]
    .filter((s) => !allowed || allowed.has(s.type))
    .sort((a, b) => rank(a.type) - rank(b.type));
}

export interface PiiSpan { from: number; to: number; type: PiiCategory }

/**
 * Finds every match on a line. Overlapping matches become their union, so a
 * later match that extends further is never left exposed.
 */
export function findPiiSpans(text: string, patterns: PiiPatternSpec[]): PiiSpan[] {
  const found: Array<PiiSpan & { order: number }> = [];
  for (const pattern of patterns) {
    pattern.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.regex.exec(text)) !== null) {
      const lead = match[2] !== undefined ? match[1].length : 0;
      const value = (match[2] ?? match[0]).trim();
      if (!value) {
        pattern.regex.lastIndex = match.index + 1;
        continue;
      }
      const from = match.index + lead + match[0].slice(lead).indexOf(value);
      const to = from + value.length;
      // Custom terms can overlap themselves ("ab ab" in "ab ab ab").
      if (pattern.type === 'custom') pattern.regex.lastIndex = from + ((text.codePointAt(from) ?? 0) > 0xffff ? 2 : 1);
      else if (lead) pattern.regex.lastIndex = to;
      if (pattern.type === 'ssn' && /^\d{2}-\d{7}$/.test(value)) continue;
      if (pattern.type === 'phone' && value.replace(/\D/g, '').length < 9) continue;
      found.push({ from, to, type: pattern.type, order: found.length });
    }
  }
  found.sort((a, b) => a.from - b.from || a.order - b.order);
  const merged: typeof found = [];
  for (const span of found) {
    const last = merged[merged.length - 1];
    if (last && span.from < last.to) {
      last.to = Math.max(last.to, span.to);
      if (span.order < last.order) {
        last.type = span.type;
        last.order = span.order;
      }
    } else merged.push({ ...span });
  }
  return merged.map(({ from, to, type }) => ({ from, to, type }));
}

interface RedactionBox { pageNumber: number; x: number; y: number; width: number; height: number }

/**
 * Adds newly detected boxes without losing coverage. Boxes already covered are
 * skipped and overlaps on the same line are merged into one box.
 */
export function mergeRedactionBoxes<T extends RedactionBox>(existing: T[], incoming: T[]): T[] {
  const result = [...existing];
  const right = (b: T) => b.x + b.width;
  const bottom = (b: T) => b.y + b.height;
  const contains = (a: T, b: T) => a.x <= b.x && a.y <= b.y && right(a) >= right(b) && bottom(a) >= bottom(b);
  for (const box of incoming) {
    if (result.some((e) => e.pageNumber === box.pageNumber && contains(e, box))) continue;
    let next = box;
    for (let i = 0; i < result.length; i += 1) {
      const e = result[i];
      if (e.pageNumber !== next.pageNumber) continue;
      const overlapX = Math.min(right(e), right(next)) - Math.max(e.x, next.x);
      const overlapY = Math.min(bottom(e), bottom(next)) - Math.max(e.y, next.y);
      const sameLine = overlapX > 0 && overlapY >= Math.max(e.height, next.height) * 0.6;
      if (!sameLine && !contains(next, e)) continue;
      const x = Math.min(e.x, next.x);
      const y = Math.min(e.y, next.y);
      next = { ...e, x, y, width: Math.max(right(e), right(next)) - x, height: Math.max(bottom(e), bottom(next)) - y };
      result.splice(i, 1);
      i = -1;
    }
    result.push(next);
  }
  return result;
}
