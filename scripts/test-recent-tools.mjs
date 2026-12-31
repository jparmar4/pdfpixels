// Run with Node >= 22.15: npm run test:tools
import { registerHooks } from 'node:module';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import ts from 'typescript';
import assert from 'node:assert/strict';
import { PDFDocument, PDFName, PDFString, StandardFonts, degrees, rgb } from 'pdf-lib';
import { NextRequest } from 'next/server.js';
import JSZip from 'jszip';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'next/navigation') return { url: 'virtual:next-navigation', shortCircuit: true };
    if (specifier === 'next/script') return { url: 'virtual:next-script', shortCircuit: true };
    const qIdx = specifier.indexOf('?');
    const rawSpec = qIdx === -1 ? specifier : specifier.slice(0, qIdx);
    const query = qIdx === -1 ? '' : specifier.slice(qIdx);
    let target;
    if (rawSpec.startsWith('@/')) target = path.join(root, 'src', rawSpec.slice(2));
    else if (
      rawSpec.startsWith('.') &&
      (context.parentURL?.includes('.ts') || context.parentURL?.includes('.tsx'))
    ) {
      target = fileURLToPath(new URL(rawSpec, context.parentURL));
    }
    if (target && (rawSpec.endsWith('.ts') || rawSpec.endsWith('.tsx')) && existsSync(target)) {
      return { url: pathToFileURL(target).href + query, shortCircuit: true };
    }
    if (target && existsSync(target + '.ts')) return { url: pathToFileURL(target + '.ts').href + query, shortCircuit: true };
    if (target && existsSync(target + '.tsx')) return { url: pathToFileURL(target + '.tsx').href + query, shortCircuit: true };
    if (rawSpec === 'next/server') return next('next/server.js', context);
    if (rawSpec === 'pdfjs-dist') return next('pdfjs-dist/legacy/build/pdf.mjs', context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === 'virtual:next-navigation') {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export function usePathname() { return globalThis.__ppMockPathname ?? "/tools/compress-pdf"; }',
      };
    }
    if (url === 'virtual:next-script') {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default function Script() { return null; }',
      };
    }
    const urlPath = url.startsWith('file://') ? new URL(url).pathname : url;
    if ((urlPath.endsWith('.ts') || urlPath.endsWith('.tsx')) && !urlPath.includes('node_modules')) return {
      format: 'module', shortCircuit: true,
      source: ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
    };
    return next(url, context);
  },
});
const { extractPdfLines } = await import('../src/lib/pdf-text.ts');
const { parseBankStatement } = await import('../src/lib/bank-statement.ts');
const out = path.join(root, 'tmp', 'pdfs', 'recent-tools');
mkdirSync(out, { recursive: true });
async function fixture(lines, metadata = false) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < Math.max(1, lines.length); i += 45) {
    const page = doc.addPage([600, 800]);
    lines.slice(i, i + 45).forEach((line, j) => page.drawText(line, { x: 40, y: 750 - j * 15, size: 10, font, color: rgb(0.8, 0.1, 0.2) }));
  }
  if (metadata) {
    doc.setAuthor('PRIVATE_AUTHOR');
    const info = doc.context.lookup(doc.context.trailerInfo.Info);
    info.set(PDFName.of('PrivateKey'), PDFString.of('PRIVATE_CUSTOM'));
    const stream = doc.context.stream('<xmp>PRIVATE_XMP</xmp>', { Type: 'Metadata', Subtype: 'XML' });
    doc.catalog.set(PDFName.of('Metadata'), doc.context.register(stream));
  }
  return doc.save();
}
async function columnFixture(header, xs, rows) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([842, 595]);
  header.forEach((h, i) => page.drawText(h, { x: xs[i], y: 540, size: 11, font, color: rgb(0.1, 0.1, 0.1) }));
  page.drawLine({ start: { x: 40, y: 530 }, end: { x: 800, y: 530 }, thickness: 1, color: rgb(0.5, 0.5, 0.5) });
  rows.forEach((r, idx) => {
    const y = 505 - idx * 22;
    r.forEach((cell, i) => page.drawText(cell, { x: xs[i], y, size: 10, font }));
  });
  return doc.save();
}
async function call(tool, bytes, fields = {}) {
  const form = new FormData();
  if (bytes) form.append('file', new Blob([bytes], { type: 'application/pdf' }), 'sample.pdf');
  for (const [key, value] of Object.entries(fields)) form.append(key, value instanceof Uint8Array ? new File([value], key + '.pdf', { type: 'application/pdf' }) : String(value));
  const { POST } = await import(`../src/app/api/pdf/${tool}/route.ts`);
  return POST(new NextRequest('http://localhost/api/pdf/' + tool, { method: 'POST', body: form }));
}
async function okPdf(tool, bytes, fields = {}) {
  const response = await call(tool, bytes, fields);
  assert.equal(response.status, 200, `${tool}: ${response.status === 200 ? '' : await response.text()}`);
  const result = new Uint8Array(await response.arrayBuffer());
  await PDFDocument.load(result);
  writeFileSync(path.join(out, tool + '.pdf'), result);
  return result;
}
const source = await fixture(['Café résumé (encoded text)', '01/02/2026 Payment -1,234.56 9,876.54']);
assert.match((await extractPdfLines(Buffer.from(source))).join('\n'), /Café résumé/);
const text = await call('to-text', source);
assert.equal(text.status, 200); assert.match((await text.json()).text, /Café résumé/);
const htmlConv = await call('to-html', source);
assert.equal(htmlConv.status, 200);
const htmlJson = await htmlConv.json();
assert.match(htmlJson.html, /Café résumé/);
assert.match(htmlJson.html, /<!DOCTYPE html>/i);
assert.ok(htmlJson.pageCount >= 1);
assert.ok(htmlJson.wordCount >= 2);
const bank = await call('bank-statement-to-excel', source, { format: 'json' });
assert.equal(bank.status, 200);
const bankJson = await bank.json();
const tx = bankJson.transactions[0];
assert.equal(tx.debit, '1234.56'); assert.equal(tx.balance, '9876.54');
assert.equal(bankJson.summary.totalDebits, 1234.56);

// Test custom transactions override on export
const customExport = await call('bank-statement-to-excel', null, {
  format: 'xlsx',
  transactions: JSON.stringify([{ date: '01/01/2026', description: 'CUSTOM OVERRIDE ROW', debit: '250.00', credit: '', balance: '1000.00' }])
});
assert.equal(customExport.status, 200);
const customZip = await JSZip.loadAsync(await customExport.arrayBuffer());
const customXml = await customZip.file('xl/worksheets/sheet1.xml').async('string');
assert.match(customXml, /CUSTOM OVERRIDE ROW/);

// Test Indian lakhs statement
const indianSource = await fixture(['15-Jan-2026 UPI Payment 1,25,000.00 15,50,000.00']);
const indianBank = await call('bank-statement-to-excel', indianSource, { format: 'json' });
assert.equal(indianBank.status, 200);
const indTx = (await indianBank.json()).transactions[0];
assert.equal(indTx.debit, '125000.00');

// Tab-delimited input must reach splitCells with tabs intact (empty Debit/Credit columns preserved)
const tabRows = parseBankStatement([
  'Date\tDescription\tDebit\tCredit\tBalance',
  '01/05/2026\tCREDIT REVERSAL\t54.23\t\t1,000.00',
]).transactions;
assert.equal(tabRows.length, 1);
assert.equal(tabRows[0].debit, '54.23');
assert.equal(tabRows[0].credit, '');
assert.equal(tabRows[0].balance, '1000.00');
assert.equal(tabRows[0].description, 'CREDIT REVERSAL');

// EU decimal-comma single-line must not match date fragments as money
const euPlain = parseBankStatement(['02.01.2026 SUPERMARKT 45,50 1.954,50']).transactions;
assert.equal(euPlain.length, 1);
assert.equal(euPlain[0].debit, '45.50');
assert.equal(euPlain[0].credit, '');
assert.equal(euPlain[0].balance, '1954.50');
assert.equal(euPlain[0].description, 'SUPERMARKT');

// Undated Opening/Closing Balance rows are captured and feed the summary
const balanceRows = parseBankStatement([
  'Opening Balance 5,000.00',
  '01/05/2026\tCoffee Shop\t4.50\t\t4,995.50',
  '01/06/2026\tRefund\t\t10.00\t5,005.50',
  'Closing Balance 5,005.50',
]);
assert.equal(balanceRows.transactions.length, 4);
assert.equal(balanceRows.summary.openingBalance, 5000);
assert.equal(balanceRows.summary.closingBalance, 5005.5);
assert.ok(balanceRows.transactions.some(t => t.description === 'Opening Balance' && t.date === '' && t.balance === '5000.00'));
assert.ok(balanceRows.transactions.some(t => t.description === 'Closing Balance' && t.date === '' && t.balance === '5005.50'));

// A balance-only fragment must still fail (no-dates), not become a successful parse
const balanceOnly = await call('bank-statement-to-excel', await fixture(['Opening Balance 5,000.00', 'Closing Balance 5,005.50']), { format: 'json' });
assert.equal(balanceOnly.status, 422);
assert.equal((await balanceOnly.json()).failure, 'no-dates');

// EU column-aligned statement end-to-end
const euPdf = await columnFixture(
  ['Datum', 'Omschrijving', 'Debet', 'Credit', 'Saldo'],
  [40, 140, 430, 550, 660],
  [
    ['02.01.2026', 'SUPERMARKT ALBERT HEIJN 2345', '45,50', '', '1.954,50'],
    ['03.01.2026', 'SALARIS JANUARI', '', '3.200,00', '5.154,50'],
    ['05.01.2026', 'TREIN NS UTRECHT', '28,40', '', '5.126,10'],
    ['07.01.2026', 'HUUR MAAND JANUARI', '950,00', '', '4.176,10'],
  ]
);
const euBank = await call('bank-statement-to-excel', euPdf, { format: 'json' });
assert.equal(euBank.status, 200);
const euJson = await euBank.json();
const euExpect = [
  { date: '02.01.2026', description: 'SUPERMARKT ALBERT HEIJN 2345', debit: '45.50', credit: '', balance: '1954.50' },
  { date: '03.01.2026', description: 'SALARIS JANUARI', debit: '', credit: '3200.00', balance: '5154.50' },
  { date: '05.01.2026', description: 'TREIN NS UTRECHT', debit: '28.40', credit: '', balance: '5126.10' },
  { date: '07.01.2026', description: 'HUUR MAAND JANUARI', debit: '950.00', credit: '', balance: '4176.10' },
];
assert.equal(euJson.transactions.length, euExpect.length);
euExpect.forEach((want, i) => {
  const got = euJson.transactions[i];
  assert.equal(got.date, want.date);
  assert.equal(got.description, want.description);
  assert.equal(got.debit, want.debit);
  assert.equal(got.credit, want.credit);
  assert.equal(got.balance, want.balance);
});

// US column-aligned statement end-to-end (unchanged behavior)
const usPdf = await columnFixture(
  ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'],
  [40, 140, 400, 520, 640],
  [
    ['01/02/2026', 'POS PURCHASE - WHOLE FOODS MARKET', '86.42', '', '4,913.58'],
    ['01/03/2026', 'ONLINE TRANSFER FROM SAVINGS', '', '1,200.00', '6,113.58'],
    ['01/05/2026', 'ELECTRIC BILL AUTOPAY', '154.37', '', '5,959.21'],
    ['01/07/2026', 'PAYROLL DEPOSIT ACME CORP', '', '3,250.00', '9,209.21'],
    ['01/09/2026', 'ATM WITHDRAWAL #4471', '200.00', '', '9,009.21'],
    ['01/12/2026', 'COFFEE SHOP', '6.75', '', '9,002.46'],
  ]
);
const usBank = await call('bank-statement-to-excel', usPdf, { format: 'json' });
assert.equal(usBank.status, 200);
const usJson = await usBank.json();
const usExpect = [
  { debit: '86.42', credit: '', balance: '4913.58' },
  { debit: '', credit: '1200.00', balance: '6113.58' },
  { debit: '154.37', credit: '', balance: '5959.21' },
  { debit: '', credit: '3250.00', balance: '9209.21' },
  { debit: '200.00', credit: '', balance: '9009.21' },
  { debit: '6.75', credit: '', balance: '9002.46' },
];
assert.equal(usJson.transactions.length, usExpect.length);
usExpect.forEach((want, i) => {
  const got = usJson.transactions[i];
  assert.equal(got.debit, want.debit);
  assert.equal(got.credit, want.credit);
  assert.equal(got.balance, want.balance);
});

