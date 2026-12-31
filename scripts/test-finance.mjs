// Tests for bank statement extraction and OFX parsing: node scripts/test-finance.mjs
import { registerHooks } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { NextRequest } from 'next/server.js';

const root = path.resolve(import.meta.dirname, '..');
registerHooks({
  resolve(specifier, context, next) {
    let target;
    if (specifier.startsWith('@/')) target = path.join(root, 'src', specifier.slice(2));
    else if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) target = fileURLToPath(new URL(specifier, context.parentURL));
    if (target && existsSync(target + '.ts')) return { url: pathToFileURL(target + '.ts').href, shortCircuit: true };
    if (specifier === 'next/server') return next('next/server.js', context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith('.ts') && !url.includes('node_modules')) return {
      format: 'module', shortCircuit: true,
      source: ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
    };
    return next(url, context);
  },
});

const { POST } = await import('../src/app/api/pdf/bank-statement-to-excel/route.ts');

/** pages: arrays of lines; a line is a string or [[x, text], ...]. Negative x right-aligns. */
async function pdf(pages) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const lines of pages) {
    const page = doc.addPage([640, 800]);
    let y = 760;
    for (const line of lines) {
      if (line === null) { y -= 10; continue; }
      for (const [x, text] of typeof line === 'string' ? [[30, line]] : line) {
        const left = x < 0 ? -x - font.widthOfTextAtSize(text, 8) : x;
        page.drawText(text, { x: left, y, size: 8, font });
      }
      y -= 12;
    }
  }
  return doc.save();
}
async function call(bytes, format = 'json') {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: 'application/pdf' }), 'statement.pdf');
  form.append('format', format);
  const res = await POST(new NextRequest('http://localhost/api/pdf/bank-statement-to-excel', { method: 'POST', body: form }));
  assert.equal(res.status, 200);
  return format === 'json' ? res.json() : res.text();
}
const moves = (r) => r.transactions.filter((t) => t.debit || t.credit).map((t) => (t.credit ? Number(t.credit) : -Number(t.debit)));
const descs = (r) => r.transactions.filter((t) => t.debit || t.credit).map((t) => t.description);

// HDFC: tight columns, reference numbers, wrapped narration, summary grid.
{
  const head = [[30, 'Date'], [68, 'Narration'], [260, 'Chq./Ref.No.'], [335, 'Value Dt'], [-450, 'Withdrawal Amt.'], [-530, 'Deposit Amt.'], [-610, 'Closing Balance']];
  const row = (d, n, ref, w, c, b) => [[30, d], [68, n], [260, ref], [335, d], ...(w ? [[-450, w]] : [[-530, c]]), [-610, b]];
  const bytes = await pdf([
    ['HDFC BANK', 'From : 01/11/2026 To : 30/11/2026', null, head, null,
      row('02/11/26', 'UPI-SWIGGY-SWIGGY@ICICI', '0000630612345000', '450.00', '', '84,982.17'), [[68, '630612345678-FOOD ORDER']], null,
      row('03/11/26', 'NEFT CR-ACME TECHNOLOGIES', '0000630612345037', '', '1,25,000.00', '2,09,982.17'), [[68, 'PVT LTD-NOV SALARY']], null, 'Page No .: 1'],
    ['HDFC BANK', null, head, null,
      row('04/11/26', 'ACH D- BAJAJ FINANCE', '0000630612345074', '18,500.50', '', '1,91,481.67'), null, null,
      'STATEMENT SUMMARY :-', [[40, 'Opening Balance'], [150, 'Dr Count'], [210, 'Cr Count'], [270, 'Debits'], [370, 'Credits'], [490, 'Closing Bal']],
      [[40, '85,432.17'], [150, '2'], [210, '1'], [270, '18,950.50'], [370, '1,25,000.00'], [490, '1,91,481.67']]],
  ]);
  const r = await call(bytes);
  assert.deepEqual(moves(r), [-450, 125000, -18500.5]);
  assert.equal(descs(r)[0], 'UPI-SWIGGY-SWIGGY@ICICI 630612345678-FOOD ORDER 0000630612345000');
  assert.equal(r.summary.openingBalance, 85432.17);
  assert.equal(r.summary.closingBalance, 191481.67);
  const csv = (await call(bytes, 'quickbooks-3col')).trim().split('\n');
  assert.equal(csv.length, 4, 'QuickBooks export leaves out balance-only rows');
  assert.match(csv[1], /,-450\.00$/);
}

