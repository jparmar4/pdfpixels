/**
 * Parses amounts as people type them: "1,250.50", "1.250,50", "12,50", "$40".
 * A lone comma followed by exactly three digits is read as a thousands separator.
 */
export function parseAmount(value: string): number {
  let s = value.replace(/[^0-9.,-]/g, '');
  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (comma >= 0) {
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.').replace(/,/g, '');
  } else if (/^-?[1-9]\d{0,2}(\.\d{3}){2,}$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

export function roundMoney(amount: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round((amount + Math.sign(amount) * Number.EPSILON * Math.max(1, Math.abs(amount))) * f) / f;
}

/** Totals from rounded line amounts. The discount reduces the taxable amount. */
export function invoiceTotals(lines: number[], taxPercent: number, discount: number, decimals: number) {
  const subtotal = roundMoney(lines.reduce((sum, l) => sum + roundMoney(l, decimals), 0), decimals);
  const discountAmount = roundMoney(Math.max(0, discount), decimals);
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = roundMoney(((discountAmount > 0 ? taxable : subtotal) * taxPercent) / 100, decimals);
  const total = roundMoney(subtotal - discountAmount + taxAmount, decimals);
  return { subtotal, taxPercent, taxAmount, discountAmount, total };
}