for (const tool of ['to-word', 'to-excel', 'bank-statement-to-excel']) {
  const response = await call(tool, source); assert.equal(response.status, 200);
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const xml = await zip.file(tool === 'to-word' ? 'word/document.xml' : 'xl/worksheets/sheet1.xml').async('string');
  assert.match(xml, tool === 'bank-statement-to-excel' ? /1234.56/ : /Café résumé/);
}
const blank = await fixture([]);
for (const tool of ['to-text', 'to-html', 'to-markdown', 'to-word', 'to-excel', 'bank-statement-to-excel']) {
  const blankRes = await call(tool, blank);
  assert.equal(blankRes.status, 422, tool);
  if (tool === 'bank-statement-to-excel') {
    assert.equal((await blankRes.json()).isScannedPdf, true);
  }
}
const lines = Array.from({ length: 520 }, (_, i) => `Line ${i}`);
const revised = [...lines]; revised[515] = 'Changed after line 500';
const comparison = await call('compare', null, { fileA: await fixture(lines), fileB: await fixture(revised) });
assert.equal(comparison.status, 200);
assert.ok((await comparison.json()).diff.some(item => item.type === 'added' && item.text.includes('Changed after')));
assert.equal((await call('compare', null, { fileA: blank, fileB: blank })).status, 422);
const sanitized = await okPdf('sanitize', await fixture(['Retained text'], true));
const raw = Buffer.from(sanitized).toString('latin1');
assert.ok(!raw.includes('PRIVATE_'));
const inspection = await call('sanitize', sanitized, { action: 'inspect' });
assert.equal((await inspection.json()).hasAnyMetadata, false);
assert.equal((await call('crop', source, { pages: '999' })).status, 400);
assert.equal((await call('crop', source, { left: '1000' })).status, 400);
await okPdf('crop', source, { left: 20, right: 20 });
await okPdf('extract', source, { pages: '1' });
assert.equal((await call('extract', source, { pages: '1oops' })).status, 400);
assert.equal((await call('sign', source)).status, 400);
const signature = await sharp({ create: { width: 100, height: 30, channels: 3, background: '#112233' } }).png().toBuffer();
await okPdf('sign', source, { signatureImage: 'data:image/png;base64,' + signature.toString('base64'), y: 0, x: 40, width: 100, height: 30 });
const compressed = await okPdf('compress', source, { force: 1 });
assert.ok(compressed.length <= source.length);
assert.equal((await call('redact', source, { redactions: '[]' })).status, 400);
const redacted = await okPdf('redact', source, { redactions: JSON.stringify([{ pageNumber: 1, x: 35, y: 35, width: 300, height: 45 }]) });
assert.deepEqual(await extractPdfLines(Buffer.from(redacted)), []);
const bates = await okPdf('bates-numbering', source, { prefix: 'CASE-', startNumber: 0 });
assert.match((await extractPdfLines(Buffer.from(bates))).join(' '), /CASE-000000/);
await okPdf('grayscale', source);
await okPdf('to-cmyk', source);
await okPdf('flatten', source);
const archival = await okPdf('to-pdfa', source);
const archiveDoc = await PDFDocument.load(archival);
assert.ok(archiveDoc.catalog.has(PDFName.of('OutputIntents')));
assert.match(Buffer.from(archival).toString('latin1'), /pdfaid:part=['"]2['"]/);
const filled = await okPdf('fill', source, { textEntries: JSON.stringify([{ pageNumber: 1, x: 40, y: 100, text: 'Filled value' }]) });
assert.match((await extractPdfLines(Buffer.from(filled))).join(' '), /Filled value/);
assert.equal((await call('fill', source, { fields: '{bad' })).status, 400);
const formDoc = await PDFDocument.create();
const formPage = formDoc.addPage([600,800]);
const field = formDoc.getForm().createTextField('name'); field.setText('Original'); field.addToPage(formPage, { x: 40, y: 600, width: 200, height: 25 });
const formBytes = await formDoc.save();
const formFilled = await okPdf('fill', formBytes, { fields: JSON.stringify({ name: 'Updated' }) });
assert.equal((await PDFDocument.load(formFilled)).getForm().getTextField('name').getText(), 'Updated');
const flattened = await okPdf('flatten', formFilled);
assert.equal((await PDFDocument.load(flattened)).getForm().getFields().length, 0);
assert.match((await extractPdfLines(Buffer.from(flattened))).join(' '), /Updated/);
const docx = new JSZip(); docx.file('word/document.xml', '<w:document><w:body><w:p><w:r><w:t>Caf\u00e9 r\u00e9sum\u00e9</w:t></w:r></w:p></w:body></w:document>');
const wordForm = new FormData(); wordForm.append('file', new Blob([await docx.generateAsync({ type: 'uint8array' })]), 'source.docx');
const { POST: wordPost } = await import('../src/app/api/pdf/from-word/route.ts');
const wordResponse = await wordPost(new NextRequest('http://localhost', { method: 'POST', body: wordForm }));
assert.equal(wordResponse.status, 200);
assert.match((await extractPdfLines(Buffer.from(await wordResponse.arrayBuffer()))).join(' '), /Caf\u00e9 r\u00e9sum\u00e9/);
assert.equal((await call('from-heic', null, { file: 'invalid' })).status, 400);

// ─── Wave-3 tools (2026-09-25): split-by-size, from-text, ico, extract-images, ocr ───
async function callAny(routePath, bytes, fileName, mime, fields = {}) {
  const form = new FormData();
  if (bytes) form.append('file', new Blob([bytes], { type: mime }), fileName);
  for (const [key, value] of Object.entries(fields)) form.append(key, String(value));
  const { POST } = await import(`../src/app/api/${routePath}/route.ts`);
  return POST(new NextRequest('http://localhost/api/' + routePath, { method: 'POST', body: form }));
}

// Split by size: multi-page fixture must split into parts each under the limit.
// Random base36 text keeps pages incompressible so 100KB parts actually overflow.
function randomLine(length) {
  let s = '';
  while (s.length < length) s += Math.random().toString(36).slice(2);
  return s.slice(0, length);
}
const sizeDoc = await PDFDocument.create();
const sizeFont = await sizeDoc.embedFont(StandardFonts.Courier);
for (let p = 0; p < 120; p++) {
  const page = sizeDoc.addPage([612, 792]);
  for (let l = 0; l < 8; l++) {
    page.drawText(randomLine(200), { x: 30, y: 750 - l * 14, size: 9, font: sizeFont });
  }
}
const manyPageSource = await sizeDoc.save();
const sizeZip = await callAny('pdf/split', manyPageSource, 'sample.pdf', 'application/pdf', { mode: 'size', maxSizeMb: '0.1' });
if (sizeZip.status !== 200) throw new Error('split size: ' + sizeZip.status + ' ' + await sizeZip.text());
const sizeParts = await JSZip.loadAsync(await sizeZip.arrayBuffer());
const partNames = Object.keys(sizeParts.files).filter((n) => n.endsWith('.pdf'));
assert.ok(partNames.length >= 2, `expected >=2 parts, got ${partNames.length}`);
for (const name of partNames) {
  const partBytes = await sizeParts.file(name).async('uint8array');
  assert.ok(partBytes.length <= 0.1 * 1024 * 1024, `${name} exceeds limit: ${partBytes.length}`);
  await PDFDocument.load(partBytes);
}
assert.equal((await callAny('pdf/split', manyPageSource, 'sample.pdf', 'application/pdf', { mode: 'size', maxSizeMb: '99' })).status, 400);

// Text to PDF: wrapped text survives round-trip extraction
const textPdfResponse = await callAny('pdf/from-text', null, null, null, { text: 'Hello from Text to PDF.\nSecond line with a longer sentence that should wrap across the page width without overflowing the margins.', pageSize: 'a4', font: 'courier', fontSize: '12' });
if (textPdfResponse.status !== 200) throw new Error('from-text: ' + textPdfResponse.status + ' ' + await textPdfResponse.text());
const textPdfBytes = new Uint8Array(await textPdfResponse.arrayBuffer());
assert.match((await extractPdfLines(Buffer.from(textPdfBytes))).join(' '), /Hello from Text to PDF/);
assert.equal((await callAny('pdf/from-text', null, null, null, { text: '' })).status, 400);

// PDF OCR: text-layer PDFs return extraction instead of OCR (fast path, no tesseract needed).
// Each page needs 10+ characters so the per-page text-layer detector engages.
const ocrSource = await fixture([
  'Café résumé (encoded text) — this scanned-style contract begins with a long preamble paragraph.',
  '01/02/2026 Payment -1,234.56 9,876.54',
  'The parties agree that this agreement is governed by the laws of the issuing jurisdiction and that any dispute',
  'arising out of it shall be resolved by arbitration under the rules agreed in writing between both parties hereto.',
]);
const ocrResponse = await callAny('pdf/ocr', ocrSource, 'sample.pdf', 'application/pdf');
if (ocrResponse.status !== 200) throw new Error('ocr: ' + ocrResponse.status + ' ' + await ocrResponse.text());
const ocrJson = await ocrResponse.json();
assert.equal(ocrJson.usedOcr, false);
assert.match(ocrJson.text, /Café résumé/);
const ocrPdfResponse = await callAny('pdf/ocr', ocrSource, 'sample.pdf', 'application/pdf', { output: 'pdf' });
if (ocrPdfResponse.status !== 200) throw new Error('ocr pdf: ' + ocrPdfResponse.status + ' ' + await ocrPdfResponse.text());
assert.match(ocrPdfResponse.headers.get('content-type') || '', /application\/pdf/);
assert.equal(ocrPdfResponse.headers.get('x-ocr-used'), 'false');
assert.match((await extractPdfLines(Buffer.from(await ocrPdfResponse.arrayBuffer()))).join(' '), /Café résumé/);

const { buildSearchablePdf } = await import('../src/lib/pdf-searchable.ts');
const overlayPng = await sharp({
  create: { width: 600, height: 200, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();
const overlayDoc = await PDFDocument.create();
const overlayImage = await overlayDoc.embedPng(overlayPng);
const overlayPage = overlayDoc.addPage([600, 200]);
overlayPage.drawImage(overlayImage, { x: 0, y: 0, width: 600, height: 200 });
const overlaySource = Buffer.from(await overlayDoc.save());
assert.equal((await extractPdfLines(overlaySource)).join(' ').trim(), '');
const overlayPdf = await buildSearchablePdf(overlaySource, [{
  pageNumber: 1,
  text: 'SEARCHABLE OVERLAY',
  words: [
    { text: 'SEARCHABLE', left: 40, top: 70, width: 220, height: 48 },
    { text: 'OVERLAY', left: 280, top: 70, width: 180, height: 48 },
  ],
  imageWidth: 600,
  imageHeight: 200,
}]);
assert.match((await extractPdfLines(Buffer.from(overlayPdf))).join(' '), /SEARCHABLE/);
assert.match((await extractPdfLines(Buffer.from(overlayPdf))).join(' '), /OVERLAY/);

const scanPng = await sharp({
  create: { width: 1400, height: 360, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).composite([{
  input: Buffer.from('<svg width="1400" height="360"><text x="48" y="220" font-size="84" font-family="Arial, sans-serif" fill="#111">SEARCHABLE OCR TEST</text></svg>'),
  top: 0,
  left: 0,
}]).png().toBuffer();
const scanDoc = await PDFDocument.create();
const scanImage = await scanDoc.embedPng(scanPng);
const scanPage = scanDoc.addPage([700, 180]);
scanPage.drawImage(scanImage, { x: 0, y: 0, width: 700, height: 180 });
const scanPdf = Buffer.from(await scanDoc.save());
const scanOcrResponse = await callAny('pdf/ocr', scanPdf, 'scan.pdf', 'application/pdf', { output: 'pdf' });
if (scanOcrResponse.status !== 200) throw new Error('ocr scan pdf: ' + scanOcrResponse.status + ' ' + await scanOcrResponse.text());
assert.match(scanOcrResponse.headers.get('content-type') || '', /application\/pdf/);
assert.equal(scanOcrResponse.headers.get('x-ocr-used'), 'true');
assert.match((await extractPdfLines(Buffer.from(await scanOcrResponse.arrayBuffer()))).join(' '), /SEARCHABLE/);

const mixedDoc = await PDFDocument.create();
const mixedFont = await mixedDoc.embedFont(StandardFonts.Helvetica);
const mixedCover = mixedDoc.addPage([700, 180]);
mixedCover.drawText('COVER PAGE TITLE', { x: 40, y: 90, size: 18, font: mixedFont, color: rgb(0.1, 0.1, 0.1) });
const mixedScan = mixedDoc.addPage([700, 180]);
mixedScan.drawImage(await mixedDoc.embedPng(scanPng), { x: 0, y: 0, width: 700, height: 180 });
const mixedPdf = Buffer.from(await mixedDoc.save());
const mixedOcrResponse = await callAny('pdf/ocr', mixedPdf, 'mixed.pdf', 'application/pdf', { output: 'pdf' });
if (mixedOcrResponse.status !== 200) throw new Error('ocr mixed pdf: ' + mixedOcrResponse.status + ' ' + await mixedOcrResponse.text());
assert.equal(mixedOcrResponse.headers.get('x-ocr-used'), 'true');
assert.equal(mixedOcrResponse.headers.get('x-pages-processed'), '1');
const mixedText = (await extractPdfLines(Buffer.from(await mixedOcrResponse.arrayBuffer()))).join(' ');
assert.match(mixedText, /COVER PAGE TITLE/);
assert.match(mixedText, /SEARCHABLE/);

// Multilingual searchable PDF overlay: CJK, Cyrillic, Arabic, and Devanagari survive without null/control corruption
const multiDoc = await PDFDocument.create();
multiDoc.addPage([800, 300]);
const multiSource = Buffer.from(await multiDoc.save());
const multiPdf = await buildSearchablePdf(multiSource, [{
  pageNumber: 1,
  text: 'Hello Привет 日本語 中文 한국어 مرحبا नमस्ते',
  words: [
    { text: 'Hello', left: 30, top: 40, width: 80, height: 24 },
    { text: 'Привет', left: 130, top: 40, width: 100, height: 24 },
    { text: '日本語', left: 250, top: 40, width: 90, height: 24 },
    { text: '中文', left: 360, top: 40, width: 70, height: 24 },
    { text: '한국어', left: 450, top: 40, width: 90, height: 24 },
    { text: 'مرحبا', left: 30, top: 120, width: 100, height: 24 },
    { text: 'नमस्ते', left: 160, top: 120, width: 110, height: 24 },
  ],
  imageWidth: 800,
  imageHeight: 300,
}]);
const multiExtracted = (await extractPdfLines(Buffer.from(multiPdf))).join(' ');
assert.ok(!/[\u0000\u0005]/.test(multiExtracted), `unexpected control char in multilingual OCR overlay: ${JSON.stringify(multiExtracted)}`);
for (const token of ['Hello', 'Привет', '日本語', '中文', '한국어', 'مرحبا', 'नमस्ते']) {
  assert.ok(multiExtracted.includes(token), `missing multilingual token ${token} in ${JSON.stringify(multiExtracted)}`);
}

// Rotated pages (/Rotate 0, 90, 180, 270): overlay coordinates align in viewer space
const rotDoc = await PDFDocument.create();
const rotAngles = [0, 90, 180, 270];
for (const angle of rotAngles) {
  const p = rotDoc.addPage([400, 600]);
  p.setRotation(degrees(angle));
}
const rotSource = Buffer.from(await rotDoc.save());
const rotLayouts = rotAngles.map((angle, idx) => {
  const swapped = angle === 90 || angle === 270;
  return {
    pageNumber: idx + 1,
    text: `ROT${angle}`,
    words: [{ text: `ROT${angle}`, left: 60, top: 90, width: 120, height: 28 }],
    imageWidth: swapped ? 600 : 400,
    imageHeight: swapped ? 400 : 600,
  };
});
const rotOverlayPdf = await buildSearchablePdf(rotSource, rotLayouts);
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
const rotLoaded = await pdfjs.getDocument({ data: new Uint8Array(rotOverlayPdf), useSystemFonts: true }).promise;
for (let i = 0; i < rotAngles.length; i++) {
  const angle = rotAngles[i];
  const pdfPage = await rotLoaded.getPage(i + 1);
  const vp = pdfPage.getViewport({ scale: 1 });
  const content = await pdfPage.getTextContent();
  const item = content.items.find((it) => 'str' in it && it.str.includes(`ROT${angle}`));
  assert.ok(item && 'transform' in item, `missing ROT${angle} on rotated page ${i + 1}`);
  const tx = pdfjs.Util.transform(vp.transform, item.transform);
  // Expected visual baseline near (left=60, top+height=118) in top-left viewport coordinates
  assert.ok(Math.abs(tx[4] - 60) < 25, `ROT${angle} viewport x mismatch: got ${tx[4]} expected ~60`);
  assert.ok(Math.abs(tx[5] - 118) < 25, `ROT${angle} viewport y mismatch: got ${tx[5]} expected ~118`);
}
await rotLoaded.destroy();

// Live /api/pdf/ocr on a 90-degree rotated scanned page (visual text reads upright once rotated 90 deg CW)
const rotScanPng = await sharp(scanPng).rotate(270).png().toBuffer();
const rotScanDoc = await PDFDocument.create();
const rotScanPage = rotScanDoc.addPage([180, 700]);
rotScanPage.setRotation(degrees(90));
rotScanPage.drawImage(await rotScanDoc.embedPng(rotScanPng), { x: 0, y: 0, width: 180, height: 700 });
const rotScanPdf = Buffer.from(await rotScanDoc.save());
const rotScanResp = await callAny('pdf/ocr', rotScanPdf, 'rot90-scan.pdf', 'application/pdf', { output: 'pdf' });
if (rotScanResp.status !== 200) throw new Error('ocr rot90 scan pdf: ' + rotScanResp.status + ' ' + await rotScanResp.text());
assert.equal(rotScanResp.headers.get('x-ocr-used'), 'true');
const rotScanBytes = Buffer.from(await rotScanResp.arrayBuffer());
assert.match((await extractPdfLines(rotScanBytes)).join(' '), /SEARCHABLE/);

// Client watermark, sign, and split-by-size regressions (/Rotate 0/90/180/270 + size-split caps)
const { watermarkPdfClient, signPdfClient, splitPdfClient } = await import('../src/lib/client-pdf-ops.ts');
const rotWatermarkFile = new File([rotSource], 'rotated.pdf', { type: 'application/pdf' });
const marked = await watermarkPdfClient(rotWatermarkFile, {
  text: 'TOPLEFTWM',
  opacity: 0.8,
  color: '#112233',
  fontSize: 18,
  position: 'top-left',
  rotation: 0,
});
const markedLoaded = await pdfjs.getDocument({ data: new Uint8Array(marked.bytes), useSystemFonts: true }).promise;
for (let i = 0; i < rotAngles.length; i++) {
  const p = await markedLoaded.getPage(i + 1);
  const vp = p.getViewport({ scale: 1 });
  const content = await p.getTextContent();
  const wm = content.items.find((it) => 'str' in it && it.str.includes('TOPLEFTWM'));
  assert.ok(wm && 'transform' in wm, `missing top-left watermark on /Rotate ${rotAngles[i]}`);
  const tx = pdfjs.Util.transform(vp.transform, wm.transform);
  assert.ok(Math.abs(tx[4] - 36) < 20, `watermark /Rotate ${rotAngles[i]} x mismatch: ${tx[4]}`);
  assert.ok(Math.abs(tx[5] - 54) < 20, `watermark /Rotate ${rotAngles[i]} y mismatch: ${tx[5]}`);
}
await markedLoaded.destroy();

const tinySigPng = await sharp({
  create: { width: 80, height: 30, channels: 4, background: { r: 10, g: 30, b: 90, alpha: 1 } },
}).png().toBuffer();
const tinySigDataUrl = `data:image/png;base64,${tinySigPng.toString('base64')}`;
for (const [pageIdx, angle] of [[2, 90], [4, 270]]) {
  const signedRot = await signPdfClient(rotWatermarkFile, {
    signatureDataUrl: tinySigDataUrl,
    pageNumber: pageIdx,
    x: 60,
    y: 80,
    width: 120,
    height: 40,
    dateText: `DATE_${angle}`,
  });
  const signedLoaded = await pdfjs.getDocument({ data: new Uint8Array(signedRot.bytes), useSystemFonts: true }).promise;
  const sp = await signedLoaded.getPage(pageIdx);
  const svp = sp.getViewport({ scale: 1 });
  const sContent = await sp.getTextContent();
  const dtItem = sContent.items.find((it) => 'str' in it && it.str.includes(`DATE_${angle}`));
  assert.ok(dtItem && 'transform' in dtItem, `missing date stamp on signed /Rotate ${angle}`);
  const stx = pdfjs.Util.transform(svp.transform, dtItem.transform);
  assert.ok(Math.abs(stx[4] - 60) < 20, `signed date /Rotate ${angle} x mismatch: ${stx[4]}`);
  assert.ok(Math.abs(stx[5] - 134) < 20, `signed date /Rotate ${angle} y mismatch: ${stx[5]}`);
  await signedLoaded.destroy();
}

// Client split-by-size enforces published 25 MB and 300-page caps
await assert.rejects(
  () => splitPdfClient(rotWatermarkFile, { mode: 'size', maxSizeMb: '99' }),
  /between 0\.1 MB and 25 MB/,
);
const hugeDoc = await PDFDocument.create();
for (let i = 0; i < 301; i++) hugeDoc.addPage([200, 200]);
const hugeFile = new File([await hugeDoc.save()], 'huge.pdf', { type: 'application/pdf' });
await assert.rejects(
  () => splitPdfClient(hugeFile, { mode: 'size', maxSizeMb: '5' }),
  /capped at 300 pages/,
);

// Rotated PDF to image preserves explicit /Rotate 90 orientation (180x700 -> landscape image)
const rotImgResp = await callAny('pdf/to-image', rotScanPdf, 'rot90-scan.pdf', 'application/pdf', { format: 'png', dpi: '72' });
if (rotImgResp.status !== 200) throw new Error('to-image rot90: ' + rotImgResp.status + ' ' + await rotImgResp.text());
const rotImgZip = await JSZip.loadAsync(await rotImgResp.arrayBuffer());
const rotPngEntry = Object.keys(rotImgZip.files).find((n) => n.endsWith('.png'));
assert.ok(rotPngEntry, 'expected a png inside pdf/to-image zip');
const rotImgMeta = await sharp(await rotImgZip.file(rotPngEntry).async('nodebuffer')).metadata();
assert.ok((rotImgMeta.width || 0) > (rotImgMeta.height || 0), `expected landscape png for /Rotate 90, got ${rotImgMeta.width}x${rotImgMeta.height}`);

// Extract images: JPEG embedded via DCTDecode must come back verbatim in a ZIP
const jpeg1x1 = Uint8Array.from(await sharp({ create: { width: 8, height: 8, channels: 3, background: { r: 200, g: 30, b: 40 } } }).jpeg().toBuffer());
const imgPdfDoc = await PDFDocument.create();
const embeddedJpeg = await imgPdfDoc.embedJpg(jpeg1x1);
const imgPage = imgPdfDoc.addPage([100, 100]);
imgPage.drawImage(embeddedJpeg, { x: 10, y: 10, width: 80, height: 80 });
const imgPdfBytes = await imgPdfDoc.save();
const imagesZip = await callAny('pdf/extract-images', imgPdfBytes, 'sample.pdf', 'application/pdf');
if (imagesZip.status !== 200) throw new Error('extract-images: ' + imagesZip.status + ' ' + await imagesZip.text());
assert.equal(imagesZip.headers.get('x-images-extracted'), '1');
const archive = await JSZip.loadAsync(await imagesZip.arrayBuffer());
const entryNames = Object.keys(archive.files);
assert.equal(entryNames.length, 1);
assert.match(entryNames[0], /image-001\.jpg$/);

// Extract images: text-only PDF reports honestly with 422
const noImages = await callAny('pdf/extract-images', source, 'sample.pdf', 'application/pdf');
assert.equal(noImages.status, 422);

// PNG to ICO: multi-size container with a valid ICONDIR
const pngSource = await sharp({ create: { width: 256, height: 256, channels: 4, background: { r: 20, g: 80, b: 200, alpha: 1 } } }).png().toBuffer();
const icoResponse = await callAny('image/ico', pngSource, 'logo.png', 'image/png', { sizes: '16,32' });
if (icoResponse.status !== 200) throw new Error('ico: ' + icoResponse.status + ' ' + await icoResponse.text());
const icoBytes = Buffer.from(await icoResponse.arrayBuffer());
assert.equal(icoBytes.readUInt16LE(0), 0); // reserved
assert.equal(icoBytes.readUInt16LE(2), 1); // type icon
assert.equal(icoBytes.readUInt16LE(4), 2); // 2 sizes
assert.equal(icoBytes.readUInt8(6), 16); // first entry width
assert.equal(icoBytes.readUInt8(22), 32); // second entry width
writeFileSync(path.join(out, 'favicon.ico'), icoBytes);

// PDF to PNG: verify format='png' renders PNG images in ZIP archive
const pdfPngResponse = await callAny('pdf/to-image', source, 'sample.pdf', 'application/pdf', { format: 'png', dpi: '150', pages: '1' });
if (pdfPngResponse.status !== 200) throw new Error('pdf-to-png: ' + pdfPngResponse.status + ' ' + await pdfPngResponse.text());
const pngZip = await JSZip.loadAsync(await pdfPngResponse.arrayBuffer());
const pngZipFiles = Object.keys(pngZip.files).filter(f => f.endsWith('.png'));
assert.ok(pngZipFiles.length >= 1, 'Expected at least 1 PNG in output zip');
const pngFileBytes = Buffer.from(await pngZip.file(pngZipFiles[0]).async('uint8array'));
// Verify PNG magic bytes: 0x89, 0x50, 0x4E, 0x47
assert.equal(pngFileBytes[0], 0x89);
assert.equal(pngFileBytes[1], 0x50);
assert.equal(pngFileBytes[2], 0x4E);
assert.equal(pngFileBytes[3], 0x47);

// JPG to WebP & PNG to WebP: verify Sharp WebP conversion
const jpgBuffer = await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 255, g: 120, b: 0 } } }).jpeg().toBuffer();
const webpResponse = await callAny('image/process', jpgBuffer, 'test.jpg', 'image/jpeg', { format: 'webp', quality: '90' });
if (webpResponse.status !== 200) throw new Error('jpg-to-webp: ' + webpResponse.status + ' ' + await webpResponse.text());
const webpJson = await webpResponse.json();
assert.equal(webpJson.success, true);
assert.equal(webpJson.mimeType, 'image/webp');
assert.ok(webpJson.imageUrl.startsWith('data:image/webp;base64,'));

// Image Processing suite: verify resize, crop, rotate, flip, compress
const imgProcessResponse = await callAny('image/process', jpgBuffer, 'test.jpg', 'image/jpeg', {
  width: '32',
  height: '32',
  rotate: '90',
  flip: 'true',
  format: 'png',
  quality: '95',
});
assert.equal(imgProcessResponse.status, 200);
const imgProcessJson = await imgProcessResponse.json();
assert.equal(imgProcessJson.success, true);
assert.equal(imgProcessJson.format, 'png');

// AI Tools Suite: verify remove-background, blur-background, enhance, beautify, retouch, upscale
// Portrait test image with light background, skin face circle, and shirt
const aiPortraitBuffer = await sharp({
  create: { width: 120, height: 160, channels: 3, background: { r: 235, g: 238, b: 242 } }
})
  .composite([
    // Face region (centered at x=60, y=45)
    {
      input: await sharp({
        create: { width: 50, height: 50, channels: 3, background: { r: 212, g: 172, b: 140 } }
      }).png().toBuffer(),
      left: 35,
      top: 25,
    },
    // Shirt region
    {
      input: await sharp({
        create: { width: 90, height: 75, channels: 3, background: { r: 240, g: 195, b: 25 } }
      }).png().toBuffer(),
      left: 15,
      top: 80,
    },
  ])
  .jpeg()
  .toBuffer();

for (const tool of ['remove-background', 'blur-background', 'enhance-image', 'beautify', 'retouch', 'upscale']) {
  const aiResp = await callAny('ai', aiPortraitBuffer, 'portrait.jpg', 'image/jpeg', { tool, mode: 'high' });
  assert.equal(aiResp.status, 200, `${tool} status: ${aiResp.status}`);
  const aiJson = await aiResp.json();
  assert.equal(aiJson.success, true, `${tool} success`);
  assert.ok(aiJson.imageUrl?.startsWith('data:image/png;base64,'), `${tool} data url`);

  if (tool === 'remove-background') {
    // Decode result to verify face is preserved and background removed
    const base64Data = aiJson.imageUrl.split(',')[1];
    const decoded = Buffer.from(base64Data, 'base64');
    const { data: resultRaw, info: resInfo } = await sharp(decoded).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // Top-left corner (background) must be transparent
    const bgAlpha = resultRaw[3];
    assert.ok(bgAlpha < 60, `remove-background corner alpha should be transparent, got ${bgAlpha}`);
    // Center face area (x=60, y=45) must be preserved
    const facePixelIdx = (45 * resInfo.width + 60) * 4;
    const faceAlpha = resultRaw[facePixelIdx + 3];
    assert.ok(faceAlpha > 200, `remove-background face alpha must be preserved, got ${faceAlpha}`);
  }
}

// Test remove-background in balanced mode as well
const bgBalancedResp = await callAny('ai', aiPortraitBuffer, 'portrait.jpg', 'image/jpeg', { tool: 'remove-background', mode: 'balanced' });
assert.equal(bgBalancedResp.status, 200);
const bgBalancedJson = await bgBalancedResp.json();
assert.equal(bgBalancedJson.success, true);
const bData = Buffer.from(bgBalancedJson.imageUrl.split(',')[1], 'base64');
const { data: bRaw, info: bInfo } = await sharp(bData).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
assert.ok(bRaw[3] < 60, `balanced mode corner alpha should be transparent, got ${bRaw[3]}`);
assert.ok(bRaw[(45 * bInfo.width + 60) * 4 + 3] > 200, `balanced mode face must be preserved`);

// Regression suite for fixed tools: EXIF orientation, PPTX aspect, XLSX columns, AcroForm fill, center watermark, GS repair, target-KB PNG
{
  // 1. EXIF Orientation 6 (raw 120x60 stored landscape -> upright portrait 60x120)
  const exifRaw = await sharp({
    create: { width: 120, height: 60, channels: 3, background: { r: 20, g: 120, b: 220 } },
  }).jpeg().withMetadata({ orientation: 6 }).toBuffer();

  const imgProcExif = await callAny('image/process', exifRaw, 'portrait-exif.jpg', 'image/jpeg', {
    cropLeft: '5', cropTop: '5', cropWidth: '50', cropHeight: '100', format: 'jpg',
  });
  assert.equal(imgProcExif.status, 200, 'image/process handles crop on EXIF-rotated upright portrait');
  const exifProcJson = await imgProcExif.json();
  assert.equal(exifProcJson.originalDimensions.width, 60, 'visual width accounts for EXIF rotation');
  assert.equal(exifProcJson.originalDimensions.height, 120, 'visual height accounts for EXIF rotation');

  // PNG target-size optimization actually compresses with palette inside bisection
  const noisyPng = await sharp({
    create: { width: 180, height: 180, channels: 4, noise: { type: 'gaussian', mean: 128, sigma: 40 } },
  }).png().toBuffer();
  const pngTargetResp = await callAny('image/process', noisyPng, 'noisy.png', 'image/png', {
    format: 'png', targetSize: '12',
  });
  assert.equal(pngTargetResp.status, 200);
  const pngTargetJson = await pngTargetResp.json();
  assert.ok(pngTargetJson.processedSize <= 12 * 1024, `PNG target-KB <= 12KB, got ${pngTargetJson.processedSize}`);

  // 2. EXIF portrait JPEG -> /api/pdf/from-image (fit / auto stays upright portrait)
  const fromImgForm = new FormData();
  fromImgForm.append('files', new File([exifRaw], 'exif.jpg', { type: 'image/jpeg' }));
  fromImgForm.append('pageSize', 'fit');
  fromImgForm.append('orientation', 'auto');
  const { POST: fromImagePost } = await import('../src/app/api/pdf/from-image/route.ts');
  const fromImgResp = await fromImagePost(new NextRequest('http://localhost/api/pdf/from-image', { method: 'POST', body: fromImgForm }));
  assert.equal(fromImgResp.status, 200, 'from-image handles EXIF-rotated portrait JPEG');
  const fromImgPdf = await PDFDocument.load(new Uint8Array(await fromImgResp.arrayBuffer()));
  const fromImgSize = fromImgPdf.getPage(0).getSize();
  assert.ok(fromImgSize.width < fromImgSize.height, `EXIF portrait stays portrait (${fromImgSize.width}x${fromImgSize.height})`);

  // 3. Portrait PDF -> /api/pdf/to-pptx preserves aspect ratio (not stretched to 13.333x7.5)
  const portraitPdfDoc = await PDFDocument.create();
  portraitPdfDoc.addPage([400, 800]);
  const portraitBytes = await portraitPdfDoc.save();
  const pptxResp = await call('to-pptx', portraitBytes);
  assert.equal(pptxResp.status, 200, 'to-pptx succeeds for portrait PDF');
  const pptxZip = await JSZip.loadAsync(await pptxResp.arrayBuffer());
  const slideXml = await pptxZip.file('ppt/slides/slide1.xml')?.async('string');
  assert.ok(slideXml && slideXml.includes('<a:ext '), 'pptx contains slide image transform');
  const extMatch = slideXml.match(/<p:pic>[\s\S]*?<a:xfrm>\s*<a:off x="(\d+)" y="(\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>/);
  assert.ok(extMatch, 'pptx picture image extent present');
  const cx = Number(extMatch[3]);
  const cy = Number(extMatch[4]);
  assert.ok(cx > 0 && cy > 0 && cx < cy, `portrait slide maintains portrait extent (cx=${cx}, cy=${cy})`);

  // 4. Multi-column PDF -> /api/pdf/to-excel aligns columns (not all in Col A)
  const multiColPdf = await columnFixture(
    ['Date', 'Merchant', 'Amount'],
    [50, 220, 520],
    [['01/05/2026', 'Cloud Hosting', '199.00'], ['02/05/2026', 'Domain Renewal', '14.99']],
  );
  const excelResp = await call('to-excel', multiColPdf, { format: 'xlsx' });
  assert.equal(excelResp.status, 200, 'to-excel handles multi-column PDF');
  const excelZip = await JSZip.loadAsync(await excelResp.arrayBuffer());
  const sheetXml = await excelZip.file('xl/worksheets/sheet1.xml')?.async('string');
  assert.ok(sheetXml && sheetXml.includes('r="B') && sheetXml.includes('r="C'), 'to-excel populates columns B and C');

  // 5. AcroForm CheckBox + Dropdown + RadioGroup + vector checkmark via /api/pdf/fill
  const acroDoc = await PDFDocument.create();
  const acroPage = acroDoc.addPage([500, 700]);
  const acroForm = acroDoc.getForm();
  const textF = acroForm.createTextField('applicant_name');
  textF.addToPage(acroPage, { x: 40, y: 600, width: 150, height: 20 });
  const checkF = acroForm.createCheckBox('agree_terms');
  checkF.addToPage(acroPage, { x: 40, y: 560, width: 16, height: 16 });
  const dropF = acroForm.createDropdown('country');
  dropF.addOptions(['US', 'IN', 'UK']);
  dropF.addToPage(acroPage, { x: 40, y: 510, width: 120, height: 24 });
  const radioF = acroForm.createRadioGroup('plan');
  radioF.addOptionToPage('pro', acroPage, { x: 40, y: 460, width: 16, height: 16 });
  radioF.addOptionToPage('free', acroPage, { x: 80, y: 460, width: 16, height: 16 });
  const acroBytes = await acroDoc.save();

  const fillResp = await call('fill', acroBytes, {
    fields: JSON.stringify({ applicant_name: 'Alice', agree_terms: true, country: 'IN', plan: 'pro' }),
    textEntries: JSON.stringify([{ pageNumber: 1, x: 100, y: 120, text: '✓', fontSize: 16 }]),
  });
  assert.equal(fillResp.status, 200, `fill AcroForm all field types + checkmark: ${fillResp.status}`);
  const filledDoc = await PDFDocument.load(new Uint8Array(await fillResp.arrayBuffer()));
  assert.equal(filledDoc.getForm().getTextField('applicant_name').getText(), 'Alice');
  assert.equal(filledDoc.getForm().getCheckBox('agree_terms').isChecked(), true);
  assert.deepEqual(filledDoc.getForm().getDropdown('country').getSelected(), ['IN']);
  assert.equal(filledDoc.getForm().getRadioGroup('plan').getSelected(), 'pro');

  // 6. Rotated center watermark
  await okPdf('watermark', source, { text: 'CONFIDENTIAL', position: 'center', rotation: '45' });

  // 7. Repair truncated/corrupt-xref PDF
  const truncatedSource = Buffer.from(source).subarray(0, source.length - 120);
  await okPdf('repair', truncatedSource);

  // 8. /api/image/process binary streaming mode + backward-compatible JSON
  const { POST: imageProcessPost } = await import('../src/app/api/image/process/route.ts');
  const binForm = new FormData();
  binForm.append('image', new File([noisyPng], 'noisy.png', { type: 'image/png' }));
  binForm.append('format', 'webp');
  binForm.append('quality', '75');
  binForm.append('responseType', 'binary');
  const binResp = await imageProcessPost(
    new NextRequest('http://localhost/api/image/process', { method: 'POST', body: binForm }),
  );
  assert.equal(binResp.status, 200, 'binary responseType returns 200');
  assert.equal(binResp.headers.get('content-type'), 'image/webp');
  assert.ok(Number(binResp.headers.get('x-original-size')) === noisyPng.length, 'X-Original-Size matches input');
  const binBuf = Buffer.from(await binResp.arrayBuffer());
  assert.ok(Number(binResp.headers.get('x-processed-size')) === binBuf.length, 'X-Processed-Size matches raw buffer');
  assert.ok(binResp.headers.get('x-saved-bytes') !== null, 'X-Saved-Bytes header present');
  assert.ok(binResp.headers.get('x-saved-percent') !== null, 'X-Saved-Percent header present');
  const binMeta = await sharp(binBuf).metadata();
  assert.equal(binMeta.format, 'webp', 'binary payload decodes directly as webp');

  const acceptForm = new FormData();
  acceptForm.append('image', new File([noisyPng], 'noisy.png', { type: 'image/png' }));
  acceptForm.append('format', 'jpg');
  const acceptResp = await imageProcessPost(
    new NextRequest('http://localhost/api/image/process', {
      method: 'POST',
      headers: { Accept: 'image/*' },
      body: acceptForm,
    }),
  );
  assert.equal(acceptResp.status, 200);
  assert.equal(acceptResp.headers.get('content-type'), 'image/jpeg', 'Accept: image/* returns raw binary jpeg');
  const acceptMeta = await sharp(Buffer.from(await acceptResp.arrayBuffer())).metadata();
  assert.equal(acceptMeta.format, 'jpeg');

  // 9. Proxy same-origin + signed token verification on heavy API routes
  const { default: proxy } = await import('../src/proxy.ts');
  const directBotRes = proxy(new NextRequest('http://localhost/api/image/process', { method: 'POST' }));
  assert.equal(directBotRes.status, 403, 'direct bot POST /api/image/process blocked with 403');
  const spoofedOriginRes = proxy(
    new NextRequest('http://localhost/api/pdf/compress', {
      method: 'POST',
      headers: { Origin: 'http://localhost', Referer: 'http://localhost/tools/compress-pdf' },
    }),
  );
  assert.equal(spoofedOriginRes.status, 403, 'forged Origin without signed cookie blocked with 403');

  const uiPageRes = proxy(new NextRequest('http://localhost/tools/compress-image', { method: 'GET' }));
  assert.equal(
    uiPageRes.cookies.get('pp_api_token')?.value,
    undefined,
    'Public cacheable UI HTML route does not leak Set-Cookie pp_api_token'
  );

  const sessionRes = proxy(
    new NextRequest('http://localhost/api/session', {
      method: 'GET',
      headers: {
        Origin: 'http://localhost',
        Referer: 'http://localhost/tools/compress-image',
        'Sec-Fetch-Site': 'same-origin',
      },
    }),
  );
  const tokenCookie = sessionRes.cookies.get('pp_api_token')?.value;
  assert.ok(tokenCookie, 'GET /api/session sets signed pp_api_token cookie');

  const crossSiteRes = proxy(
    new NextRequest('http://localhost/api/image/process', {
      method: 'POST',
      headers: {
        Origin: 'https://evil.example',
        'Sec-Fetch-Site': 'cross-site',
        Cookie: `pp_api_token=${tokenCookie}`,
      },
    }),
  );
  assert.equal(crossSiteRes.status, 403, 'cross-site POST blocked even with cookie');

  const validUiApiRes = proxy(
    new NextRequest('http://localhost/api/image/process', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost',
        Referer: 'http://localhost/tools/compress-image',
        'Sec-Fetch-Site': 'same-origin',
        Cookie: `pp_api_token=${tokenCookie}`,
      },
    }),
  );
  assert.notEqual(validUiApiRes.status, 403, 'same-origin POST with signed cookie passes proxy auth');
}

// Verify tool aliases, redirects, metrics, and intelligent search ranking
const { allTools, allPdfTools, pdfToolGroups, platformStats, getToolBySlug, getToolById, searchTools, SUPPORTED_FILE_FORMATS } = await import('../src/lib/tools-data.ts');
const { organizationData } = await import('../src/lib/seo-config.ts');
assert.equal(platformStats.freeToolsLabel, `${allTools.length}+`);
assert.equal(platformStats.fileFormatsLabel, `${Math.floor(SUPPORTED_FILE_FORMATS.length / 10) * 10}+`);
assert.ok(!SUPPORTED_FILE_FORMATS.includes('EPUB') && !SUPPORTED_FILE_FORMATS.includes('ODT') && !SUPPORTED_FILE_FORMATS.includes('RTF'), 'format list omits converters we do not ship');
assert.ok(getToolBySlug('pdf-to-html'), 'PDF to HTML is in the live catalog');
assert.ok(getToolBySlug('upscale-pdf'), 'Upscale PDF is in the live catalog');
assert.equal(getToolBySlug('upscale-pdf')?.processing, 'client', 'Upscale PDF runs client-side');
  const toolPageClientSource = readFileSync(new URL('../src/components/layout/tool-page-client.tsx', import.meta.url), 'utf8');
  assert.match(toolPageClientSource, /toolId === 'upscale-pdf'/, 'Upscale PDF maps to the dedicated client workspace');
  assert.match(toolPageClientSource, /upscale-pdf-workspace/, 'Upscale PDF workspace is dynamically imported');
assert.equal(platformStats.freeWorkflowsLabel, '100%');
assert.equal(platformStats.accountWallsLabel, '0');
assert.equal(organizationData.telephone, '+91-79-2658-0100', 'global organizationData includes the published support telephone');
assert.equal(organizationData.contactPoint.telephone, '+91-79-2658-0100', 'global contactPoint includes the published support telephone');
assert.ok(allTools.length >= 155, `allTools count (${allTools.length}) matches >= 155`);
assert.ok(allPdfTools.length >= 95, `allPdfTools count (${allPdfTools.length}) matches >= 95`);
for (const slug of [
  'fill-sign-irs-w9-pdf',
  'amazon-fba-thermal-label-converter',
  'qbo-ofx-qfx-to-excel-csv',
  'uscis-pdf-packet-merger',
  'pdf-accessibility-checker',
  'capital-one-statement-to-excel',
  'amex-statement-to-excel',
  'sparkasse-statement-to-excel',
  'commbank-statement-to-excel',
  'rbc-bank-statement-to-excel',
  'local-folder-batch-processor',
  'ecommerce-product-photo-pack',
  'c2pa-ai-content-credentials-checker',
  'private-ai-pdf-contract-auditor',
]) {
  assert.ok(getToolBySlug(slug), `Tier-1 tool exists: ${slug}`);
}

const { parseOfxQboQfx, formatOfxCsv, SAMPLE_QBO_STATEMENT } = await import('../src/lib/ofx-qbo-parser.ts');
const parsedQbo = parseOfxQboQfx(SAMPLE_QBO_STATEMENT);
assert.equal(parsedQbo.transactions.length, 4, 'Sample QBO parses 4 transactions');
assert.equal(parsedQbo.currency, 'USD');
assert.ok(formatOfxCsv(parsedQbo, 'xero').startsWith('*Date,*Amount,Payee'), 'Xero CSV header valid');
assert.ok(formatOfxCsv(parsedQbo, 'quickbooks-3col').startsWith('Date,Description,Amount'), 'QBO CSV header valid');

const { PII_PATTERN_SPECS } = await import('../src/lib/pii-patterns.ts');
assert.ok(PII_PATTERN_SPECS.some((p) => p.type === 'ein' && new RegExp(p.regex.source).test('12-3456789')), 'EIN pattern matches');
assert.ok(PII_PATTERN_SPECS.some((p) => p.type === 'iban' && new RegExp(p.regex.source).test('DE89 3704 0044 0532 0130 00')), 'IBAN pattern matches');
const groupedPdfIds = new Set(pdfToolGroups.flatMap((g) => g.tools.map((t) => t.id)));
assert.equal(groupedPdfIds.size, allPdfTools.length, 'pdfToolGroups includes all PDF tools');
assert.ok(getToolBySlug('image-to-pdf'), 'image-to-pdf tool exists');
assert.ok(getToolBySlug('pdf-to-csv'), 'pdf-to-csv tool exists');
assert.equal(getToolById('pdf-merge')?.slug, 'merge-pdf');
assert.equal(getToolById('pdf-split')?.slug, 'split-pdf');

const mergeSearch = searchTools('pdf merge');
assert.ok(mergeSearch.length > 0);
assert.equal(mergeSearch[0].slug, 'merge-pdf', 'pdf merge ranks merge-pdf first');

const jpgPdfSearch = searchTools('jpg to pdf');
assert.ok(jpgPdfSearch.length > 0);
assert.equal(jpgPdfSearch[0].slug, 'image-to-pdf', 'jpg to pdf ranks image-to-pdf first');

// Verify comparisons integrity
const { comparisonPages } = await import('../src/lib/comparisons.ts');
assert.ok(comparisonPages.length >= 26, 'at least 26 comparisons registered');
for (const cmp of comparisonPages) {
  assert.ok(cmp.slug && cmp.title && cmp.description, `comparison ${cmp.slug} has title/description`);
  const tool = getToolBySlug(cmp.primaryToolSlug);
  assert.ok(tool, `comparison ${cmp.slug} references valid tool: ${cmp.primaryToolSlug}`);
}
assert.ok(comparisonPages.some(c => c.slug === 'pdfpixels-vs-pdf24-merge-pdf'), 'pdf24 merge comparison exists');
assert.ok(comparisonPages.some(c => c.slug === 'pdfpixels-vs-ilovepdf-split-pdf'), 'ilovepdf split comparison exists');
assert.ok(comparisonPages.some(c => c.slug === 'pdfpixels-vs-ilovepdf-word-to-pdf'), 'ilovepdf word-to-pdf comparison exists');

// Verify use cases integrity
const { useCasePages } = await import('../src/lib/use-cases.ts');
assert.ok(useCasePages.length >= 35, 'at least 35 use cases registered');
for (const uc of useCasePages) {
  assert.ok(uc.slug && uc.title && uc.description, `use case ${uc.slug} has title/description`);
  const tool = getToolBySlug(uc.targetToolSlug);
  assert.ok(tool, `use case ${uc.slug} references valid tool: ${uc.targetToolSlug}`);
}
assert.ok(useCasePages.some(u => u.slug === 'compress-pdf-for-uscis-upload'), 'uscis upload use case exists');
assert.ok(useCasePages.some(u => u.slug === 'bates-numbering-pdf-legal-filing'), 'bates numbering legal filing use case exists');
assert.ok(useCasePages.some(u => u.slug === 'combine-bank-statements-for-mortgage'), 'combine bank statements for mortgage use case exists');
assert.ok(!useCasePages.some(u => u.slug === 'upscale-pdf-quality-online-free'), 'upscale use case is consolidated into /tools/upscale-pdf');

// Verify SEO-Safe Ad Provider Configuration
const {
  AD_PROVIDER,
  getAdProvider,
  adsterraConfig,
  adsenseConfig,
  adsConfig,
  hasConfiguredAdSlot,
  getAdConfigSnapshot,
} = await import('../src/lib/ads-config.ts');
assert.ok(['adsterra', 'adsense', 'none'].includes(AD_PROVIDER), 'AD_PROVIDER is valid');
assert.equal(getAdProvider(), AD_PROVIDER, 'getAdProvider matches AD_PROVIDER');
assert.equal(adsConfig.enabled, AD_PROVIDER !== 'none', 'Global ads flag tracks AD_PROVIDER');
assert.ok(adsterraConfig.scriptHost.startsWith('https://'), 'Adsterra anti-adblock scriptHost configured');
assert.ok(adsterraConfig.slots.banner728x90.key && adsterraConfig.slots.banner300x250.key, 'Adsterra banner keys configured');
assert.ok(adsterraConfig.slots.banner468x60.key && adsterraConfig.slots.banner320x50.key, 'Adsterra 468x60 and 320x50 keys configured');
assert.ok(adsterraConfig.slots.banner160x600.key && adsterraConfig.slots.banner160x300.key, 'Adsterra skyscraper keys configured');
assert.ok(adsterraConfig.slots.nativeBanner.scriptSrc, 'Adsterra native banner configured');
assert.ok(adsterraConfig.slots.smartlink.url.startsWith('https://'), 'Adsterra smartlink fallback URL configured');
assert.ok(adsterraConfig.slots.socialBar.scriptSrc.startsWith('https://'), 'Adsterra socialBar script configured');
assert.ok(adsterraConfig.slots.popunder.scriptSrc.startsWith('https://'), 'Adsterra popunder script configured');
assert.equal(adsterraConfig.slots.popunder.enabled, process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_ENABLED === 'true', 'Popunder remains opt-in OFF by default');
assert.equal(adsterraConfig.slots.socialBar.enabled, process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_ENABLED === 'true', 'SocialBar remains opt-in OFF by default after header-overlap/title-hijack audit');
if (AD_PROVIDER !== 'none') {
  assert.ok(hasConfiguredAdSlot(), 'At least one active ad slot configured when ads are enabled');
}
assert.ok(!adsenseConfig.clientId || adsenseConfig.clientId.startsWith('ca-pub-'), 'AdSense client ID format valid');

const adSnapshot = getAdConfigSnapshot();
assert.ok(['adsterra', 'adsense', 'none'].includes(adSnapshot.provider), 'adSnapshot.provider is valid');
assert.equal(adSnapshot.provider, AD_PROVIDER, 'adSnapshot.provider matches AD_PROVIDER');
assert.equal(adSnapshot.enabled, AD_PROVIDER !== 'none', 'adSnapshot.enabled tracks provider');
assert.ok(adSnapshot.scriptHost.startsWith('https://') && !adSnapshot.scriptHost.endsWith('/'), 'adSnapshot.scriptHost is normalized HTTPS URL');
assert.ok(adSnapshot.fallbackScriptHost.startsWith('https://') && !adSnapshot.fallbackScriptHost.endsWith('/'), 'adSnapshot.fallbackScriptHost is normalized HTTPS URL');
assert.ok(adSnapshot.placements.includes('sidebar'), 'adSnapshot.placements supports sidebar');
for (const requiredPlacement of ['below-tool', 'post-download', 'in-article', 'sidebar', 'native', 'skyscraper', 'footer', 'anchor']) {
  assert.ok(adSnapshot.placements.includes(requiredPlacement), `adSnapshot.placements includes ${requiredPlacement}`);
}

// Regression: malformed Adsterra host / fallback / overlay URLs cleanly fall back to safe defaults
{
  const prevScriptHost = process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_HOST;
  const prevFallbackHost = process.env.NEXT_PUBLIC_ADSTERRA_FALLBACK_HOST;
  const prevNativeFallback = process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_FALLBACK_SCRIPT;
  const prevSmartlinkUrl = process.env.NEXT_PUBLIC_ADSTERRA_SMARTLINK_URL;
  const prevSocialBarScript = process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SCRIPT;
  const prevPopunderScript = process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_SCRIPT;
  try {
    const malformedUrls = [
      'https://bad host with spaces.com',
      'https://evil.com\'"><script>',
      'http://insecure.example.com',
      'https://',
      'javascript:alert(1)',
    ];
    for (let i = 0; i < malformedUrls.length; i++) {
      const badUrl = malformedUrls[i];
      process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_HOST = badUrl;
      process.env.NEXT_PUBLIC_ADSTERRA_FALLBACK_HOST = badUrl;
      process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_FALLBACK_SCRIPT = badUrl;
      process.env.NEXT_PUBLIC_ADSTERRA_SMARTLINK_URL = badUrl;
      process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SCRIPT = badUrl;
      process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_SCRIPT = badUrl;
      const mod = await import(`../src/lib/ads-config.ts?malformed=${i}`);
      assert.equal(mod.adsterraConfig.scriptHost, 'https://bauval.org', `malformed scriptHost (${badUrl}) falls back`);
      assert.equal(mod.adsterraConfig.fallbackScriptHost, 'https://www.highperformanceformat.com', `malformed fallbackScriptHost (${badUrl}) falls back`);
      assert.equal(mod.adsterraConfig.slots.nativeBanner.fallbackScriptSrc, '', `malformed native fallbackScriptSrc (${badUrl}) falls back to empty`);
      assert.equal(mod.adsterraConfig.slots.smartlink.url, 'https://araplhn.org/4/e2520ac9b4a8217fc6f4ca143b25a1a2', `malformed smartlink (${badUrl}) falls back`);
      assert.equal(mod.adsterraConfig.slots.socialBar.scriptSrc, 'https://bauval.org/14/4cb2c6ce7427559857aecec157fd016f', `malformed socialBar (${badUrl}) falls back`);
      assert.equal(mod.adsterraConfig.slots.popunder.scriptSrc, 'https://abscloud.org/1/893e27ddba5b4b20f76e839a457f8ca0', `malformed popunder (${badUrl}) falls back`);
    }
    process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_HOST = 'https://cdn-ads.example.com/';
    process.env.NEXT_PUBLIC_ADSTERRA_FALLBACK_HOST = 'https://fallback-ads.example.com/';
    process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_FALLBACK_SCRIPT = 'https://cdn-ads.example.com/native.js';
    const validMod = await import('../src/lib/ads-config.ts?valid-override=1');
    assert.equal(validMod.adsterraConfig.scriptHost, 'https://cdn-ads.example.com');
    assert.equal(validMod.adsterraConfig.fallbackScriptHost, 'https://fallback-ads.example.com');
    assert.equal(validMod.adsterraConfig.slots.nativeBanner.fallbackScriptSrc, 'https://cdn-ads.example.com/native.js');
  } finally {
    if (prevScriptHost === undefined) delete process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_HOST;
    else process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_HOST = prevScriptHost;
    if (prevFallbackHost === undefined) delete process.env.NEXT_PUBLIC_ADSTERRA_FALLBACK_HOST;
    else process.env.NEXT_PUBLIC_ADSTERRA_FALLBACK_HOST = prevFallbackHost;
    if (prevNativeFallback === undefined) delete process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_FALLBACK_SCRIPT;
    else process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_FALLBACK_SCRIPT = prevNativeFallback;
    if (prevSmartlinkUrl === undefined) delete process.env.NEXT_PUBLIC_ADSTERRA_SMARTLINK_URL;
    else process.env.NEXT_PUBLIC_ADSTERRA_SMARTLINK_URL = prevSmartlinkUrl;
    if (prevSocialBarScript === undefined) delete process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SCRIPT;
    else process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SCRIPT = prevSocialBarScript;
    if (prevPopunderScript === undefined) delete process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_SCRIPT;
    else process.env.NEXT_PUBLIC_ADSTERRA_POPUNDER_SCRIPT = prevPopunderScript;
  }
}

// Verify next.config.ts CSP allows external creative styles/fonts on non-embed routes only
const { default: nextConfig } = await import('../next.config.ts');
const headerRules = await nextConfig.headers();
const mainCspRule = headerRules.find((r) => r.source === '/((?!embed/).*)');
assert.ok(mainCspRule, 'next.config.ts defines /((?!embed/).*) header rule');
const mainCsp = mainCspRule.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
assert.match(mainCsp, /\bstyle-src\b[^;]*\bhttps:/i, 'Non-embed CSP style-src allows https:');
assert.match(mainCsp, /\bfont-src\b[^;]*\bhttps:/i, 'Non-embed CSP font-src allows https:');
const embedCspRule = headerRules.find((r) => r.source === '/embed/:path+');
assert.ok(embedCspRule, 'next.config.ts defines /embed/:path+ header rule');
const embedCsp = embedCspRule.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
assert.ok(!/\bstyle-src\b[^;]*\bhttps:/i.test(embedCsp), 'Embed CSP style-src remains restricted without https:');
assert.ok(!/\bfont-src\b[^;]*\bhttps:/i.test(embedCsp), 'Embed CSP font-src remains restricted without https:');

// Verify AdUnit suppresses all ads on /embed/* and legal routes, and renders responsive zero-CLS containers elsewhere
const { createElement } = await import('react');
const { renderToStaticMarkup } = await import('react-dom/server');
const { AdUnit, FooterAdStrip, ToolSkyscraperRail } = await import('../src/components/ads/ad-unit.tsx');
const allPlacements = ['below-tool', 'tool-rectangle', 'post-download', 'in-article', 'sidebar', 'native', 'skyscraper', 'footer', 'anchor'];
for (const suppressedPath of ['/embed/compress-pdf', '/privacy-policy', '/terms']) {
  globalThis.__ppMockPathname = suppressedPath;
  for (const placement of allPlacements) {
    assert.equal(renderToStaticMarkup(createElement(AdUnit, { placement })), '', `AdUnit never renders ${placement} on ${suppressedPath}`);
  }
  assert.equal(renderToStaticMarkup(createElement(FooterAdStrip)), '', `FooterAdStrip never renders on ${suppressedPath}`);
  assert.equal(renderToStaticMarkup(createElement(ToolSkyscraperRail)), '', `ToolSkyscraperRail never renders on ${suppressedPath}`);
}
globalThis.__ppMockPathname = '/tools/compress-pdf';
if (AD_PROVIDER !== 'none') {
  const belowToolMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'below-tool' }));
  assert.match(belowToolMarkup, /Advertisement/, 'below-tool AdUnit renders visible Advertisement caption');
  assert.match(belowToolMarkup, /aria-label="Advertisement"/, 'below-tool AdUnit renders Advertisement aria-label');
  assert.ok(
    belowToolMarkup.includes('min-h-[286px]') &&
      belowToolMarkup.includes('min-[728px]:min-h-[126px]'),
    'below-tool AdUnit enforces exact zero-CLS min-heights including frame chrome (skips $0.00 468x60)',
  );
  const sidebarMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'sidebar' }));
  assert.match(sidebarMarkup, /Advertisement/, 'sidebar AdUnit renders visible Advertisement caption');
  assert.ok(sidebarMarkup.includes('lg:min-h-[636px]') && sidebarMarkup.includes('max-w-[324px]'), 'sidebar AdUnit reserves exact desktop 160x600 and mobile 300x250 container');
  const nativeMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'native' }));
  assert.ok(
    nativeMarkup.includes('min-h-[286px]') &&
      nativeMarkup.includes('min-[728px]:min-h-[126px]'),
    'native AdUnit reserves responsive 728x90/300x250 container (skips $0.00 468x60)',
  );
  const toolRectMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'tool-rectangle' }));
  assert.match(toolRectMarkup, /Advertisement/, 'tool-rectangle AdUnit renders visible Advertisement caption');
  assert.ok(
    toolRectMarkup.includes('min-h-[286px]') && toolRectMarkup.includes('max-w-[324px]'),
    'tool-rectangle AdUnit reserves exact zero-CLS 300x250 container',
  );
  const { hasInlineFileUploadAd } = await import('../src/lib/tool-upload-layout.ts');
  assert.equal(hasInlineFileUploadAd('remove-background'), true, 'remove-background uses the shared FileUpload workspace');
  assert.equal(hasInlineFileUploadAd('pdf-compress'), true, 'pdf-compress uses the shared FileUpload workspace');
  assert.equal(hasInlineFileUploadAd('pdf-merge'), false, 'pdf-merge uses a custom upload workspace');
  assert.equal(hasInlineFileUploadAd('organize-pdf'), false, 'organize-pdf uses a custom upload workspace');
  const { isChunkLoadError } = await import('../src/lib/chunk-recovery.ts');
  assert.equal(
    isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'call')")),
    true,
    'isChunkLoadError detects webpack stale-chunk module factory TypeError',
  );
  assert.equal(isChunkLoadError(new Error('Invalid PDF password')), false, 'isChunkLoadError ignores non-chunk errors');
  const fileUploadSource = readFileSync(new URL('../src/components/layout/file-upload.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(fileUploadSource, /<AdUnit placement="tool-rectangle"/, 'FileUpload keeps ads away from Upload/Paste/Sample controls');
  const toolPageSource = readFileSync(new URL('../src/app/(default)/tools/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.match(toolPageSource, /<AdUnit placement="tool-rectangle"/, 'tool pages mount the 300x250 rectangle below the finished workspace');
  assert.match(toolPageSource, /id="direct-answer"/, 'tool pages expose a server-rendered direct answer for AEO');
  const widePostMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'post-download', wide: true }));
  assert.ok(
    widePostMarkup.includes('min-h-[286px]') &&
      widePostMarkup.includes('min-[728px]:min-h-[126px]'),
    'wide post-download AdUnit reserves horizontal 728x90/300x250 container (skips $0.00 468x60)',
  );
  const skyscraperMarkup = renderToStaticMarkup(createElement(ToolSkyscraperRail));
  assert.ok(skyscraperMarkup.includes('min-[1536px]:flex'), 'ToolSkyscraperRail reserves wide-desktop 160x600 rail without laptop overlap');
  assert.match(
    readFileSync(new URL('../src/components/ads/ad-unit.tsx', import.meta.url), 'utf8'),
    /min-\[500px\]:min-h-\[618px\]/,
    'skyscraper AdUnit reserves 160x600 container height',
  );
  const footerStripMarkup = renderToStaticMarkup(createElement(FooterAdStrip));
  assert.match(footerStripMarkup, /Advertisement/, 'FooterAdStrip renders leaderboard slot above footer');
  const { BottomAnchorAd } = await import('../src/components/ads/bottom-anchor-ad.tsx');
  assert.equal(renderToStaticMarkup(createElement(BottomAnchorAd)), '', 'BottomAnchorAd stays unmounted until client engagement');
  const anchorMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'anchor' }));
  assert.ok(
    anchorMarkup.includes('min-h-[50px]') &&
      anchorMarkup.includes('min-[728px]:min-h-[90px]'),
    'anchor AdUnit reserves compact 320x50/728x90 sticky container (skips $0.00 468x60)',
  );
  const bottomAnchorSource = readFileSync(new URL('../src/components/ads/bottom-anchor-ad.tsx', import.meta.url), 'utf8');
  assert.match(bottomAnchorSource, /closeAdvertisement/, 'BottomAnchorAd exposes an accessible dismiss control');
  assert.match(bottomAnchorSource, /data-footer-ad-strip|footerAdVisible/, 'BottomAnchorAd hides while the footer leaderboard is on screen');
  // Ensure post-download AdUnit is lazy by default (never eager-loads inside hidden blog wrappers)
  const postDownloadMarkup = renderToStaticMarkup(createElement(AdUnit, { placement: 'post-download' }));
  assert.ok(!postDownloadMarkup.includes('<iframe'), 'post-download AdUnit does not mount iframe eagerly without eager prop');
  const adUnitSource = readFileSync(new URL('../src/components/ads/ad-unit.tsx', import.meta.url), 'utf8');
  assert.match(adUnitSource, /9000\);/, 'Smartlink fallback waits 9000ms so delayed creatives are not replaced');
  assert.doesNotMatch(adUnitSource, /AdsterraNativeBanner|nativeBanner\.scriptSrc|data-pp-native/, 'The low-CPM Adsterra Native Banner is not loaded');
  assert.match(adUnitSource, /placement === 'native' \|\|\s*\(placement === 'post-download' && wide\)\s*\) \{[\s\S]{0,300}resolveLeaderboardSpec/, 'Native placement uses the leaderboard path');
  assert.match(adUnitSource, /containerWidth > 8/, 'AdUnit skips hidden zero-width slots so display:none sidebars never request ads');
  assert.match(adUnitSource, /if \(document\.querySelector\('iframe'\)\) return;/, 'Smartlink fallback does not wipe active iframes');
  assert.match(adUnitSource, /ResizeObserver/, 'AdUnit measures actual container width to avoid 728x90 overflow in narrow columns');
  assert.match(adUnitSource, /rootMargin: '700px 0px'/, 'AdUnit preloads creatives 700px before viewport entry for higher fill and viewability');
  assert.match(adUnitSource, /document\.visibilityState !== 'visible'/, 'Adsterra viewable refresh pauses on hidden tabs');
  assert.match(adUnitSource, /liveInViewRef\.current/, 'Adsterra viewable refresh requires live in-viewport state');
  assert.match(adUnitSource, /lastUserActivityTs/, 'Adsterra viewable refresh requires recent user activity');
  assert.match(adUnitSource, /MAX_VIEWABLE_REFRESHES = 3/, 'Adsterra viewable refresh caps total refreshes per slot');
  assert.ok(adsterraConfig.refreshSeconds === 0 || adsterraConfig.refreshSeconds >= 45, 'Adsterra refresh interval stays >= 45s or disabled');
  assert.ok(!adUnitSource.includes("Object.defineProperty(document, 'referrer'"), 'AdUnit must never spoof document.referrer');
  assert.match(adUnitSource, /\/ad-frame\.html\?k=/, 'AdUnit serves default Adsterra banners from real same-origin /ad-frame.html instead of about:srcdoc');
  const adFrameHtml = readFileSync(new URL('../public/ad-frame.html', import.meta.url), 'utf8');
  assert.match(adFrameHtml, /ALLOWED_SIZES/, 'ad-frame.html enforces explicit dimension allowlist');
  assert.match(adFrameHtml, /\^\[a-zA-Z0-9_-\]\{16,64\}\$/, 'ad-frame.html validates Adsterra zone key format');
  assert.ok(!adFrameHtml.includes("params.get('host')") && !adFrameHtml.includes("params.get('src')"), 'ad-frame.html never accepts arbitrary script URLs from query params');
  const toolResultBarSource = readFileSync(new URL('../src/components/layout/tool-result-bar.tsx', import.meta.url), 'utf8');
  assert.ok(
    toolResultBarSource.indexOf('ui.result.download') < toolResultBarSource.indexOf('<AdUnit placement="post-download"'),
    'ToolResultBar renders primary Download CTA above post-download ad slot',
  );
  const adOverlaysSource = readFileSync(new URL('../src/components/ads/ad-overlays.tsx', import.meta.url), 'utf8');
  assert.ok(!adOverlaysSource.includes('bannerVisible'), 'Social Bar is not permanently blocked by the cookie banner visibility flag');
  const blogPostSource = readFileSync(new URL('../src/app/(default)/blog/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.ok(!blogPostSource.includes('<AdUnit placement="post-download" />'), 'blog/[slug] uses lazy sidebar placement instead of post-download inside lg:hidden');
  // Prevent Satori multi-child div crash on /blog/[slug]/opengraph-image (caused HTTP 503 on all blog OG images)
  const ogImagesSource = readFileSync(new URL('../src/lib/og-images.tsx', import.meta.url), 'utf8');
  assert.ok(!ogImagesSource.includes('{date} · {post.readTime}'), 'og-images.tsx must interpolate date/readTime into a single child string for Satori');
  assert.match(ogImagesSource, /\{`\$\{date\} · \$\{post\.readTime\}`\}/, 'og-images.tsx renders single-string blog metadata line');
}

// Verify 100% toolContentMap coverage + Tier-1 Discover blog guides & cover dimensions
const { toolContentMap } = await import('../src/lib/tool-content-data.ts');
const { allTools: allToolsRegistry } = await import('../src/lib/tools-data.ts');
for (const tool of allToolsRegistry) {
  assert.ok(toolContentMap[tool.slug], `toolContentMap missing content for tool slug: ${tool.slug}`);
}
const {
  getAllBlogPosts,
  getBlogPostBySlug,
  getCoverDimensions,
  getPostsForTool,
  consolidatedBlogSlugs,
} = await import('../src/config/blog.ts');
assert.ok(getPostsForTool('edit-pdf').length >= 2, 'edit-pdf maps to curated blog guides');
for (const discoverSlug of [
  'qbo-ofx-qfx-to-excel-csv-quickbooks-import-fix',
  'uscis-immigration-court-pdf-upload-rules-2026',
  'convert-8-5x11-pdf-shipping-labels-to-4x6-thermal-printer',
]) {
  const post = getBlogPostBySlug(discoverSlug);
  assert.ok(post, `Discover guide ${discoverSlug} exists`);
  const dims = getCoverDimensions(post.coverImage);
  assert.ok(dims.width >= 1200, `Discover guide ${discoverSlug} cover must be >= 1200px wide`);
}

// Verify 100% of active blog posts meet Google Discover freshness, cover, and seoTitle invariants
const allActivePosts = getAllBlogPosts();
assert.ok(allActivePosts.length >= 50, `Expected >= 50 active blog posts, got ${allActivePosts.length}`);
for (const post of allActivePosts) {
  assert.ok(!consolidatedBlogSlugs.has(post.slug), `getAllBlogPosts() must exclude consolidated slug ${post.slug}`);
  assert.ok(post.dateModified && !Number.isNaN(new Date(post.dateModified).getTime()), `Blog post ${post.slug} has valid dateModified`);
  assert.ok(post.coverImage, `Blog post ${post.slug} has coverImage`);
  const coverPath = path.join(root, 'public', post.coverImage.replace(/^\/+/, ''));
  assert.ok(existsSync(coverPath), `Blog post ${post.slug} coverImage missing on disk: ${coverPath}`);
  const coverDims = getCoverDimensions(post.coverImage);
  assert.ok(coverDims.width >= 1200, `Blog post ${post.slug} cover width >= 1200px in map`);
  const actualMeta = await sharp(coverPath).metadata();
  assert.ok((actualMeta.width ?? 0) >= 1200, `Blog post ${post.slug} actual image width >= 1200px (got ${actualMeta.width})`);
  if (post.seoTitle !== undefined) {
    assert.ok(post.seoTitle.trim().length > 0 && post.seoTitle.length <= 65, `Blog post ${post.slug} seoTitle length (${post.seoTitle.length}) must be 1..65 chars`);
  }
}

// Verify llms.txt discovery links
const { buildLlmsTxt } = await import('../src/lib/llms-content.ts');
const llmsTxt = buildLlmsTxt();
assert.ok(llmsTxt.includes('/blog'), 'buildLlmsTxt() includes /blog');
assert.ok(llmsTxt.includes('/feed'), 'buildLlmsTxt() includes /feed');
assert.ok(llmsTxt.includes('/use-cases'), 'buildLlmsTxt() includes /use-cases');

// Verify /feed RSS 2.0 XML, <media:content>, positive <enclosure> byte lengths, and consolidated slug exclusion
const { GET: feedGet } = await import('../src/app/feed/route.ts');
const feedRes = await feedGet();
assert.equal(feedRes.status, 200, '/feed returns HTTP 200');
assert.match(feedRes.headers.get('content-type') || '', /application\/xml/, '/feed returns application/xml');
const feedXml = await feedRes.text();
assert.match(feedXml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/, '/feed starts with valid XML declaration');
assert.match(feedXml, /<rss\b[^>]*version="2\.0"[\s\S]*<channel>[\s\S]*<\/channel>[\s\S]*<\/rss>\s*$/, '/feed is valid RSS 2.0 structure');
assert.match(feedXml, /<media:content\b/, '/feed includes <media:content');
const feedItemsCount = (feedXml.match(/<item>/g) || []).length;
assert.equal(feedItemsCount, allActivePosts.length, `/feed item count (${feedItemsCount}) matches getAllBlogPosts() (${allActivePosts.length})`);
const enclosureMatches = [...feedXml.matchAll(/<enclosure\b[^>]*length="(\d+)"[^>]*>/g)];
assert.equal(enclosureMatches.length, feedItemsCount, 'Every /feed <item> includes <enclosure length="...">');
for (const m of enclosureMatches) {
  assert.ok(Number(m[1]) > 0, `/feed <enclosure> length must be > 0 (got ${m[1]})`);
}
for (const consolidatedSlug of consolidatedBlogSlugs) {
  assert.ok(!feedXml.includes(`/blog/${consolidatedSlug}`), `/feed excludes consolidated slug ${consolidatedSlug}`);
}

// Verify all REGIONAL_WORKFLOW_SLUGS surfaced in RegionPageView resolve via getBusinessWorkflow / getWorkflowRecipe
const regionViewSrc = readFileSync(path.join(root, 'src', 'components', 'seo', 'region-page-view.tsx'), 'utf8');
const regionAst = ts.createSourceFile('region-page-view.tsx', regionViewSrc, ts.ScriptTarget.ES2022, true);
let regionalWorkflowSlugs = [];
ts.forEachChild(regionAst, (node) => {
  if (ts.isVariableStatement(node)) {
    for (const decl of node.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === 'REGIONAL_WORKFLOW_SLUGS' && decl.initializer) {
        let init = decl.initializer;
        if (ts.isAsExpression(init)) init = init.expression;
        if (ts.isArrayLiteralExpression(init)) {
          regionalWorkflowSlugs = init.elements
            .filter((el) => ts.isStringLiteral(el))
            .map((el) => el.text);
        }
      }
    }
  }
});
assert.ok(regionalWorkflowSlugs.length >= 5, `Extracted REGIONAL_WORKFLOW_SLUGS from RegionPageView (${regionalWorkflowSlugs.length})`);
const { getBusinessWorkflow } = await import('../src/lib/workflows.ts');
const { getWorkflowRecipe } = await import('../src/lib/workflow-recipes.ts');
for (const wfSlug of regionalWorkflowSlugs) {
  assert.ok(
    Boolean(getBusinessWorkflow(wfSlug) || getWorkflowRecipe(wfSlug)),
    `Regional workflow slug resolves without 404: ${wfSlug}`,
  );
}