// Bank of America: dated summary lines, sections, daily ledger grid.
{
  const head = [[40, 'Date'], [110, 'Description'], [-570, 'Amount']];
  const row = (d, t, a) => [[40, d], [110, t], [-570, a]];
  const r = await call(await pdf([[
    'for November 1, 2026 to November 30, 2026', 'Account summary',
    [[40, 'Beginning balance on November 1, 2026'], [-330, '$1,000.00']],
    [[40, 'Deposits and other additions'], [-330, '3,490.50']],
    [[40, 'Ending balance on November 30, 2026'], [-330, '$4,390.50']], null,
    'Deposits and other additions', head, null,
    row('11/02/26', 'Acme Corp Payroll PPD ID: 9111111101', '3,250.00'),
    row('11/05/26', 'Zelle From Sarah Lee Bacx7Y8Z9', '240.50'),
    [[40, 'Total deposits and other additions'], [-570, '$3,490.50']], null,
    'Other subtractions', head, null,
    row('11/06/26', 'Landlord LLC', '-100.00'), [[110, 'WEB ID: 12345']],
    [[40, 'Total other subtractions'], [-570, '-$100.00']], null,
    'Daily ledger balances', [[40, 'Date'], [-190, 'Balance ($)'], [220, 'Date'], [-370, 'Balance ($)']],
    [[40, '11/02'], [-190, '4,250.00'], [220, '11/05'], [-370, '4,490.50']],
  ]]));
  assert.deepEqual(moves(r), [3250, 240.5, -100]);
  assert.equal(descs(r)[2], 'Landlord LLC WEB ID: 12345');
  assert.equal(r.summary.closingBalance, 4390.5);
}

// Wells Fargo: two-line header, credit before debit, end-of-day balances.
{
  const r = await call(await pdf([[
    [[36, 'Beginning balance on 11/1'], [-330, '$500.00']], [[36, 'Ending balance on 11/30'], [-330, '$451.37']], null,
    [[-410, 'Deposits/'], [-490, 'Withdrawals/'], [-575, 'Ending daily']],
    [[36, 'Date'], [130, 'Description'], [-410, 'Additions'], [-490, 'Subtractions'], [-575, 'balance']], null,
    [[36, '11/3'], [130, 'Coffee'], [-490, '50.00']],
    [[36, '11/3'], [130, 'Interest Payment'], [-410, '1.37'], [-575, '451.37']], null,
    [[130, 'Totals'], [-410, '$1.37'], [-490, '$50.00']],
  ]]));
  assert.deepEqual(moves(r), [-50, 1.37]);
}

// HSBC: date once per day, amount on the last line.
{
  const r = await call(await pdf([[
    [[36, 'Date'], [100, 'Payment type and details'], [-400, '£ Paid out'], [-480, '£ Paid in'], [-560, '£ Balance']], null,
    [[36, '01 Nov 26'], [135, 'BALANCE BROUGHT FORWARD'], [-560, '1,000.00']], null,
    [[36, '02 Nov 26'], [100, 'CR'], [135, 'ACME UK LTD']], [[135, 'SALARY NOV'], [-480, '2,850.00']], null,
    [[100, 'DD'], [135, 'J SMITH LETTINGS']], [[135, 'RENT NOVEMBER'], [-400, '950.00'], [-560, '2,900.00']], null,
    [[36, '04 Nov 26'], [100, 'VIS'], [135, 'TESCO STORES'], [-400, '64.37'], [-560, '2,835.63']], null,
    [[36, '30 Nov 26'], [135, 'BALANCE CARRIED FORWARD'], [-560, '2,835.63']],
  ]]));
  assert.deepEqual(moves(r), [2850, -950, -64.37]);
  assert.equal(r.transactions[2].date, '02 Nov 26');
  assert.match(descs(r)[1], /J SMITH LETTINGS RENT NOVEMBER/);
}

// Credit card without column headings.
{
  const row = (d, t, a) => [[40, d], [110, t], [-570, a]];
  const r = await call(await pdf([[
    [[40, 'Previous Balance'], [-330, '$500.00']], [[40, 'New Balance'], [-330, '$180.00']], [[40, 'Minimum Payment Due'], [-330, '$40.00']], null,
    'Payments and Credits', row('11/02/26', 'AUTOPAY PAYMENT - THANK YOU', '-$500.00'), null,
    'New Charges', row('11/03/26', 'TRADER JOES', '$80.00'), [[110, 'SAN FRANCISCO CA']], row('11/05/26', 'REFUND DEPOT', '$100.00'),
  ]]));
  assert.deepEqual(moves(r), [500, -80, -100]);
  assert.equal(r.summary.creditCard, true);
  assert.equal(r.summary.closingBalance, 180);
}

// Newest first with an overdrawn balance comes out oldest first, sign kept.
{
  const row = (d, t, a, b) => [[36, d], [110, t], [-460, a], [-560, b]];
  const r = await call(await pdf([[
    [[36, 'Date'], [110, 'Description'], [-460, '(GBP) Amount'], [-560, '(GBP) Balance']], null,
    row('20/11/2026', 'Costa', '-10.00', '140.00'), row('10/11/2026', 'Acme Ltd', '300.00', '150.00'), row('02/11/2026', 'Tesco', '-50.00', '-150.00'),
  ]]));
  assert.deepEqual(moves(r), [-50, 300, -10]);
  assert.equal(r.transactions[0].balance, '-150.00');
}

