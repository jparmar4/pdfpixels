// Regression checks for PDF conversion and optimization: node scripts/test-pdf-convert.mjs
import { registerHooks } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { PDFDocument, PDFName, PDFDict, PDFString, StandardFonts } from 'pdf-lib';
import { NextRequest } from 'next/server.js';
import JSZip from 'jszip';
import sharp from 'sharp';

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
    if (url.endsWith('.ts') && !url.includes('node_modules')) {
      return {
        format: 'module', shortCircuit: true,
        source: ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
          compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
        }).outputText,
      };
    }
    return next(url, context);
  },
});

async function call(route, bytes, fields = {}) {
  const form = new FormData();
  if (bytes) form.append('file', new File([bytes], 'sample.pdf', { type: 'application/pdf' }));
  for (const [k, v] of Object.entries(fields)) form.append(k, v instanceof Blob ? v : String(v));
  const { POST } = await import(`../src/app/api/pdf/${route}/route.ts`);
  return POST(new NextRequest(`http://localhost/api/pdf/${route}`, { method: 'POST', body: form }));
}
async function ok(route, bytes, fields) {
  const res = await call(route, bytes, fields);
  assert.equal(res.status, 200, `${route}: ${res.status === 200 ? '' : await res.text()}`);
  return res;
}
const zipText = async (res, name) => (await JSZip.loadAsync(await res.arrayBuffer())).file(name).async('string');

async function report() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const draw = (page, text, x, y, size = 11) => page.drawText(text, { x, y, size, font });
  const chrome = (page, n) => { draw(page, 'Acme Internal Report', 60, 760); draw(page, String(n), 300, 30); };
  const p1 = doc.addPage([612, 792]);
  chrome(p1, 1);
  draw(p1, 'Quarterly Review', 60, 700, 24);
  draw(p1, 'Revenue for the third quarter grew strongly across every region because', 60, 660);
  draw(p1, 'enterprise customers renewed their annual subscriptions early this year.', 60, 645);
  draw(p1, '•', 78, 610); draw(p1, 'Opened two offices', 96, 610);
  draw(p1, '•', 78, 595); draw(p1, 'Reduced delivery time', 96, 595);
  draw(p1, '3.', 78, 560); draw(p1, 'Approve the budget', 96, 560);
  draw(p1, '4.', 78, 545); draw(p1, 'Hire more engineers', 96, 545);
  const rows = [['Region', 'Manager', 'Revenue', 'Growth'], ['North', 'Sarah Collins', '$1,920,400', '14.2%'],
    ['Western Europe', 'Lukas Weber', '$1,410,250', '11.8%'], ['Asia', 'Priya Nair', '$980,600', '-2.1%']];
  rows.forEach((r, i) => r.forEach((c, j) => draw(p1, c, [60, 150, 280, 400][j], 500 - i * 24)));
  const p2 = doc.addPage([612, 792]);
  chrome(p2, 2);
  draw(p2, 'Outlook', 60, 700, 18);
  draw(p2, 'The finance committee will review hedging coverage again in January.', 60, 670);
  draw(p2, 'Inventory levels were raised ahead of the holiday season in all markets.', 60, 640);
  return doc.save();
}

const pdf = await report();