// Verify Google A2UI v1.0 surface builders, validator, /api/a2ui, /api/mcp, and discovery cards
const {
  A2UI_A2A_EXTENSION_URI,
  A2UI_BASIC_CATALOG_ID,
  A2UI_MIME_TYPE,
  A2UI_PROTOCOL_VERSION,
  buildPlatformLimitsA2uiSurface,
  buildToolDetailsA2uiSurface,
  buildToolSearchA2uiSurface,
  buildWorkflowRecommendationA2uiSurface,
} = await import('../src/lib/a2ui-surfaces.ts');
const { validateA2uiV10Messages } = await import('../src/lib/a2ui-validator.ts');

for (const bundle of [
  buildToolSearchA2uiSurface({ query: 'compress pdf under 2mb uscis' }),
  buildToolDetailsA2uiSurface({ slug: 'compress-pdf' }),
  buildWorkflowRecommendationA2uiSurface({ task: 'pacer federal court bates numbering merge' }),
  buildPlatformLimitsA2uiSurface(),
]) {
  const report = validateA2uiV10Messages(bundle.messages);
  assert.equal(report.valid, true, `A2UI v1.0 strict validation failed for ${bundle.intent}: ${JSON.stringify(report.errors)}`);
  assert.equal(report.errors.length, 0);
  assert.ok(report.surfaceIds.includes(bundle.surfaceId), `surface ${bundle.surfaceId} created`);
}