// Sparkasse: decimal comma and Kontostand lines.
{
  const r = await call(await pdf([[
    [[36, 'Datum'], [110, 'Erläuterung'], [-560, 'Betrag EUR']], null,
    [[110, 'Kontostand am 30.10.2026, Auszug Nr. 10'], [-560, '2.150,30']], null,
    [[36, '02.11.2026'], [110, 'Dauerauftrag'], [-560, '-980,00']], [[110, 'Miete Wohnung 4B']], null,
    [[36, '03.11.2026'], [110, 'Überweisung'], [-560, '1.200,00']], null,
    [[110, 'Kontostand am 30.11.2026 um 20:04 Uhr'], [-560, '2.370,30']],
  ]]));
  assert.deepEqual(moves(r), [-980, 1200]);
  assert.equal(descs(r)[0], 'Dauerauftrag Miete Wohnung 4B');
  assert.equal(r.summary.openingBalance, 2150.3);
  assert.equal(r.summary.closingBalance, 2370.3);
}

// Checks printed two across.
{
  const r = await call(await pdf([[
    'Deposits and other additions', [[40, 'Date'], [110, 'Description'], [-570, 'Amount']], null,
    [[40, '11/02/26'], [110, 'Acme'], [-570, '900.00']], [[40, 'Total deposits and other additions'], [-570, '$900.00']], null,
    'Checks', [[40, 'Date'], [100, 'Check #'], [-280, 'Amount'], [320, 'Date'], [380, 'Check #'], [-570, 'Amount']],
    [[40, '11/03/26'], [100, '1041'], [-280, '-100.00'], [320, '11/04/26'], [380, '1042'], [-570, '-200.00']],
  ]]));
  assert.deepEqual(moves(r), [900, -100, -200]);
}

// Existing fixtures from test-recent-tools keep working.
{
  const xs = [40, 140, 430, 550, 660];
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([842, 595]);
  [['Datum', 'Omschrijving', 'Debet', 'Credit', 'Saldo'], ['02.01.2026', 'SUPERMARKT ALBERT HEIJN 2345', '45,50', '', '1.954,50'], ['03.01.2026', 'SALARIS JANUARI', '', '3.200,00', '5.154,50']]
    .forEach((r, i) => r.forEach((c, j) => page.drawText(c, { x: xs[j], y: 540 - i * 22, size: 10, font })));
  const r = await call(await doc.save());
  assert.deepEqual(r.transactions, [
    { date: '02.01.2026', description: 'SUPERMARKT ALBERT HEIJN 2345', debit: '45.50', credit: '', balance: '1954.50' },
    { date: '03.01.2026', description: 'SALARIS JANUARI', debit: '', credit: '3200.00', balance: '5154.50' },
  ]);
}

// OFX: decimal commas, Windows-1252, numeric entities, check numbers, formulas.
{
  const { parseOfxQboQfx, formatOfxCsv, decodeOfxBytes } = await import('../src/lib/ofx-qbo-parser.ts');
  const trn = (amt, extra) => `<STMTTRN>\n<TRNTYPE>CHECK\n<DTPOSTED>20261102\n<TRNAMT>${amt}\n<FITID>1\n${extra}</STMTTRN>\n`;
  const src = `<OFX><BANKTRANLIST>${trn('-150,75', '<NAME>Café &#38; Co\n')}${trn('2.500,00', '<CHECKNUM>1042\n')}${trn('-1,200.50', '<NAME>=1+1\n')}${trn('-.75', '<NAME>Fee\n')}</BANKTRANLIST><LEDGERBAL><BALAMT>3349,25\n</LEDGERBAL></OFX>`;
  const parsed = parseOfxQboQfx(decodeOfxBytes(Buffer.from(src, 'latin1')));
  assert.deepEqual(parsed.transactions.map((t) => t.amount), [-150.75, 2500, -1200.5, -0.75]);
  assert.equal(parsed.ledgerBalance, 3349.25);
  assert.equal(parsed.transactions[0].name, 'Café & Co');
  assert.equal(parsed.transactions[1].name, 'CHECK 1042');
  assert.match(formatOfxCsv(parsed, 'quickbooks-3col'), /"'=1\+1"/);
}

