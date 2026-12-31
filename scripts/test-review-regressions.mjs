// Regression tests run by `npm run test:tools`, which registers the TypeScript loader.
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { PDFDocument, StandardFonts } from 'pdf-lib';

const root = path.resolve(import.meta.dirname, '..');

async function textPdf(pages) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const lines of pages) {
    const page = doc.addPage([600, 800]);
    lines.forEach((line, i) => page.drawText(line, { x: 40, y: 740 - i * 16, size: 12, font }));
  }
  return new Uint8Array(await doc.save());
}

async function withEnv(vars, fn) {
  const saved = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  Object.assign(process.env, vars);
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

export async function runReviewRegressions(call) {
  // Redaction coverage
  const pii = await import('../src/lib/pii-patterns.ts');
  const box = (x, width, extra = {}) => ({ id: `${x}-${width}`, pageNumber: 1, x, y: 100, width, height: 16, ...extra });
  assert.deepEqual(pii.mergeRedactionBoxes([box(50, 30)], [box(50, 70)]).map((b) => [b.x, b.width]), [[50, 70]], 'longer box with same origin is kept');
  assert.equal(pii.mergeRedactionBoxes([box(50, 70)], [box(60, 20)]).length, 1);
  assert.equal(pii.mergeRedactionBoxes([box(50, 70)], [box(60, 20)])[0].width, 70);
  assert.deepEqual(pii.mergeRedactionBoxes([box(50, 30), box(100, 30)], [box(70, 40)]).map((b) => [b.x, b.width]), [[50, 80]]);
  assert.equal(pii.mergeRedactionBoxes([box(50, 30)], [box(50, 30, { pageNumber: 2 })]).length, 2);
  assert.equal(pii.mergeRedactionBoxes([box(50, 30, { height: 300 })], [box(70, 60)]).length, 2, 'partial overlap across lines keeps both');

  const covered = (text, patterns) => pii.findPiiSpans(text, patterns).map((s) => text.slice(s.from, s.to));
  const all = pii.orderedPiiPatterns();
  assert.deepEqual(covered('mail 12345678Z@gmail.com now', all), ['12345678Z@gmail.com']);
  assert.deepEqual(covered('415 555 2671 212 555 0199', all), ['415 555 2671 212 555 0199']);
  assert.deepEqual(covered('at New York City Hall today', pii.customTermSpecs('New York City, City Hall')), ['New York City Hall']);
  assert.deepEqual(covered('ab ab ab', pii.customTermSpecs('ab ab', true)), ['ab ab ab']);
  assert.deepEqual(covered('a@b.co and c@d.co', all), ['a@b.co', 'c@d.co']);

  // Line breaks in extracted text
  const { assembleTextLines, extractPdfTextClient } = await import('../src/lib/client-pdf-text.ts');
  globalThis.pdfjsWorker ??= await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const extracted = await extractPdfTextClient(await textPdf([['First line here', 'Second line here', 'Third line']]));
  assert.equal(extracted.text, 'First line here\nSecond line here\nThird line');
  const piece = (str, x, y, height = 12) => ({ str, x, y, width: str.length * 6, height });
  assert.equal(assembleTextLines([piece('ace', 10, 100, 8), piece('gap', 34, 104), piece('next', 10, 120)]), 'ace gap\nnext');
  assert.equal(assembleTextLines([piece('Hel', 10, 100), piece('lo', 28, 100)]), 'Hello');
  assert.equal(assembleTextLines([piece('a', 0, 0), piece('b', 0, 16), piece('c', 0, 32), piece('d', 0, 80)]), 'a\nb\nc\n\nd');

  // Hidden text layer keeps logical order for shaped scripts
  const { buildSearchablePdf } = await import('../src/lib/pdf-searchable.ts');
  const { extractPdfLines } = await import('../src/lib/pdf-text.ts');
  const tokens = ['किताब', 'हिन्दी', 'क्षत्रिय', 'दिल्ली', 'العربية', 'السلام', 'فارسی', 'office', 'Tiếng'];
  const layered = await buildSearchablePdf(Buffer.from(await textPdf([[]])), [{
    pageNumber: 1, text: tokens.join(' '), imageWidth: 600, imageHeight: 800,
    words: tokens.map((text, i) => ({ text, left: 40, top: 40 + i * 60, width: 200, height: 24 })),
  }]);
  const layeredText = (await extractPdfLines(Buffer.from(layered))).join('\n');
  for (const token of tokens) assert.ok(layeredText.includes(token), `hidden layer lost ${token}: ${layeredText}`);

  // OCR budgets
  const ocr = await import('../src/lib/pdf-ocr.ts');
  const layout = { text: 'page', words: [], imageWidth: 10, imageHeight: 10 };
  const seen = [];
  const partial = await ocr.readPagesWithinBudget([1, 2, 3], Date.now() + 5000, async (n, until) => {
    seen.push(until);
    return n === 2 ? 'timeout' : layout;
  });
  assert.equal(partial.pages.length, 1);
  assert.equal(partial.unavailable, false);
  assert.equal(partial.timedOut, true);
  assert.equal(seen[0], seen[1], 'every page shares the overall deadline');
  const died = await ocr.readPagesWithinBudget([1, 2], Date.now() + 5000, async (n) => (n === 2 ? null : layout));
  assert.deepEqual([died.pages.length, died.unavailable], [1, false]);
  assert.equal((await ocr.readPagesWithinBudget([1], Date.now() + 5000, async () => null)).unavailable, true);
  assert.equal((await ocr.readPagesWithinBudget([1], Date.now() - 1, async () => layout)).timedOut, true);
  assert.deepEqual(await ocr.ocrPdfLines(Buffer.from(await textPdf([[]])), 10, 'eng', Date.now() - 1), []);

  // OCR language data
  for (const lang of ['eng', 'deu', 'fra', 'spa', 'por', 'ita', 'nld', 'jpn']) {
    assert.ok(existsSync(path.join(root, 'tessdata', `${lang}.traineddata.gz`)), `${lang} OCR data is bundled`);
  }
  let body = null;
  const server = http.createServer((_, res) => {
    if (body === 'hang') return;
    res.statusCode = body ? 200 : 404;
    res.end(body ?? '');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const cache = path.join(os.tmpdir(), 'pdfpixels-tessdata');
  const clearCache = () => ['kor.traineddata', 'kor.traineddata.gz'].forEach((f) => rmSync(path.join(cache, f), { force: true }));
  const threads = () => process.getActiveResourcesInfo().filter((r) => r === 'MessagePort').length;
  try {
    clearCache();
    await withEnv({ OCR_TESSDATA_URL: `http://127.0.0.1:${server.address().port}` }, async () => {
      const before = threads();
      await assert.rejects(ocr.createJsOcrWorker('kor', 5000), /404/);
      body = Buffer.from('<html>not a model</html>');
      await assert.rejects(ocr.createJsOcrWorker('kor', 5000), /Invalid OCR language data/);
      body = 'hang';
      await assert.rejects(ocr.createJsOcrWorker('kor', 300));
      // Plausible header, unusable contents: the started thread must be stopped.
      const junk = Buffer.alloc(4096);
      junk.writeInt32LE(24, 0);
      junk.fill(0xff, 4, 4 + 24 * 8);
      body = gzipSync(junk);
      await assert.rejects(ocr.createJsOcrWorker('kor', 20000));
      await new Promise((r) => setTimeout(r, 200));
      assert.ok(threads() <= before, 'failed OCR startup leaves no worker thread');
    });
  } finally {
    clearCache();
    server.closeAllConnections();
    server.close();
  }

  // Text PDF with a blank page when OCR is unavailable
  const logError = console.error;
  console.error = () => {};
  await withEnv({ OCR_DISABLE_NATIVE: '1', OCR_DISABLE_JS: '1' }, async () => {
    const withBlank = await textPdf([['This page has real selectable text.'], []]);
    const res = await call('ocr', withBlank);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.usedOcr, false);
    assert.match(json.text, /real selectable text/);
    assert.equal((await call('ocr', withBlank, { forceOcr: 'true' })).status, 503);
    assert.equal((await call('ocr', await textPdf([[]]))).status, 503);
  }).finally(() => { console.error = logError; });

  // Workflow chaining
  const { useAppStore } = await import('../src/store/app-store.ts');
  const { useWorkflowStore, resolveFileForWorkflowChain } = await import('../src/store/workflow-store.ts');
  const file = (name, type) => new File(['x'], name, { type });
  const source = file('scan.pdf', 'application/pdf');
  useAppStore.setState({ uploadedFile: source, processedImage: null });
  const searchable = file('scan-searchable.pdf', 'application/pdf');
  assert.equal((await resolveFileForWorkflowChain('pdf-ocr', null, 'pdf-to-word', searchable)).name, 'scan-searchable.pdf');
  const html = file('scan.html', 'text/html');
  assert.equal((await resolveFileForWorkflowChain('pdf-to-html', null, 'html-to-pdf', html)).name, 'scan.html');
  assert.equal((await resolveFileForWorkflowChain('pdf-to-html', null, 'pdf-to-text', html)).name, 'scan.pdf');
  const md = file('scan.md', 'text/markdown');
  assert.equal((await resolveFileForWorkflowChain('pdf-to-markdown', null, 'markdown-to-pdf', md)).name, 'scan.md');
  useWorkflowStore.setState({ latestOutput: { toolId: 'some-workflow', file: file('other.pdf', 'application/pdf') } });
  assert.equal((await resolveFileForWorkflowChain('compress-pdf', null, 'merge-pdf')).name, 'scan.pdf', 'output of another tool is not forwarded');
  useWorkflowStore.setState({ latestOutput: null });
  useAppStore.setState({ uploadedFile: null });

  // Offline claims match tools that run in the browser
  const { allTools } = await import('../src/lib/tools-data.ts');
  const { getOfflineDeps, OFFLINE_TOOL_IDS } = await import('../src/lib/offline-tools.ts');
  const clientIds = allTools.filter((t) => t.processing === 'client').map((t) => t.id);
  for (const id of OFFLINE_TOOL_IDS) assert.ok(clientIds.includes(id), `${id} is not a client tool`);
  for (const id of clientIds) if (!['image-to-text', 'html-to-pdf'].includes(id)) assert.ok(getOfflineDeps(id), `${id} has no offline prefetch entry`);
  for (const id of ['image-to-text', 'html-to-pdf', 'compare-pdf', 'toString']) assert.equal(getOfflineDeps(id), null);

  // Sensitive output is never kept in My Files
  const { canKeepInVault, SENSITIVE_TOOL_IDS } = await import('../src/lib/vault-policy.ts');
  for (const id of SENSITIVE_TOOL_IDS) assert.ok(allTools.some((t) => t.id === id), `unknown tool ${id}`);
  for (const t of allTools) {
    if (['pdf-finance', 'pdf-security', 'signature', 'metadata'].includes(t.category)) assert.equal(canKeepInVault(t.id), false, t.id);
  }
  for (const id of ['fill-sign-irs-w9-pdf', 'id-card-merger', 'passport-photo', 'uscis-pdf-packet-merger', 'pdf-redact', 'pdf-sign', undefined]) assert.equal(canKeepInVault(id), false);
  for (const id of ['pdf-rotate', 'pdf-merge', 'pdf-compress']) assert.equal(canKeepInVault(id), true);

  // HEIC timeout
  const { normalizeHeicFile } = await import('../src/lib/heic-client.ts');
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ ok: true });
  globalThis.XMLHttpRequest = class {
    upload = {};
    open() {}
    setRequestHeader() {}
    send() {}
    abort() { this.onabort(); }
  };
  try {
    const heic = file('a.heic', 'image/heic');
    await assert.rejects(normalizeHeicFile(heic, undefined, 20), /HEIC conversion timed out/);
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 20);
    await assert.rejects(normalizeHeicFile(heic, ctrl.signal, 5000), { name: 'AbortError' });
  } finally {
    globalThis.fetch = realFetch;
    delete globalThis.XMLHttpRequest;
  }
}