const a2uiRoute = await import('../src/app/api/a2ui/route.ts');
const a2uiDescriptorRes = await a2uiRoute.GET(new NextRequest('http://localhost/api/a2ui'));
assert.equal(a2uiDescriptorRes.status, 200);
const a2uiDescriptor = await a2uiDescriptorRes.json();
assert.equal(a2uiDescriptor.protocolVersion, A2UI_PROTOCOL_VERSION);
assert.equal(a2uiDescriptor.extensionUri, A2UI_A2A_EXTENSION_URI);
assert.ok(a2uiDescriptor.supportedCatalogIds.includes(A2UI_BASIC_CATALOG_ID));

// Test A2UI v1.0 ActionMessage round-trip + Accept: application/a2ui+json
const a2uiActionRes = await a2uiRoute.POST(
  new NextRequest('http://localhost/api/a2ui', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: A2UI_MIME_TYPE },
    body: JSON.stringify({
      version: '1.0',
      action: {
        name: 'get_tool_details',
        surfaceId: 'pdfpixels-test-src',
        sourceComponentId: 'inspectToolBtn',
        timestamp: new Date().toISOString(),
        context: { slug: 'merge-pdf' },
      },
      metadata: {
        a2uiRendererCapabilities: {
          '1.0': { supportedCatalogIds: [A2UI_BASIC_CATALOG_ID] },
        },
      },
    }),
  }),
);
assert.equal(a2uiActionRes.status, 200);
assert.match(a2uiActionRes.headers.get('content-type') || '', /application\/a2ui\+json/);
const rawA2uiActionMsgs = await a2uiActionRes.json();
assert.ok(Array.isArray(rawA2uiActionMsgs), 'Accept: application/a2ui+json returns raw message array');
assert.equal(validateA2uiV10Messages(rawA2uiActionMsgs).valid, true, 'ActionMessage response passes STRICT_VALIDATION');