// Contract workflow fills only the client's name field.
{
  const { pickPartyFields } = await import('../src/lib/workflow-runner-engine.ts');
  const pick = (names) => pickPartyFields(names, (n) => n);
  assert.deepEqual(pick(['client_name', 'freelancer_name', 'project_name', 'client_address']), ['client_name']);
  assert.deepEqual(pick(['ContractorName', 'ClientName', 'ClientEmail']), ['ClientName']);
  assert.deepEqual(pick(['Full Name', 'Date']), ['Full Name']);
}

// Years for dates printed without one.
{
  const { completeStatementDates, excelDateColumn, withExcelDates } = await import('../src/lib/bank-statement-dates.ts');
  const fill = (dates, lines, tool) => completeStatementDates(dates.map((date) => ({ date })), lines, tool).rows.map((r) => r.date);
  assert.deepEqual(fill(['12/20', '12/31', '01/05'], ['December 15, 2026 through January 14, 2027']), ['12/20/2026', '12/31/2026', '01/05/2027']);
  assert.deepEqual(fill(['20 Dec', '3 Jan'], ['From 15 Dec to 14 Jan 2027']), ['20 Dec 2026', '3 Jan 2027']);
  assert.deepEqual(fill(['DEC28', 'JAN03'], ['DEC 15/26 - JAN 14/27']), ['Dec 28, 2026', 'Jan 3, 2027']);
  assert.deepEqual(fill(['28/12', '04/01'], ['Statement Date : 10 Jan 2027']), ['28/12/2026', '04/01/2027']);
  assert.deepEqual(fill(['11/3', '11/9', '11/20'], ['November 30, 2026']), ['11/3', '11/9', '11/20'], 'an unlabelled date is not a statement period');
  assert.deepEqual(fill(['11/3', '11/9', '11/20'], ['Beginning balance on 11/1', 'November 1-30, 2026']), ['11/3/2026', '11/9/2026', '11/20/2026']);
  assert.deepEqual(fill(['02.01.', '15.01.'], ['Zeitraum 01.01.2027 bis 31.01.2027']), ['02.01.2027', '15.01.2027']);
  assert.deepEqual(fill(['05/20', '06/02'], ['Statement period 01/01/2026 - 01/31/2026']), ['05/20', '06/02'], 'rows outside the period stay untouched');

  const col = excelDateColumn(['15/01/2026', '02/01/2026', '', 'soon']);
  assert.deepEqual(col.serials, [46037, 46024, null, null]);
  assert.equal(col.format, 'dd/mm/yyyy');
  assert.deepEqual(excelDateColumn(['02/01/2026']).serials, [null], 'ambiguous dates stay text');
  assert.deepEqual(excelDateColumn(['02/01/2026'], 'mdy').serials, [46054]);

  const bytes = await pdf([['December 15, 2026 through January 14, 2027', null, [[40, 'Date'], [110, 'Description'], [-570, 'Amount'], [-620, 'Balance']], null,
    [[40, '12/20'], [110, 'Coffee'], [-570, '-10.00'], [-620, '90.00']], [[40, '01/05'], [110, 'Refund'], [-570, '50.00'], [-620, '140.00']]]]);
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: 'application/pdf' }), 's.pdf');
  const res = await POST(new NextRequest('http://localhost/api/pdf/bank-statement-to-excel', { method: 'POST', body: form }));
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(await res.arrayBuffer());
  const sheet = await zip.file('xl/worksheets/sheet1.xml').async('string');
  assert.match(sheet, /<c r="A2" s="5"><v>46376<\/v><\/c>/);
  assert.match(sheet, /<c r="A3" s="5"><v>46392<\/v><\/c>/);
  assert.match(await zip.file('xl/styles.xml').async('string'), /formatCode="mm\/dd\/yyyy"/);

  const { buildClientXlsxBlob } = await import('../src/lib/client-pdf-ops.ts');
  const ofx = await JSZip.loadAsync(await (await withExcelDates(await buildClientXlsxBlob('S', ['Date'], [['2026-01-15']]))).arrayBuffer());
  assert.match(await ofx.file('xl/worksheets/sheet1.xml').async('string'), /<c r="A2" s="3"><v>46037<\/v><\/c>/);
}

// Card statements that mark payments with CR or a plus sign.
{
  const head = [[40, 'DATE & TIME'], [140, 'TRANSACTION DESCRIPTION'], [-560, 'AMOUNT']];
  const r = await call(await pdf([['Credit Card Statement', 'Minimum Amount Due 500.00', null, head, null,
    [[40, '09/05/2026| 17:59'], [140, 'MERCHANT 01'], [-560, 'C 1,150.04']],
    [[40, '10/05/2026| 00:00'], [140, 'MERCHANT 02'], [-560, '+ C 55.00']],
    [[40, '27/05/2026| 11:27'], [140, 'BPPY CC PAYMENT'], [-560, '+ C 19,155.00']]]]));
  assert.deepEqual(moves(r), [-1150.04, 55, 19155]);
}

console.log('finance tests passed');
