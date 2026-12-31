import { normalizeUiLocale, type UiLocale } from '@/lib/locale-ui';

/** Column labels shared by the preview grid and the exported workbook. */
export const BANK_COLUMNS: Record<UiLocale, { sheet: string; date: string; description: string; debit: string; credit: string; balance: string; total: string }> = {
  en: { sheet: 'Bank Statement', date: 'Date', description: 'Description', debit: 'Debit', credit: 'Credit', balance: 'Balance', total: 'Total' },
  pt: { sheet: 'Extrato bancário', date: 'Data', description: 'Descrição', debit: 'Débito', credit: 'Crédito', balance: 'Saldo', total: 'Total' },
  es: { sheet: 'Extracto bancario', date: 'Fecha', description: 'Concepto', debit: 'Cargo', credit: 'Abono', balance: 'Saldo', total: 'Total' },
  fr: { sheet: 'Relevé bancaire', date: 'Date', description: 'Libellé', debit: 'Débit', credit: 'Crédit', balance: 'Solde', total: 'Total' },
  de: { sheet: 'Kontoauszug', date: 'Datum', description: 'Beschreibung', debit: 'Soll', credit: 'Haben', balance: 'Saldo', total: 'Summe' },
  jp: { sheet: '取引明細', date: '日付', description: '内容', debit: '出金', credit: '入金', balance: '残高', total: '合計' },
  it: { sheet: 'Estratto conto', date: 'Data', description: 'Descrizione', debit: 'Addebito', credit: 'Accredito', balance: 'Saldo', total: 'Totale' },
  nl: { sheet: 'Bankafschrift', date: 'Datum', description: 'Omschrijving', debit: 'Af', credit: 'Bij', balance: 'Saldo', total: 'Totaal' },
};

export function getBankColumns(locale?: string | null) {
  return BANK_COLUMNS[normalizeUiLocale(locale)];
}

/** Parses amounts typed as 1,234.56 or 1.234,56 or 1 234,56. */
export function parseEditedAmount(raw: string | undefined | null): number | null {
  if (!raw || !/\d/.test(raw)) return null;
  const negative = /^\s*[-−(]|-\s*$/.test(raw);
  let s = raw.replace(/[^0-9.,]/g, '');
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma > -1) {
    s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(/,/g, '.');
  } else if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

export function normalizeEditedAmount(raw: string): string {
  if (!raw.trim() || Number.isFinite(Number(raw))) return raw;
  const n = parseEditedAmount(raw);
  return n === null ? raw : n.toFixed(2);
}