// Test capability negotiation rejection (406)
const a2uiRejectRes = await a2uiRoute.POST(
  new NextRequest('http://localhost/api/a2ui', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      intent: 'search_tools',
      query: 'compress pdf',
      a2uiRendererCapabilities: { '1.0': { supportedCatalogIds: ['https://example.com/unknown.json'] } },
    }),
  }),
);
assert.equal(a2uiRejectRes.status, 406, 'Incompatible A2UI catalog returns 406');

// Test MCP render_a2ui_surface tool + a2ui:// resources
const mcpRoute = await import('../src/app/api/mcp/route.ts');
const mcpA2uiRes = await mcpRoute.POST(
  new NextRequest('http://localhost/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 42,
      method: 'tools/call',
      params: { name: 'render_a2ui_surface', arguments: { intent: 'recommend_workflow', task: 'sign contract pdf' } },
    }),
  }),
);
assert.equal(mcpA2uiRes.status, 200);
const mcpA2uiJson = await mcpA2uiRes.json();
const embeddedSurface = mcpA2uiJson.result.content.find((c) => c.type === 'resource' && c.resource?.mimeType === A2UI_MIME_TYPE);
assert.ok(embeddedSurface, 'MCP render_a2ui_surface embeds application/a2ui+json resource');
assert.equal(validateA2uiV10Messages(JSON.parse(embeddedSurface.resource.text)).valid, true, 'MCP embedded A2UI surface passes STRICT_VALIDATION');

