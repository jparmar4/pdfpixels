// PDF organize/edit tool regressions. Run with Node >= 22.15: node scripts/test-pdf-edit.mjs
import { registerHooks } from 'node:module';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { NextRequest } from 'next/server.js';
import { PDFDocument, PDFName, PDFHexString, StandardFonts, degrees, rgb, decodePDFRawStream } from 'pdf-lib';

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
    if (url.startsWith('file://') && url.endsWith('.ts') && !url.includes('node_modules')) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      });
      return { format: 'module', shortCircuit: true, source: outputText };
    }
    return next(url, context);
  },
});

async function call(tool, bytes, fields = {}) {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: 'application/pdf' }), 'sample.pdf');
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  const { POST } = await import(`../src/app/api/pdf/${tool}/route.ts`);
  const res = await POST(new NextRequest(`http://localhost/api/pdf/${tool}`, { method: 'POST', body: form }));
  assert.equal(res.status, 200, `${tool}: ${res.status === 200 ? '' : await res.text()}`);
  return new Uint8Array(await res.arrayBuffer());
}

// The production host serves .mjs as text/plain, so the worker must be a .js file.
{
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  let refs = 0;
  for (const f of [...walk(path.join(root, 'src')), path.join(root, 'public', 'sw.js')]) {
    if (!/\.(tsx?|js)$/.test(f)) continue;
    for (const m of readFileSync(f, 'utf8').matchAll(/['"](\/pdf\.worker[^'"]*)['"]/g)) {
      refs++;
      assert.ok(m[1].endsWith('.js'), `${f} references ${m[1]}`);
      assert.ok(existsSync(path.join(root, 'public', m[1])), `${m[1]} exists`);
    }
  }
  assert.ok(refs > 5);
}

// Invoice maths
{
  const { parseAmount, invoiceTotals } = await import('../src/lib/invoice-math.ts');
  for (const [s, n] of [['1,250.50', 1250.5], ['1.250,50', 1250.5], ['12,50', 12.5], ['1,250', 1250], ['$40', 40], ['8.25', 8.25], ['', 0], ['1.250.000', 1250000]]) {
    assert.equal(parseAmount(s), n, s);
  }
  assert.deepEqual(invoiceTotals([1000], 10, 100, 2), { subtotal: 1000, taxPercent: 10, taxAmount: 90, discountAmount: 100, total: 990 });
  assert.equal(invoiceTotals([0.125, 0.125], 0, 0, 2).subtotal, 0.26);
}

// Metadata
{
  const { readPdfMetadata } = await import('../src/lib/pdf-metadata-edit.ts');
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.setTitle('Old'); doc.setAuthor('Ann'); doc.setKeywords(['a', 'b']);
  const xmp = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" pdf:Keywords="a b"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">Old</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>Ann</rdf:li></rdf:Seq></dc:creator></rdf:Description></rdf:RDF></x:xmpmeta>';
  doc.catalog.set(PDFName.of('Metadata'), doc.context.register(doc.context.stream(xmp, { Type: 'Metadata', Subtype: 'XML' })));
  const src = await doc.save();
  const out = await PDFDocument.load(await call('metadata', src, { title: 'R&D $& Zoë', author: '', subject: 'Sub', keywords: 'a b', clear: 'author' }));
  assert.deepEqual(readPdfMetadata(out), { title: 'R&D $& Zoë', author: '', subject: 'Sub', keywords: 'a b' });
  const xml = new TextDecoder().decode(decodePDFRawStream(out.catalog.lookup(PDFName.of('Metadata'))).decode());
  assert.ok(xml.includes('R&amp;D $&amp; Zoë') && xml.includes('Sub') && !xml.includes('Ann') && !xml.includes('Old'), xml);
  const partial = await PDFDocument.load(await call('metadata', src, { title: 'New' }));
  assert.equal(partial.getAuthor(), 'Ann', 'omitted fields are kept');
  const cleared = await PDFDocument.load(await call('metadata', src, { clear: 'title,author,keywords' }));
  assert.equal(cleared.getTitle(), undefined);
}

