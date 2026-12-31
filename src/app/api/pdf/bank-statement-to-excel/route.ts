import { apiError } from '@/lib/api-response';
import { getBankColumns, normalizeEditedAmount } from '@/lib/bank-statement-locale';
import { normalizeUiLocale } from '@/lib/locale-ui';
import { parseBankStatement, parseFailureMessage, type BankStatementParseResult, type TransactionRow } from '@/lib/bank-statement';
import { parseStatementLayout } from '@/lib/bank-statement-layout';
import { completeStatementDates, excelDateColumn, type DateOrder } from '@/lib/bank-statement-dates';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { extractPdfTextItems, itemsToLines, itemsToTableRows } from '@/lib/pdf-text';

const MAX_CUSTOM_TRANSACTIONS = 10000;
const MAX_TRANSACTION_FIELD_CHARS = 500;

function sanitizeCustomTransactions(value: unknown): TransactionRow[] | null {
  if (!Array.isArray(value)) return null;
  if (value.length > MAX_CUSTOM_TRANSACTIONS) return null;
  return value.map((row) => {
    const record = (row ?? {}) as Record<string, unknown>;
    const pick = (key: string) => {
      const raw = record[key];
      if (raw === null || raw === undefined) return '';
      return String(raw).slice(0, MAX_TRANSACTION_FIELD_CHARS);
    };
    return {
      date: pick('date'),
      description: pick('description'),
      debit: normalizeEditedAmount(pick('debit')),
      credit: normalizeEditedAmount(pick('credit')),
      balance: normalizeEditedAmount(pick('balance')),
    } as TransactionRow;
  });
}
import JSZip from 'jszip';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
export const runtime = 'nodejs';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetters(col: number): string {
  let temp = col;
  let letter = '';
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

function scoreParse(rows: TransactionRow[]): number {
  if (rows.length === 0) return -1;
  const directed = rows.filter(row => row.debit || row.credit).length;
  const withBalance = rows.filter(row => row.balance).length;
  return rows.length * 10 + directed * 2 + withBalance;
}

/** True when the rows carry the opening balance through to the closing balance. */
function reconciles(result: BankStatementParseResult): boolean {
  const rows = result.transactions;
  const { openingBalance, closingBalance, netChange = 0, creditCard } = result.summary ?? {};
  const move = (r: TransactionRow) => (Number(r.credit) || 0) - (Number(r.debit) || 0);
  let running: number | undefined;
  let checked = 0;
  for (const r of rows) {
    if (running !== undefined) running += move(r);
    if (!r.balance) continue;
    if (running !== undefined) {
      if (Math.abs(running - Number(r.balance)) > 0.015) return false;
      checked++;
    }
    running = Number(r.balance);
  }
  if (openingBalance !== undefined && closingBalance !== undefined) {
    return Math.abs(openingBalance + (creditCard ? -netChange : netChange) - closingBalance) <= 0.015;
  }
  return checked >= 2;
}

/** Accounting imports reject balance-only rows, which carry no amount. */
function movementRows(rows: TransactionRow[]): TransactionRow[] {
  const moving = rows.filter((r) => Number(r.debit) > 0 || Number(r.credit) > 0);
  return moving.length ? moving : rows;
}

async function buildFinancialXlsx(rows: TransactionRow[], locale = 'en', dateOrder?: DateOrder): Promise<Buffer> {
  const cols = getBankColumns(locale);
  const dates = excelDateColumn(rows.map((r) => r.date), dateOrder, locale);
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(cols.sheet)}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`
  );

  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="${escapeXml(dates.format)}"/></numFmts>
  <fonts count="3">
    <font><name val="Calibri"/><sz val="11"/></font>
    <font><b/><name val="Calibri"/><sz val="11"/><color rgb="FFFFFFFF"/></font>
    <font><b/><name val="Calibri"/><sz val="11"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left/><right/><top style="thin"><color auto="1"/></top><bottom style="double"><color auto="1"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf/></cellStyleXfs>
  <cellXfs count="6">
    <xf fontId="0" fillId="0" borderId="0"/>
    <xf fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/>
    <xf fontId="0" fillId="0" borderId="0" numFmtId="164" applyNumberFormat="1"/>
    <xf fontId="2" fillId="0" borderId="1" applyFont="1" applyBorder="1"/>
    <xf fontId="2" fillId="0" borderId="1" numFmtId="164" applyFont="1" applyNumberFormat="1" applyBorder="1"/>
    <xf fontId="0" fillId="0" borderId="0" numFmtId="165" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`
  );

  const headers = locale === 'en'
    ? ['Date', 'Description', 'Withdrawals (Debit)', 'Deposits (Credit)', 'Ending Balance']
    : [cols.date, cols.description, cols.debit, cols.credit, cols.balance];
  let sheetDataXml = '<row r="1" ht="26" customHeight="1">';
  for (let c = 0; c < headers.length; c++) {
    const cellRef = `${colIndexToLetters(c)}1`;
    sheetDataXml += `<c r="${cellRef}" s="1" t="inlineStr"><is><t>${escapeXml(headers[c])}</t></is></c>`;
  }
  sheetDataXml += '</row>';

  let sumDebits = 0;
  let sumCredits = 0;

  for (let r = 0; r < rows.length; r++) {
    const rowNum = r + 2;
    const item = rows[r];
    const vals = [item.date, item.description, item.debit, item.credit, item.balance];

    if (item.debit && Number.isFinite(Number(item.debit))) sumDebits += Number(item.debit);
    if (item.credit && Number.isFinite(Number(item.credit))) sumCredits += Number(item.credit);

    let rowXml = `<row r="${rowNum}">`;
    for (let c = 0; c < vals.length; c++) {
      const cellRef = `${colIndexToLetters(c)}${rowNum}`;
      const rawVal = vals[c] || '';
      const isNum = c >= 2 && Number.isFinite(Number(rawVal)) && rawVal.trim() !== '';

      const serial = c === 0 ? dates.serials[r] : null;
      if (serial !== null && serial !== undefined) {
        rowXml += `<c r="${cellRef}" s="5"><v>${serial}</v></c>`;
      } else if (isNum) {
        rowXml += `<c r="${cellRef}" s="2"><v>${rawVal.trim()}</v></c>`;
      } else {
        rowXml += `<c r="${cellRef}" t="inlineStr"><is><t>${escapeXml(rawVal)}</t></is></c>`;
      }
    }
    rowXml += '</row>';
    sheetDataXml += rowXml;
  }

  // Add summary total row if transactions exist
  if (rows.length > 0) {
    const totalRowNum = rows.length + 2;
    const lastDataRow = rows.length + 1;
    sheetDataXml += `<row r="${totalRowNum}" ht="20" customHeight="1">
      <c r="A${totalRowNum}" s="3" t="inlineStr"><is><t></t></is></c>
      <c r="B${totalRowNum}" s="3" t="inlineStr"><is><t>${escapeXml(cols.total)}</t></is></c>
      <c r="C${totalRowNum}" s="4"><f>SUM(C2:C${lastDataRow})</f><v>${sumDebits.toFixed(2)}</v></c>
      <c r="D${totalRowNum}" s="4"><f>SUM(D2:D${lastDataRow})</f><v>${sumCredits.toFixed(2)}</v></c>
      <c r="E${totalRowNum}" s="3" t="inlineStr"><is><t></t></is></c>
    </row>`;
  }

  const lastRow = Math.max(2, rows.length + 1);
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <cols>
    <col min="1" max="1" width="14" customWidth="1"/>
    <col min="2" max="2" width="46" customWidth="1"/>
    <col min="3" max="3" width="22" customWidth="1"/>
    <col min="4" max="4" width="22" customWidth="1"/>
    <col min="5" max="5" width="22" customWidth="1"/>
  </cols>
  <sheetData>
    ${sheetDataXml}
  </sheetData>
  <autoFilter ref="A1:E${lastRow}"/>