for (const uri of ['a2ui://pdfpixels/tool-directory', 'a2ui://pdfpixels/platform-limits']) {
  const resRead = await mcpRoute.POST(
    new NextRequest('http://localhost/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 43, method: 'resources/read', params: { uri } }),
    }),
  );
  assert.equal(resRead.status, 200, `MCP resources/read ${uri}`);
  const payload = await resRead.json();
  assert.equal(payload.result.contents[0].mimeType, A2UI_MIME_TYPE);
  assert.equal(validateA2uiV10Messages(JSON.parse(payload.result.contents[0].text)).valid, true, `MCP resource ${uri} passes STRICT_VALIDATION`);
}

// Verify A2A Agent Card & MCP Server Card A2UI v1.0 declarations
const agentCard = JSON.parse(readFileSync(path.join(root, 'public', '.well-known', 'agent.json'), 'utf8'));
assert.ok(
  agentCard.capabilities.extensions.some((ext) => ext.uri === A2UI_A2A_EXTENSION_URI && ext.params.supportedCatalogIds.includes(A2UI_BASIC_CATALOG_ID)),
  'A2A agent card declares A2UI v1.0 extension and basic catalog',
);
const mcpCard = JSON.parse(readFileSync(path.join(root, 'public', '.well-known', 'mcp', 'server-card.json'), 'utf8'));
assert.equal(mcpCard.a2ui.protocolVersion, A2UI_PROTOCOL_VERSION);
assert.ok(mcpCard.tools.some((t) => t.name === 'render_a2ui_surface'), 'MCP server card lists render_a2ui_surface');