const { markdown } = await (await ok('to-markdown', pdf)).json();
assert.match(markdown, /^# Quarterly Review/);
assert.match(markdown, /because enterprise customers/);
assert.match(markdown, /- Opened two offices\n- Reduced delivery time/);
assert.match(markdown, /3\. Approve the budget\n4\. Hire more engineers/);
assert.match(markdown, /\| Western Europe \| Lukas Weber \| \$1,410,250 \| 11\.8% \|/);
assert.doesNotMatch(markdown, /Acme Internal Report/);

const { html } = await (await ok('to-html', pdf)).json();
assert.match(html, /<ol start="3">/);
assert.match(html, /<th>Region<\/th>/);
assert.match(html, /<td>Western Europe<\/td><td>Lukas Weber<\/td>/);
assert.match(html, /<p>[^<]*because enterprise[^<]*<\/p>/);

const summary = await (await ok('summarize', pdf)).json();
assert.ok(summary.keyPoints[0].startsWith('Revenue for the third quarter'), summary.keyPoints[0]);
assert.ok(summary.keyPoints[0].endsWith('early this year.'));

const csv = await (await ok('to-excel', pdf, { format: 'csv' })).text();
assert.ok(csv.includes('"Western Europe","Lukas Weber","$1,410,250","11.8%"'), csv);
assert.ok(csv.split('\r\n').every((line) => line.split('","').length === 4), 'CSV is rectangular');

const sheet = await zipText(await ok('to-excel', pdf), 'xl/worksheets/sheet1.xml');
assert.match(sheet, /s="1" t="inlineStr"><is><t>Region</);
assert.match(sheet, /s="6"><v>0\.142<\/v>/);
assert.match(sheet, /s="7"><v>1920400<\/v>/);

const word = await zipText(await ok('to-word', pdf), 'word/document.xml');
assert.match(word, /<w:tblGrid>/);
assert.match(word, />Western Europe</);
assert.equal(word.match(/<w:tbl>/g).length, 1, 'lists are not tables');

// Malformed dates must not block sanitizing.
const dirty = await PDFDocument.load(pdf, { updateMetadata: false });
dirty.setAuthor('Someone');
const info = dirty.context.lookup(dirty.context.trailerInfo.Info, PDFDict);
info.set(PDFName.of('CreationDate'), PDFString.of('not a date'));
dirty.catalog.set(PDFName.of('PieceInfo'), dirty.context.register(dirty.context.obj({ App: 'PRIVATE_STATE' })));
const cleaned = Buffer.from(await (await ok('sanitize', await dirty.save())).arrayBuffer()).toString('latin1');
assert.ok(!cleaned.includes('PRIVATE_STATE') && !cleaned.includes('PieceInfo'));

// Office fallbacks
const { formatExcelNumber, xlsxBufferToSheets, pptxBufferToPdf } = await import('../src/lib/office-pdf-fallback.ts');
assert.equal(formatExcelNumber('0.46768', '0.0%'), '46.8%');
assert.equal(formatExcelNumber('120000', '"€"#,##0.00'), '€120,000.00');
assert.equal(formatExcelNumber('46023', 'dd/mm/yyyy'), '01/01/2026');
assert.equal(formatExcelNumber('46023.75', 'yyyy-mm-dd h:mm'), '2026-01-01 18:00');
assert.equal(formatExcelNumber('-5', '#,##0;(#,##0)'), '(5)');
assert.equal(formatExcelNumber('0.30000000000000004'), '0.3');
const book = new JSZip();
book.file('xl/workbook.xml', '<workbook><sheets><sheet name="One" r:id="rId1"/><sheet name="Two" r:id="rId2"/></sheets></workbook>');
book.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>');
book.file('xl/styles.xml', '<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="9"/></cellXfs></styleSheet>');
book.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"/><row r="2"><c r="A2" s="1"/><c r="B2" s="1"><v>0.5</v></c><c r="C2"><v>7</v></c></row></sheetData></worksheet>');
book.file('xl/worksheets/sheet2.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Second</t></is></c></row></sheetData></worksheet>');
assert.deepEqual(await xlsxBufferToSheets(await book.generateAsync({ type: 'nodebuffer' })),
  [{ name: 'One', rows: [['50%', '7']] }, { name: 'Two', rows: [['Second']] }]);

const { extractPdfTextItems, extractPdfLines } = await import('../src/lib/pdf-text.ts');
const deck = new JSZip();
const cell = (t) => `<a:tc><a:txBody><a:p><a:r><a:t>${t}</a:t></a:r></a:p></a:txBody></a:tc>`;
deck.file('ppt/slides/slide1.xml', `<p:sld><a:p><a:r><a:t>Budget</a:t></a:r></a:p><a:tbl><a:tr>${cell('Team')}${cell('Q1')}</a:tr><a:tr>${cell('Sales')}${cell('420')}</a:tr></a:tbl></p:sld>`);
const deckItems = (await extractPdfTextItems(Buffer.from(await pptxBufferToPdf(await deck.generateAsync({ type: 'uint8array' })))));
assert.equal(deckItems.find((i) => i.str === 'Sales').y, deckItems.find((i) => i.str === '420').y, 'slide tables keep rows');

const docx = new JSZip();
docx.file('word/numbering.xml', '<w:numbering><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>');
const li = (t) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>${t}</w:t></w:r></w:p>`;
docx.file('word/document.xml', `<w:document><w:body><w:p w:rsidR="00A1"/>${li('First')}${li('Second')}<w:p><w:r><w:br w:type="page"/></w:r></w:p><w:p><w:r><w:t>Next page</w:t></w:r></w:p></w:body></w:document>`);
const fromWord = await ok('from-word', null, { file: new File([await docx.generateAsync({ type: 'uint8array' })], 'a.docx') });
if (fromWord.headers.get('x-convert-engine') === 'text-layout') {
  const bytes = Buffer.from(await fromWord.arrayBuffer());
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 2);
  assert.match((await extractPdfLines(bytes)).join(' '), /2\.\s+Second/);
}

// Multi-page TIFF
const tiff = await sharp({ create: { width: 200, height: 300, channels: 3, background: '#336699' } })
  .tiff({ compression: 'lzw' }).toBuffer({ resolveWithObject: false });
const twoPage = await sharp(Buffer.concat([Buffer.alloc(100 * 80 * 3, 200), Buffer.alloc(100 * 80 * 3, 50)]), { raw: { width: 100, height: 160, channels: 3, pageHeight: 80 } }).tiff().toBuffer();
const tiffRes = await ok('from-image', null, { files: new File([twoPage], 'scan.tiff', { type: 'image/tiff' }) });
assert.equal(tiffRes.headers.get('x-page-count'), '2');
const { readTiffPages, embedTiffPage } = await import('../src/lib/tiff-pdf.ts');
const [tiffPage] = readTiffPages(tiff);
assert.ok(embedTiffPage(await PDFDocument.create(), tiff, tiffPage)?.length > 0);

const { fitTableColumns, detectCsvDelimiter } = await import('../src/lib/table-columns.ts');
const cols = fitTableColumns([60, 400], [60, 80], 300);
assert.equal(cols[0], 60);
assert.ok(Math.abs(cols[0] + cols[1] - 300) < 0.01);
assert.equal(detectCsvDelimiter('a;b;"c,d,e,f"'), ';');

const { isGhostscriptAvailable } = await import('../src/lib/ghostscript.ts');
if (isGhostscriptAvailable() && !process.env.PDF_COMPRESSOR_URL) {
  const heavy = await PDFDocument.create();
  for (let i = 0; i < 2; i++) {
    const jpg = await sharp({ create: { width: 2000, height: 1400, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 30 + i } } })
      .blur(1.2).jpeg({ quality: 95 }).toBuffer();
    heavy.addPage([595, 842]).drawImage(await heavy.embedJpg(jpg), { x: 40, y: 300, width: 515, height: 360 });
  }
  const bytes = await heavy.save();
  const small = await ok('compress', bytes, { targetKb: 100, force: 1 });
  const large = await ok('compress', bytes, { targetKb: 600, force: 1 });
  const smallSize = Number(small.headers.get('x-size-after'));
  const largeSize = Number(large.headers.get('x-size-after'));
  assert.ok(smallSize <= 100 * 1024, `100KB target gave ${smallSize}`);
  assert.ok(largeSize <= 600 * 1024 && largeSize > smallSize * 1.5, `600KB target gave ${largeSize}`);

  const wordy = await PDFDocument.load(pdf);
  wordy.setCreator('Microsoft® Word 2019');
  await ok('to-pdfa', await wordy.save());
}

console.log('pdf-convert checks passed');