// Form field geometry and labels
{
  const { createFieldLocator, fieldLabel } = await import('../src/lib/pdf-form-fields.ts');
  const doc = await PDFDocument.create();
  const form = doc.getForm();
  for (const r of [0, 90, 180, 270]) {
    const page = doc.addPage([400, 600]);
    const f = form.createTextField(`top[0].f_${r}[0]`);
    f.addToPage(page, { x: 50, y: 500, width: 100, height: 20, borderWidth: 0 });
    page.setRotation(degrees(r));
  }
  const pdf = await PDFDocument.load(await doc.save());
  const locate = createFieldLocator(pdf);
  const fields = pdf.getForm().getFields();
  assert.equal(fieldLabel(fields[0]), 'f 0');
  fields[1].acroField.dict.set(PDFName.of('TU'), PDFHexString.fromText('Full name'));
  assert.equal(fieldLabel(fields[1]), 'Full name');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const js = await pdfjs.getDocument({ data: await doc.save(), verbosity: 0 }).promise;
  for (let i = 0; i < 4; i++) {
    const page = await js.getPage(i + 1);
    const [a] = await page.getAnnotations();
    const [x1, y1, x2, y2] = page.getViewport({ scale: 1 }).convertToViewportRectangle(a.rect);
    const [b] = locate(fields[i]);
    const want = [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)];
    [b.x, b.y, b.width, b.height].forEach((v, k) => assert.ok(Math.abs(v - want[k]) < 0.5, `page ${i + 1}: ${JSON.stringify(b)} vs ${want}`));
  }
  await js.destroy();
}

// Editor text style
{
  const s = await import('../src/lib/pdf-editor-text-style.ts');
  assert.deepEqual(s.guessTextStyle('sans-serif', { name: 'AAAAAA+Arial-BoldMT' }), { family: 'sans', bold: true, italic: false });
  assert.deepEqual(s.guessTextStyle('serif', { name: 'TimesNewRomanPS-ItalicMT' }), { family: 'serif', bold: false, italic: true });
  assert.equal(s.splitRowAtGaps([{ x: 0, width: 40, height: 10 }, { x: 43, width: 40, height: 10 }, { x: 200, width: 30, height: 10 }]).length, 2);
  const px = new Uint8ClampedArray(400);
  for (let i = 0; i < 100; i++) px.set(i < 80 ? [26, 60, 110, 255] : [255, 255, 255, 255], i * 4);
  assert.deepEqual(s.sampleTextColors(px), { background: '#1a3c6e', ink: '#ffffff' });
}

// Shipping labels: a sideways 4x6 label on a letter sheet comes out upright and full size.
{
  const { isGhostscriptAvailable } = await import('../src/lib/ghostscript.ts');
  if (isGhostscriptAvailable()) {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    for (const angle of [90, 270]) {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const page = doc.addPage([612, 792]);
      page.drawRectangle({ x: 90, y: 450, width: 432, height: 288, borderWidth: 2, borderColor: rgb(0, 0, 0) });
      for (let i = 0; i < 6; i++) {
        page.drawText('SHIP TO SAMPLE RECIPIENT', angle === 90
          ? { x: 150 + i * 50, y: 480, size: 14, font, rotate: degrees(90) }
          : { x: 460 - i * 50, y: 710, size: 14, font, rotate: degrees(270) });
      }
      page.drawLine({ start: { x: 20, y: 396 }, end: { x: 592, y: 396 }, thickness: 1 });
      page.drawText('Packing slip', { x: 60, y: 350, size: 14, font });
      const out = await call('crop-shipping-label', await doc.save(), { preset: 'usps' });
      const js = await pdfjs.getDocument({ data: out, verbosity: 0 }).promise;
      const p = await js.getPage(1);
      const vp = p.getViewport({ scale: 1 });
      assert.deepEqual([vp.width, vp.height], [288, 432]);
      const item = (await p.getTextContent()).items.find((i) => i.str.startsWith('SHIP'));
      const m = pdfjs.Util.transform(vp.transform, item.transform);
      assert.ok(m[0] > 12.5 && Math.abs(m[1]) < 0.01, `label text upright and near full size: ${m}`);
      await js.destroy();
    }
  } else console.log('skip shipping label fit: Ghostscript missing');
}

console.log('pdf-edit tests passed');