// Verify Wave 4 & Wave 5 new tools & QR matrix encoder
for (const newSlug of [
  'markdown-to-pdf',
  'html-to-pdf',
  'id-card-front-back-merger',
  'qr-code-generator',
  'image-to-svg',
]) {
  assert.ok(getToolBySlug(newSlug), `New flagship tool registered: ${newSlug}`);
}
for (const wave5Slug of ['organize-pdf', 'deskew-pdf', 'header-footer-pdf', 'upscale-pdf']) {
  const tool = getToolBySlug(wave5Slug);
  assert.ok(tool, `Wave 5 competitive tool registered: ${wave5Slug}`);
  assert.equal(tool.processing, 'client', `Wave 5 tool runs client-side: ${wave5Slug}`);
}
assert.equal(getToolBySlug('reorder-pdf-pages')?.processing, 'client', 'reorder-pdf-pages runs client-side');
const { encodeQrMatrix } = await import('../src/lib/qr-encoder.ts');
const qrGrid = encodeQrMatrix('https://www.pdfpixels.com');
assert.ok(Array.isArray(qrGrid) && qrGrid.length >= 21 && qrGrid.length === qrGrid[0].length, 'QR encoder builds square module matrix');
assert.equal(qrGrid[0][0], true, 'QR finder top-left corner dark');
assert.equal(qrGrid[0][6], true, 'QR finder top-right outer border dark');

// Verify ratings GET validation
const ratingsRoute = await import('../src/app/api/ratings/route.ts');
const ratingGetRes = await ratingsRoute.GET(new NextRequest('http://localhost/api/ratings?tool=compress-pdf'));
assert.equal(ratingGetRes.status, 200, 'GET /api/ratings?tool=compress-pdf returns 200');
const ratingGetJson = await ratingGetRes.json();
assert.equal(ratingGetJson.ok, true);
assert.equal(ratingGetJson.toolSlug, 'compress-pdf');

// Verify Authority / Backlink assets: 17 embed widgets + CC BY 4.0 datasets + vector badge
const { EMBED_TOOLS, resolveEmbedToolSpec } = await import('../src/lib/embed-tools.ts');
assert.equal(EMBED_TOOLS.length, 17, 'EMBED_TOOLS registers 17 ad-free embeddable widgets');
for (const embedSlug of [
  'organize-pdf',
  'deskew-pdf',
  'header-footer-pdf',
  'id-card-front-back-merger',
  'qr-code-generator',
]) {
  assert.ok(resolveEmbedToolSpec(embedSlug), `New embed widget resolves cleanly: ${embedSlug}`);
}
for (const dataFile of [
  'jpeg-webp-compression-benchmark-2026.csv',
  'jpeg-webp-compression-benchmark-2026.json',
  'client-side-vs-cloud-pdf-benchmark-2026.csv',
  'client-side-vs-cloud-pdf-benchmark-2026.json',
  'email-portal-pdf-size-limits-2026.csv',
  'email-portal-pdf-size-limits-2026.json',
]) {
  assert.ok(existsSync(path.join(root, 'public', 'data', dataFile)), `Open dataset exists: public/data/${dataFile}`);
}
assert.ok(existsSync(path.join(root, 'public', 'badge', 'pdfpixels-free-tools.svg')), 'Embed attribution SVG badge exists');

const healthRoute = await import('../src/app/api/health/route.ts');
const healthRes = await healthRoute.GET(new Request('http://localhost/api/health'));
const healthJson = await healthRes.json();
assert.ok(['ok', 'degraded'].includes(healthJson.status), 'GET /api/health returns ok or degraded');
assert.equal(typeof healthJson.engines?.ghostscript, 'boolean', 'health reports Ghostscript availability');
assert.equal(typeof healthJson.engines?.tesseractNative, 'boolean', 'health reports native Tesseract availability');
assert.equal(healthJson.engines?.tesseractJsFallback, true, 'health documents Tesseract.js fallback');
assert.equal(healthJson.mcp?.processesFiles, false, 'health states MCP does not process files');
assert.equal(healthJson.mcp?.role, 'discovery', 'health MCP role is discovery');
assert.equal(healthRes.status, 200, 'health stays 200 so uptime probes keep the site up');
if (healthJson.engines.ghostscript) assert.equal(healthJson.status, 'ok');
else if (!process.env.PDF_COMPRESSOR_URL) {
  assert.equal(healthJson.status, 'degraded');
  assert.equal((await healthRoute.GET(new Request('http://localhost/api/health?strict=1'))).status, 503);
}

const { buildOpenApiSpec } = await import('../src/lib/openapi-spec.ts');
const openApi = buildOpenApiSpec();
assert.equal(openApi.openapi, '3.1.0');
assert.ok(openApi.paths['/api/health']?.get?.responses?.['503'], 'OpenAPI health documents 503 degraded engines');
assert.ok(openApi.paths['/api/pdf/extract'], 'OpenAPI documents /api/pdf/extract');
assert.ok(openApi.paths['/api/pdf/to-html'], 'OpenAPI documents /api/pdf/to-html');
assert.ok(openApi.paths['/api/pdf/to-markdown'], 'OpenAPI documents /api/pdf/to-markdown');
assert.ok(openApi.paths['/api/pdf/ocr'], 'OpenAPI documents /api/pdf/ocr');
assert.ok(openApi.paths['/api/ai'], 'OpenAPI documents /api/ai');
assert.ok(Object.keys(openApi.paths).length >= 50, 'OpenAPI covers the live processing catalog');
assert.match(openApi.paths['/api/mcp'].post.description, /does not process uploaded files/i);

const { getChromeDictionary, localeToolHref } = await import('../src/lib/locale-chrome.ts');
const { getWorkspaceExtra } = await import('../src/lib/locale-workspace-extra.ts');
assert.equal(getChromeDictionary('pt').tools, 'Ferramentas', 'Portuguese chrome translates the Tools nav label');
assert.equal(getChromeDictionary('ja').myFiles, 'マイファイル', 'Japanese html lang maps to Japanese chrome copy');
assert.equal(localeToolHref('pt', 'compress-pdf'), '/pt/tools/compress-pdf', 'Portuguese chrome links stay on localized tool URLs');
assert.equal(getWorkspaceExtra('pt').wmPresets[0], 'CONFIDENCIAL', 'Portuguese watermark presets use Brazilian copy');
const pdfToolsWorkspaceSource = readFileSync(new URL('../src/components/layout/pdf-tools-workspace.tsx', import.meta.url), 'utf8');
assert.match(pdfToolsWorkspaceSource, /extra\.wmPresets/, 'PDF tools workspace reads localized watermark presets');
assert.match(readFileSync(new URL('../src/components/layout/root-document-shell.tsx', import.meta.url), 'utf8'), /<Navigation lang=\{lang\} \/>/, 'Root shell passes html lang into navigation');

// Client bundles read slim indexes; make sure they match the full sources.
{
  const localized = await import('../src/lib/localized-tools.ts');
  const index = await import('../src/lib/localized-tool-index.ts');
  for (const locale of localized.LOCALIZED_LOCALES) {
    for (const slug of localized.LOCALIZED_TOOL_SLUGS) {
      assert.equal(index.getLocalizedToolName(locale, slug), localized.getLocalizedTool(locale, slug).name, `localized-tool-index.ts name for ${locale}/${slug}`);
    }
  }
  for (const file of ['lib/locale-chrome.ts', 'lib/locale-chrome-extra.ts', 'components/layout/workflow-chain-bar.tsx']) {
    assert.ok(!readFileSync(new URL('../src/' + file, import.meta.url), 'utf8').includes("'@/lib/localized-tools'"), file + ' must not pull localized-tools into the client bundle');
  }
}

// Raster budgets keep ordinary pages at 300 DPI and scale down large jobs.
{
  const { chooseDocumentDpi, capPageDpi } = await import('../src/lib/pdf-raster-budget.ts');
  const a4 = { width: 595, height: 842 };
  assert.equal(chooseDocumentDpi([a4, a4, a4], { totalPixels: 110_000_000 }), 300);
  assert.ok(chooseDocumentDpi(Array(100).fill(a4), { totalPixels: 110_000_000 }) < 300);
  assert.ok(capPageDpi({ width: 3000, height: 4000 }, 300) < 150);
  const { parsePageRangeInput } = await import('../src/lib/locale-pdf-pages-ui.ts');
  assert.deepEqual(parsePageRangeInput('1, 3-5, 4', 10), { ok: true, param: '1,3-5,4', count: 4 });
  assert.equal(parsePageRangeInput('12', 10).ok, false);
}

// Meta descriptions end on a complete sentence.
{
  const { ensureMetaDescription } = await import('../src/lib/seo.ts');
  const { buildToolSeoMetadata } = await import('../src/lib/tool-seo.ts');
  for (const tool of allToolsRegistry) {
    const { description } = buildToolSeoMetadata(tool, toolContentMap[tool.slug]?.supportedFormats);
    assert.ok(description.length >= 150 && description.length <= 160, `${tool.slug} description length ${description.length}`);
    assert.doesNotMatch(description, /(Works in|Works on|Free to|Works in current( desktop)?)\.$/, `${tool.slug}: ${description}`);
  }
  assert.doesNotMatch(ensureMetaDescription('x'.repeat(20) + ' short description that is free to use for everyone who needs a quick document conversion today.'), /Works in\.$/);
}