</worksheet>`;

  zip.file('xl/worksheets/sheet1.xml', sheetXml);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const format = (formData.get('format') as string) || 'xlsx';
    const customRowsJson = formData.get('transactions') as string | null;
    const locale = normalizeUiLocale(String(formData.get('locale') ?? ''));

    let transactions: TransactionRow[] = [];
    let summary: import('@/lib/bank-statement').StatementSummary | undefined;
    const tool = String(formData.get('tool') ?? '').slice(0, 80);
    const sentOrder = formData.get('dateOrder');
    let dateOrder: DateOrder | undefined = sentOrder === 'dmy' || sentOrder === 'mdy' ? sentOrder : undefined;
    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'bank-statement';

    // If client supplied edited transactions for download
    if (customRowsJson) {
      if (customRowsJson.length > 5_000_000) {
        return apiError('Edited transactions are too large (5MB max).', 413);
      }
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(customRowsJson);
      } catch {
        return apiError('Edited transactions are not valid JSON. Re-apply your edits and try again.', 400);
      }
      const sanitized = sanitizeCustomTransactions(parsed);
      // Never silently discard user edits: malformed or oversized rows are a
      // client error (400/413), not a signal to re-parse the PDF.
      if (!sanitized) {
        return apiError('Edited transactions are invalid or exceed the row limit. Re-apply your edits and try again.', 400);
      }
      transactions = sanitized;
      if (transactions.length > MAX_CUSTOM_TRANSACTIONS) {
        return apiError(`Too many transactions (${transactions.length}). Maximum ${MAX_CUSTOM_TRANSACTIONS} rows.`, 413);
      }
      if (transactions.length === 0) {
        return apiError('Edited transactions are empty. Add at least one row.', 400);
      }
    }

    // Parse PDF if no custom transactions provided
    if (transactions.length === 0) {
      const opened = await openEditablePdf(file);
      if (!opened.ok) return opened.response;
      const { buffer } = opened;

      const items = await extractPdfTextItems(buffer);

      // Detect scanned (image-only) PDF
      if (items.length === 0 || items.every(item => !item.str.trim())) {
        return NextResponse.json(
          {
            error: 'No selectable text found. This document appears to be a scanned PDF. Please use our OCR tool to extract text, or upload a digital PDF statement.',
            failure: 'scanned_pdf',
            isScannedPdf: true,
          },
          { status: 422, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      let layoutParsed: BankStatementParseResult | null = null;
      try {
        layoutParsed = parseStatementLayout(items);
      } catch (error) {
        console.error('Bank statement layout parse failed:', error);
      }
      let parsed = layoutParsed;
      if (!parsed || !reconciles(parsed)) {
        const tableLines = itemsToTableRows(items).map(row => row.join('\t'));
        const plainLines = itemsToLines(items);
        const tableParsed = parseBankStatement(tableLines);
        const lineParsed = parseBankStatement(plainLines);

        const legacy = scoreParse(tableParsed.transactions) >= scoreParse(lineParsed.transactions)
          ? tableParsed
          : lineParsed;
        const count = (r: BankStatementParseResult) => r.transactions.filter((t) => t.debit || t.credit).length;
        // Trust the layout reading unless it clearly missed most of the statement.
        const moving = legacy.transactions.filter((t) => t.debit || t.credit);
        const hasBalances = moving.filter((t) => t.balance).length > moving.length * 0.8;
        if (!parsed || (reconciles(legacy) && count(legacy) >= count(parsed)) || (hasBalances && count(legacy) > count(parsed) * 2 + 2)) {
          parsed = legacy;
        }
      }

      transactions = parsed.transactions;
      summary = parsed.summary;
      if (transactions.length) {
        try {
          const completed = completeStatementDates(transactions, itemsToLines(items), tool, locale);
          transactions = completed.rows;
          dateOrder = completed.context.order;
        } catch (error) {
          console.error('Bank statement date inference failed:', error);
        }
      }

      if (transactions.length === 0) {
        const failureCode = parsed.failure;
        return NextResponse.json(
          {
            error: parseFailureMessage(failureCode),
            failure: failureCode,
            isScannedPdf: failureCode === 'empty' || failureCode === 'scanned_pdf',
          },
          { status: 422, headers: { 'Cache-Control': 'no-store' } }
        );
      }
    }

    if (format === 'json') {
      return NextResponse.json(
        {
          transactions,
          totalRows: transactions.length,
          summary,
          dateOrder,
          fileName: `${sanitizeDownloadFileName(baseName)}.xlsx`,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (format === 'quickbooks' || format === 'quickbooks-3col' || format === 'wave') {
      const qbHeader = 'Date,Description,Amount\n';
      const qbBody = movementRows(transactions)
        .map(t => {
          const dateStr = (t.date || '').replace(/"/g, '""');
          const descStr = (t.description || '').replace(/"/g, '""');
          let amount = '0.00';
          if (t.credit && Number(t.credit) > 0) {
            amount = Number(t.credit).toFixed(2);
          } else if (t.debit && Number(t.debit) > 0) {
            amount = (-Math.abs(Number(t.debit))).toFixed(2);
          }
          return `"${dateStr}","${descStr}",${amount}`;
        })
        .join('\n');

      const tag = format === 'wave' ? 'wave' : 'quickbooks-3col';
      return new NextResponse(qbHeader + qbBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(baseName)}-${tag}.csv"`,
          'Cache-Control': 'no-store, max-age=0',
        },
      });
    }

    if (format === 'quickbooks-4col') {
      const qb4Header = 'Date,Description,Credit,Debit\n';
      const qb4Body = movementRows(transactions)
        .map(t => {
          const dateStr = (t.date || '').replace(/"/g, '""');
          const descStr = (t.description || '').replace(/"/g, '""');
          const credit = t.credit && Number(t.credit) > 0 ? Number(t.credit).toFixed(2) : '';
          const debit = t.debit && Number(t.debit) > 0 ? Number(t.debit).toFixed(2) : '';
          return `"${dateStr}","${descStr}",${credit},${debit}`;
        })
        .join('\n');

      return new NextResponse(qb4Header + qb4Body, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(baseName)}-quickbooks-4col.csv"`,
          'Cache-Control': 'no-store, max-age=0',
        },
      });
    }

    if (format === 'xero') {
      const xeroHeader = '*Date,*Amount,Payee,Description\n';
      const xeroBody = movementRows(transactions)
        .map(t => {
          const dateStr = (t.date || '').replace(/"/g, '""');
          const descStr = (t.description || '').replace(/"/g, '""');
          const payee = descStr.split(/\s{2,}|\s-\s/)[0]?.slice(0, 60) || descStr.slice(0, 60);
          let amount = '0.00';
          if (t.credit && Number(t.credit) > 0) {
            amount = Number(t.credit).toFixed(2);
          } else if (t.debit && Number(t.debit) > 0) {
            amount = (-Math.abs(Number(t.debit))).toFixed(2);
          }
          return `"${dateStr}",${amount},"${payee}","${descStr}"`;
        })
        .join('\n');

      return new NextResponse(xeroHeader + xeroBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(baseName)}-xero.csv"`,
          'Cache-Control': 'no-store, max-age=0',
        },
      });
    }

    if (format === 'tally') {
      const tallyHeader = 'Date,Particulars,Voucher Type,Debit Amount,Credit Amount,Balance\n';
      const tallyBody = movementRows(transactions)
        .map(t => {
          const dateStr = (t.date || '').replace(/"/g, '""');
          const descStr = (t.description || '').replace(/"/g, '""');
          const vchType = t.credit && Number(t.credit) > 0 ? 'Receipt' : 'Payment';
          return `"${dateStr}","${descStr}","${vchType}","${t.debit || ''}","${t.credit || ''}","${t.balance || ''}"`;
        })
        .join('\n');

      return new NextResponse(tallyHeader + tallyBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(baseName)}-tally.csv"`,
          'Cache-Control': 'no-store, max-age=0',
        },
      });
    }

    if (format === 'csv') {
      const cols = getBankColumns(locale);
      const csvHeader = locale === 'en'
        ? 'Date,Description,Withdrawal (Debit),Deposit (Credit),Balance\n'
        : `\uFEFF${[cols.date, cols.description, cols.debit, cols.credit, cols.balance].join(',')}\n`;
      const csvBody = transactions
        .map(
          t =>
            `"${(t.date || '').replace(/"/g, '""')}","${(t.description || '').replace(/"/g, '""')}","${t.debit || ''}","${t.credit || ''}","${t.balance || ''}"`
        )
        .join('\n');

      return new NextResponse(csvHeader + csvBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(baseName)}.csv"`,
          'Cache-Control': 'no-store, max-age=0',
        },
      });
    }

    const xlsxBuffer = await buildFinancialXlsx(transactions, locale, dateOrder);
    const fileName = `${sanitizeDownloadFileName(baseName)}.xlsx`;

    return new NextResponse(new Uint8Array(xlsxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error) {
    console.error('Bank statement to Excel error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to convert bank statement to Excel'),
      pdfTextErrorStatus(error),
    );
  }
}