// Unicode text, rotated placement and international statements
{
  const textOf = async (bytes, pageNo = 1) => {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
    const page = await doc.getPage(pageNo);
    const vp = page.getViewport({ scale: 1 });
    const items = (await page.getTextContent()).items.filter((it) => 'str' in it && it.str.trim())
      .map((it) => ({ str: it.str, tx: pdfjs.Util.transform(vp.transform, it.transform) }));
    await doc.destroy();
    return { items, text: items.map((i) => i.str).join(''), vp };
  };
  const jpMark = await watermarkPdfClient(rotWatermarkFile, { text: '社外秘', opacity: 0.5, color: '#808080', fontSize: 40, position: 'center', rotation: 45 });
  assert.match((await textOf(jpMark.bytes)).text, /社外秘/, 'Japanese watermark survives export');
  writeFileSync(path.join(out, 'unicode-watermark.pdf'), jpMark.bytes);

  const jpSigned = await signPdfClient(rotWatermarkFile, { signatureDataUrl: tinySigDataUrl, pageNumber: 1, x: 60, y: 80, width: 120, height: 60, dateText: '日付: 2026/12/31', includeAuditTrail: true, signerName: '山田太郎', locale: 'jp' });
  assert.match((await textOf(jpSigned.bytes)).text, /日付/);
  const audit = (await textOf(jpSigned.bytes, 5)).text;
  assert.match(audit, /山田太郎/);
  assert.match(audit, /電子署名/);
  writeFileSync(path.join(out, 'unicode-signed.pdf'), jpSigned.bytes);

  const numbered = await okPdf('add-page-numbers', rotSource, { format: 'ページ {n} / {total}', position: 'bottom-left', margin: '30' });
  for (let i = 1; i <= 4; i++) {
    const { items, text, vp } = await textOf(numbered, i);
    assert.match(text.replace(/\s/g, ''), new RegExp(`ページ${i}/4`));
    assert.ok(Math.abs(items[0].tx[4] - 30) < 2 && Math.abs(items[0].tx[5] - (vp.height - 30)) < 2, `page number placed on /Rotate ${rotAngles[i - 1]}`);
  }

  const uniFilled = await okPdf('fill', rotSource, { textEntries: JSON.stringify([1, 2, 3, 4].map((n) => ({ pageNumber: n, x: 50, y: 100, text: 'Łódź Привет 東京 €5', fontSize: 12 }))) });
  for (let i = 1; i <= 4; i++) {
    const { items, text } = await textOf(uniFilled, i);
    assert.match(text, /Łódź Привет 東京 €5/);
    assert.ok(Math.abs(items[0].tx[4] - 50) < 2 && Math.abs(items[0].tx[5] - 112) < 2, `fill text placed on /Rotate ${rotAngles[i - 1]}`);
  }
  writeFileSync(path.join(out, 'unicode-filled.pdf'), uniFilled);
  const uniForm = await okPdf('fill', formBytes, { fields: JSON.stringify({ name: '山田太郎' }) });
  assert.equal((await PDFDocument.load(uniForm)).getForm().getTextField('name').getText(), '山田太郎');

  const cropped = await PDFDocument.load(await okPdf('crop', rotSource, { top: '100' }));
  const cropBoxes = cropped.getPages().map((p) => { const b = p.getCropBox(); return [b.x, b.y, b.width, b.height].map(Math.round).join(','); });
  assert.deepEqual(cropBoxes, ['0,0,400,500', '100,0,300,600', '0,100,400,500', '0,0,300,600']);

  const intl = (rows) => parseBankStatement(rows).transactions.map((t) => `${t.debit}/${t.credit}`);
  assert.deepEqual(intl(['Date\tLibellé\tDébit\tCrédit', '02/03/2026\tPRLV EDF\t150,00\t', '03/03/2026\tVIR SALAIRE\t\t2 500,00']), ['150.00/', '/2500.00']);
  assert.deepEqual(intl(['Buchung\tValuta\tVorgang\tSoll\tHaben', '02.03.\t02.03.\tStrom\t150,00\t', '03.03.\t03.03.\tFirma\t\t2.500,00']), ['150.00/', '/2500.00']);
  assert.deepEqual(intl(['02/03/2026 MERCADO 150,00 D 850,00 C', '03/03/2026 TED 2.500,00 C 3.350,00 C']), ['150.00/', '/2500.00']);
  assert.deepEqual(intl(['日付\tお取引内容\tお支払金額\tお預り金額\t残高', '2026年3月2日\t電気料金\t800\t\t85,000', '2026年3月3日\t給与\t\t250,000\t335,000']), ['800.00/', '/250000.00']);
  const ptExport = await call('bank-statement-to-excel', null, { format: 'csv', locale: 'pt', transactions: JSON.stringify([{ date: '01/01/2026', description: 'X', debit: '1.234,50', credit: '', balance: '' }]) });
  const ptCsv = await ptExport.text();
  assert.match(ptCsv, /Data,Descrição/);
  assert.match(ptCsv, /1234\.50/);

  const body = async (res) => { assert.equal(res.status, 200, res.status === 200 ? '' : await res.text()); return new Uint8Array(await res.arrayBuffer()); };
  const twoLines = (await textOf(await body(await callAny('pdf/from-text', null, null, null, { text: 'First line\nSecond line' })))).items;
  assert.ok(twoLines[1].tx[5] > twoLines[0].tx[5], 'text to PDF keeps line breaks');
  const jpText = await body(await callAny('pdf/from-text', null, null, null, { text: '日本語のテキストです。'.repeat(20) }));
  assert.ok((await textOf(jpText)).items.length > 2, 'Japanese text wraps');
  const csvPdf = await body(await callAny('pdf/from-excel', Buffer.from('Имя;Цена\nТовар;10,5\n'), 'a.csv', 'text/csv'));
  assert.deepEqual((await textOf(csvPdf)).items.map((i) => i.str), ['Имя', 'Цена', 'Товар', '10,5']);
  const jpDocx = new JSZip();
  jpDocx.file('word/document.xml', '<w:document><w:body><w:p><w:pPr><w:pStyle w:val="Ttulo1"/></w:pPr><w:r><w:t>報告書</w:t></w:r></w:p><w:p><w:r><w:t>本文です</w:t></w:r></w:p></w:body></w:document>');
  assert.match((await textOf(await body(await callAny('pdf/from-word', await jpDocx.generateAsync({ type: 'uint8array' }), 'a.docx', 'application/octet-stream')))).text, /報告書.*本文です/);
  const { pptxBufferToPdf } = await import('../src/lib/office-pdf-fallback.ts');
  const jpPptx = new JSZip();
  jpPptx.file('ppt/slides/slide1.xml', '<p:sld><a:p><a:r><a:t>発表</a:t></a:r></a:p><a:p><a:r><a:t>内容</a:t></a:r></a:p></p:sld>');
  assert.match((await textOf(await pptxBufferToPdf(await jpPptx.generateAsync({ type: 'uint8array' }), '資料'))).text, /発表/);

  const { bidiSegments } = await import('../src/lib/pdf-shaped-text.ts');
  assert.deepEqual(bidiSegments('سعر 1,250 ريال', true).map((s) => s.text.trim()), ['ريال', '1,250', 'سعر']);
  const shaped = await body(await callAny('pdf/from-text', null, null, null, { text: 'भारत देश ₹500\nمرحبا بالعالم' }));
  const shapedDoc = await PDFDocument.load(shaped);
  const fontNames = shapedDoc.context.enumerateIndirectObjects().map(([, o]) => o.toString()).join(' ');
  assert.match(fontNames, /NotoSansDevanagari/);
  assert.match(fontNames, /NotoSansArabic/);
  const shapedItems = (await textOf(shaped)).items;
  assert.match(shapedItems.map((i) => i.str).join(''), /[भ][\s\S]*500/);
  assert.ok(shapedItems.some((i) => /[\u0600-\u06FF\uFB50-\uFEFF]/.test(i.str) && i.tx[4] > 300), 'Arabic paragraph is right-aligned');
}

// Page placement, flattening and image extraction
{
  const d = await PDFDocument.create();
  const font = await d.embedFont(StandardFonts.Helvetica);
  for (const angle of [0, 90, 180, 270]) {
    const p = d.addPage([400, 600]);
    p.setRotation(degrees(angle));
    p.drawText(`R${angle}`, { x: 100, y: 100, size: 20, font, rotate: degrees(angle) });
  }
  d.addPage([400, 600]);
  const src = await d.save();
  const resized = await pdfjs.getDocument({ data: new Uint8Array(await okPdf('resize', src, { sheet: 'a4' })), useSystemFonts: true }).promise;
  assert.equal(resized.numPages, 5);
  for (let i = 1; i <= 4; i++) {
    const page = await resized.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const item = (await page.getTextContent()).items.find((it) => it.str);
    const m = pdfjs.Util.transform(vp.transform, item.transform);
    assert.ok(m[0] > 0 && Math.abs(m[1]) < 0.01, `resized page ${i} stays upright`);
  }
  await resized.destroy();
  assert.equal((await PDFDocument.load(await okPdf('n-up', src, { layout: '4' }))).getPageCount(), 2);
  const label = await PDFDocument.load(await okPdf('crop-shipping-label', src, { preset: 'usps' }));
  assert.equal(label.getPage(0).getWidth(), 288);

  const f = await PDFDocument.create();
  const fp = f.addPage([400, 400]);
  const cb = f.getForm().createCheckBox('empty');
  cb.addToPage(fp, { x: 20, y: 20, width: 20, height: 20 });
  cb.acroField.getWidgets()[0].dict.lookup(PDFName.of('AP')).lookup(PDFName.of('N')).delete(PDFName.of('Off'));
  const ap = f.context.register(f.context.stream('0 1 0 rg 50 50 20 20 re f', { Type: 'XObject', Subtype: 'Form', BBox: [50, 50, 70, 70] }));
  fp.node.addAnnot(f.context.register(f.context.obj({ Type: 'Annot', Subtype: 'Stamp', Rect: [100, 100, 200, 200], AP: { N: ap } })));
  const flatRes = await call('flatten', await f.save({ updateFieldAppearances: false }));
  assert.equal(flatRes.status, 200);
  assert.equal(flatRes.headers.get('x-flattened-annotations'), '1');

  const mixed = await PDFDocument.create();
  const mp = mixed.addPage([400, 400]);
  mixed.getForm().createTextField('n').addToPage(mp, { x: 20, y: 300, width: 200, height: 24 });
  mixed.getForm().createTextField('c').addToPage(mp, { x: 20, y: 250, width: 200, height: 24 });
  const mixedFilled = await okPdf('fill', await mixed.save(), { fields: JSON.stringify({ n: 'राहुल', c: 'Delhi' }) });
  assert.match((await extractPdfLines(Buffer.from(await okPdf('flatten', mixedFilled)))).join(' '), /Delhi/);

  const im = await PDFDocument.create();
  const alphaPng = await sharp({ create: { width: 40, height: 40, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 0.5 } } }).png().toBuffer();
  im.addPage().drawImage(await im.embedPng(alphaPng), { x: 0, y: 0, width: 40, height: 40 });
  const exRes = await callAny('pdf/extract-images', await im.save(), 'a.pdf', 'application/pdf');
  assert.equal(exRes.headers.get('x-images-extracted'), '1', 'soft mask is merged into its image');
  const exZip = await JSZip.loadAsync(await exRes.arrayBuffer());
  assert.ok((await sharp(await Object.values(exZip.files)[0].async('nodebuffer')).metadata()).hasAlpha);

  const { enhanceScan } = await import('../src/lib/scan-enhance.ts');
  const px = new Uint8ClampedArray(200 * 200 * 4).fill(200);
  for (let i = 0; i < 200 * 10; i++) px.fill(40, (100 * 200 + i) * 4, (100 * 200 + i) * 4 + 3);
  enhanceScan(px, 200, 200, 'bw');
  assert.equal(px[0], 255, 'paper stays white in black and white mode');
  assert.equal(px[105 * 200 * 4], 0);
}

// Lossless metadata, DPI, background color and custom redaction terms
{
  const im = await import('../src/lib/image-metadata.ts');
  const exif = { IFD0: { Make: 'Canon', Model: 'R6' }, IFD2: { ExposureTime: '1/250', ISOSpeedRatings: '400' }, IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '10/1 30/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '20/1 0/1 0/1' } };
  const pixels = (b) => sharp(b).raw().toBuffer();
  for (const fmt of ['jpeg', 'png', 'webp']) {
    const base = () => sharp({ create: { width: 64, height: 48, channels: 3, background: '#3366aa' } })[fmt]();
    const src = new Uint8Array(await base().withMetadata({ orientation: 6, density: 150 }).withExifMerge(exif).toBuffer());
    const meta = im.readImageMeta(src);
    assert.deepEqual(meta.gps, { lat: -10.5, lon: 20 });
    assert.ok(meta.entries.some((e) => e.value === '1/250 s') && meta.entries.some((e) => e.value === 'Canon'));
    const clean = im.stripImageMeta(src);
    const after = im.readImageMeta(clean);
    assert.equal(after.gps, null);
    assert.equal(after.orientation, 6);
    assert.ok(!after.entries.some((e) => e.category === 'Camera'));
    assert.deepEqual(await pixels(clean), await pixels(src));
    for (const input of [src, new Uint8Array(await base().toBuffer())]) {
      const out = im.setImageDpi(input, 200);
      assert.equal(im.readImageMeta(out).dpi, 200);
      if (fmt !== 'webp') assert.equal((await sharp(out).metadata()).density, 200);
      assert.deepEqual(await pixels(out), await pixels(input));
    }
    const tagged = im.writeImageMeta(src, { title: 'T', author: 'Asha', copyright: 'C', description: 'D', software: '' });
    assert.ok(im.readImageMeta(tagged).entries.some((e) => e.value === 'Asha'));
    if (fmt === 'jpeg') assert.equal(im.padJpeg(src, 10240).length, 10240);
  }
  const clear = await sharp({ create: { width: 16, height: 16, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  const flat = await (await callAny('image/process', clear, 'a.png', 'image/png', { format: 'jpg', background: '#ff0000' })).json();
  const px = await pixels(Buffer.from(flat.imageUrl.split(',')[1], 'base64'));
  assert.ok(px[0] > 240 && px[1] < 15, 'custom JPEG background');

  const { customTermSpecs } = await import('../src/lib/pii-patterns.ts');
  assert.deepEqual(customTermSpecs('rahul, a.b', false).map((s) => s.label), ['rahul', 'a.b']);
  assert.equal('Rahul rahulan (rahul)'.match(customTermSpecs('rahul', true)[0].regex).length, 2);

  const { otsuThreshold, toMonochrome } = await import('../src/lib/canvas-effects.ts');
  const d = new Uint8ClampedArray([50, 50, 50, 255, 200, 200, 200, 255]);
  toMonochrome(d, 2, 1, 'threshold', { threshold: otsuThreshold(d), contrast: 0, brightness: 0, invert: false });
  assert.deepEqual([d[0], d[4]], [0, 255]);
}

await (await import('./test-review-regressions.mjs')).runReviewRegressions(call);

console.log('Recent-tool regressions passed (including Google A2UI v1.0 strict conformance). PDF fixtures:', out);
