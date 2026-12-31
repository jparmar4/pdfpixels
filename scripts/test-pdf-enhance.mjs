// Tests for the Upscale PDF enhancement engine: node scripts/test-pdf-enhance.mjs
import { registerHooks } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
import sharp from 'sharp';
import { PDFDocument, PDFName, StandardFonts, degrees, pushGraphicsState, popGraphicsState, setTextRenderingMode, TextRenderingMode } from 'pdf-lib';

const root = path.resolve(import.meta.dirname, '..');
registerHooks({
  resolve(specifier, context, next) {
    let target;
    if (specifier.startsWith('@/')) target = path.join(root, 'src', specifier.slice(2));
    else if (specifier.startsWith('.') && /\.tsx?$/.test(context.parentURL || '')) target = fileURLToPath(new URL(specifier, context.parentURL));
    if (target) {
      for (const ext of ['', '.ts', '.tsx', '/index.ts']) {
        if (/\.(tsx?|js)$/.test(target + ext) && existsSync(target + ext)) return { url: pathToFileURL(target + ext).href, shortCircuit: true };
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('file://') && /\.tsx?$/.test(url) && !url.includes('node_modules')) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
      });
      return { format: 'module', shortCircuit: true, source: outputText };
    }
    return next(url, context);
  },
});
const load = (file) => import(pathToFileURL(path.join(root, file)).href);
const { enhanceDocument, ENHANCE_PRESETS, getEnhancePreset, isBilevel } = await load('src/lib/pdf-enhance.ts');
const doc = await load('src/lib/pdf-enhance-doc.ts');
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

// ---------- Pixel enhancement ----------
const W = 600, H = 800;
let seed = 1;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const isInk = (x, y) => x > 60 && x < 540 && y > 80 && y < 720 && y % 40 < 6 && x % 50 < 36;
const isRed = (x, y) => x > 250 && x < 350 && y > 300 && y < 312;
function makeScan({ noise = 10 } = {}) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const light = 1 - 0.45 * (x / W);
    const base = isRed(x, y) ? [190, 40, 40] : isInk(x, y) ? [80, 78, 70] : [225, 215, 190];
    const n = (rand() - 0.5) * 2 * noise;
    const o = (y * W + x) * 4;
    for (let c = 0; c < 3; c++) d[o + c] = base[c] * light + n;
    d[o + 3] = 255;
  }
  return d;
}
function stats(d, pick) {
  let s = 0, s2 = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!pick(x, y)) continue;
    const o = (y * W + x) * 4, v = (d[o] + d[o + 1] + d[o + 2]) / 3;
    s += v; s2 += v * v; n++;
  }
  const mean = s / n;
  return { mean, sd: Math.sqrt(Math.max(0, s2 / n - mean * mean)) };
}
const shadowPaper = (x, y) => x > 450 && x < 560 && y > 400 && y < 700 && y % 40 > 15 && y % 40 < 32;
const inkArea = (x, y) => isInk(x, y) && !isRed(x, y) && y % 40 > 1 && y % 40 < 4;

const original = makeScan();
const before = stats(original, shadowPaper);
const run = (settings, src = original) => {
  const d = src.slice();
  enhanceDocument(d, W, H, settings, 1);
  return d;
};
const zero = { whiten: 0, contrast: 0, denoise: 0, sharpen: 0, colorMode: 'color' };
assert.deepEqual(run(zero), original, 'zero settings leave pixels unchanged');

const balanced = run(getEnhancePreset('balanced').settings);
const paperAfter = stats(balanced, shadowPaper);
const inkAfter = stats(balanced, inkArea);
assert.ok(before.mean < 160 && paperAfter.mean > 245, `shadowed paper is whitened (${before.mean.toFixed(0)} -> ${paperAfter.mean.toFixed(0)})`);
assert.ok(paperAfter.mean - inkAfter.mean > 170, 'ink stays dark against paper');
const ro = (306 * W + 300) * 4;
assert.ok(balanced[ro] > balanced[ro + 1] + 60, 'colored ink keeps its hue');

const noisy = makeScan({ noise: 18 });
const flat = (x, y) => x > 100 && x < 300 && y > 100 && y < 280 && y % 40 > 14 && y % 40 < 34;
const lit = { ...zero, colorMode: 'gray' };
const grain = (d) => {
  let s = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) if (flat(x, y)) { s += Math.abs(d[(y * W + x) * 4] - d[(y * W + x + 1) * 4]); n++; }
  return s / n;
};
const raw = grain(run(lit, noisy));
const cleaned = grain(run({ ...lit, denoise: 80 }, noisy));
assert.ok(cleaned < raw * 0.7, `denoise reduces grain (${raw.toFixed(1)} -> ${cleaned.toFixed(1)})`);

const edge = new Uint8ClampedArray(W * H * 4).fill(255);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const v = 60 + 140 * Math.min(1, Math.max(0, ((x % 100) - 48) / 4));
  edge.fill(v, (y * W + x) * 4, (y * W + x) * 4 + 3);
}
const sharpEdge = run({ ...zero, sharpen: 100, colorMode: 'gray' }, edge);
const at = (d, x) => d[(400 * W + x) * 4];
assert.ok(at(sharpEdge, 252) - at(sharpEdge, 248) > at(edge, 252) - at(edge, 248), 'sharpening steepens edges');

for (const preset of ENHANCE_PRESETS) {
  const out = run(preset.settings);
  if (preset.settings.colorMode !== 'color') assert.equal(out[ro], out[ro + 2], `${preset.id} outputs gray`);
  assert.ok(stats(out, shadowPaper).mean > before.mean + 20, `${preset.id} brightens shadows`);
}
const dark = new Uint8ClampedArray(W * H * 4).fill(20);
assert.ok(stats(run({ ...zero, whiten: 100 }, dark), () => true).mean < 30, 'dark pages are not inverted to white');
enhanceDocument(new Uint8ClampedArray(16), 2, 2, getEnhancePreset('bw').settings);

// Pale colored ink and hard shadow edges.
{
  const d = new Uint8ClampedArray(W * H * 4).fill(255);
  const inStamp = (x, y) => x >= 380 && x < 500 && y >= 600 && y < 700 && (x % 30 < 5 || y % 30 < 5);
  const inText = (x, y) => x > 60 && x < 540 && y > 60 && y < 300 && y % 30 < 4 && x % 40 < 30;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = inStamp(x, y) ? [140, 160, 235] : inText(x, y) ? [30, 30, 30] : [240, 240, 240];
    const light = 0.55 + 0.45 * Math.min(1, Math.max(0, (x + y * 0.5 - 410) / 20));
    for (let k = 0; k < 3; k++) d[(y * W + x) * 4 + k] = c[k] * light;
  }
  const out = run(getEnhancePreset('balanced').settings, d);
  const o = (632 * W + 422) * 4;
  assert.ok(out[o + 2] > out[o] + 60 && out[o + 2] > 150, `pale blue stamp stays blue (${out[o]},${out[o + 1]},${out[o + 2]})`);
  const edgeBand = stats(out, (x, y) => y > 350 && y < 580 && Math.abs(x + y * 0.5 - 420) < 25);
  assert.ok(edgeBand.mean > 235, `hard shadow edge is removed (${edgeBand.mean.toFixed(0)})`);
}
const fax = new Uint8ClampedArray(W * H * 4).fill(255);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isInk(x, y)) fax.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 3);
assert.ok(isBilevel(fax) && !isBilevel(original), 'bilevel scans are detected');
assert.deepEqual(run(getEnhancePreset('balanced').settings, fax), fax, 'bilevel scans are not thickened');

assert.ok(doc.isBlankBitmap(new Uint8ClampedArray(4000).fill(255)) && !doc.isBlankBitmap(original));

// ---------- Sizing ----------
const small = doc.planOutputSize(595, 842, 1200, 'auto', doc.DESKTOP_LIMITS);
assert.equal(small.height, 2400, 'small scans are enlarged 2x');
assert.equal(doc.planOutputSize(595, 842, 5000, 'auto', doc.DESKTOP_LIMITS).height, 3000);
for (const limits of [doc.DESKTOP_LIMITS, doc.MOBILE_LIMITS]) {
  for (const [w, h] of [[595, 842], [3000, 4000], [100, 100], [200, 3000]]) {
    const p = doc.planOutputSize(w, h, 6000, 'high', limits);
    assert.ok(Math.max(p.width, p.height) <= limits.maxEdge && p.width * p.height <= limits.maxPixels * 1.01, 'output respects pixel caps');
  }
}

// ---------- Content stream scanning ----------
const enc = (s) => new TextEncoder().encode(s);
const scanned = doc.scanContentStream(enc('q BT (/Im9 Do \\) Q) Tj <2F49> Tj ET /Im1 Do % /Im2 Do\nQ Q q /P <</A (x)>> BDC'));
assert.deepEqual(scanned.calls.map((c) => c.name), ['Im1']);
assert.equal(scanned.strayRestores.length, 1);
assert.equal(scanned.openSaves, 1);
assert.equal(doc.scanContentStream(enc('BI /W 1 /H 1 ID x EI')), null);

// ---------- Classification and rewriting ----------
const jpeg = (w, h, color) => sharp({ create: { width: w, height: h, channels: 3, background: color } }).jpeg().toBuffer();
const src = await PDFDocument.create();
src.setTitle('Keep me');
const font = await src.embedFont(StandardFonts.Helvetica);
const scanImg = await src.embedJpg(await jpeg(600, 800, '#c8c0a0'));
const shared = await src.embedJpg(await jpeg(600, 800, '#a0a0a0'));
const full = { x: 0, y: 0, width: 600, height: 800 };
const body = 'This paragraph of visible digital text sits on top of a background image.';

src.addPage([600, 800]).drawImage(scanImg, full); // 1 plain scan
let p = src.addPage([600, 800]); // 2 transparent OCR text
p.drawImage(scanImg, full);
p.drawText('transparent ocr layer', { x: 50, y: 700, size: 14, font, opacity: 0 });
p = src.addPage([600, 800]); // 3 render mode 3
p.drawImage(scanImg, full);
p.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.Invisible));
p.drawText('invisible mode layer', { x: 50, y: 700, size: 14, font });
p.pushOperators(popGraphicsState());
p = src.addPage([600, 800]); // 4 text under image
p.drawText(body, { x: 20, y: 700, size: 10, font });
p.drawImage(scanImg, full);
p = src.addPage([600, 800]); // 5 digital
p.drawText(body, { x: 20, y: 700, size: 10, font });
p.drawImage(shared, { x: 20, y: 400, width: 150, height: 200 });
p = src.addPage([600, 800]); // 6 digital over background
p.drawImage(shared, full);
p.drawText(body, { x: 20, y: 700, size: 10, font });
p = src.addPage([600, 800]); // 7 scan inside a form, rotated
const [embedded] = await src.embedPdf(await (async () => {
  const inner = await PDFDocument.create();
  inner.addPage([600, 800]).drawImage(await inner.embedJpg(await jpeg(600, 800, '#bbbbbb')), full);
  return inner.save();
})());
p.drawPage(embedded);
p.drawText('form ocr', { x: 50, y: 700, size: 14, font, opacity: 0 });
p.setRotation(degrees(90));
const srcBytes = await src.save();

async function inspect(bytes) {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const ops = await page.getOperatorList({ annotationMode: pdfjs.AnnotationMode.DISABLE });
    const images = ops.fnArray.flatMap((fn, k) => (fn === pdfjs.OPS.paintImageXObject ? [`${ops.argsArray[k][1]}x${ops.argsArray[k][2]}`] : []));
    const text = (await page.getTextContent()).items.map((t) => t.str).join(' ');
    pages.push({ analysis: doc.analyzePageOps(ops, pdfjs.OPS, page.view), images, text, view: page.view, rotate: page.rotate });
  }
  await pdf.destroy();
  return pages;
}
const input = await inspect(srcBytes);
assert.deepEqual(input.map((x) => x.analysis.kind), ['scan', 'searchable-scan', 'searchable-scan', 'searchable-scan', 'digital', 'digital', 'searchable-scan']);
assert.equal(input[0].analysis.nativeLongEdge, 800);
assert.equal(input[6].analysis.nativeLongEdge, 800, 'images inside forms are measured');

const writer = await doc.PdfEnhanceWriter.load(srcBytes);
const outJpeg = { format: 'jpeg', bytes: new Uint8Array(await jpeg(300, 400, '#ffffff')), width: 300, height: 400 };
const gray4 = { format: 'flate', bytes: await doc.deflate(doc.packPixels(new Uint8ClampedArray(301 * 400 * 4).fill(200), 301, 400, 'gray4')), width: 301, height: 400, channels: 1, bits: 4 };
input.forEach((pg, i) => {
  if (pg.analysis.kind !== 'digital') writer.replacePageImage(i, i === 0 ? gray4 : outJpeg, pg.view, pg.analysis.hasText);
});
const outBytes = await writer.save();
const output = await inspect(outBytes);
output.forEach((pg, i) => {
  assert.equal(pg.text, input[i].text, `page ${i + 1} keeps its text`);
  assert.equal(pg.rotate, input[i].rotate);
  if (input[i].analysis.kind === 'digital') assert.deepEqual(pg.images, input[i].images);
  else assert.deepEqual(pg.images, [i === 0 ? '301x400' : '300x400'], `page ${i + 1} image is replaced`);
});
const reloaded = await PDFDocument.load(outBytes);
assert.equal(reloaded.getTitle(), 'Keep me');
const imageObjects = reloaded.context.enumerateIndirectObjects().filter(([, o]) => o.dict?.get(PDFName.of('Subtype')) === PDFName.of('Image'));
assert.equal(imageObjects.length, 6, 'replaced images are dropped and shared images survive');

// ---------- Wiring and copy ----------
const { getToolBySlug } = await load('src/lib/tools-data.ts');
const { toolContentMap } = await load('src/lib/tool-content-data.ts');
const tool = getToolBySlug('upscale-pdf');
const content = toolContentMap['upscale-pdf'];
const copy = JSON.stringify([tool.description, tool.seoDescription, content]);
assert.ok(!/400 DPI|first 20 pages/.test(copy), 'copy no longer describes the old rasterizer');
assert.ok(copy.includes(String(doc.DESKTOP_LIMITS.maxPages)) && copy.includes(String(doc.MOBILE_LIMITS.maxPages)), 'copy states the page caps');
assert.ok(!/\bAI\b/.test(`${tool.name} ${tool.seoTitle} ${tool.description} ${tool.seoDescription} ${tool.keywords.join(' ')}`), 'non-model processing is not marketed as AI');
const handoff = readFileSync(path.join(root, 'src/hooks/use-pdf-enhance-handoff.ts'), 'utf8');
for (const slug of ['increase-image-quality', 'upscale-image']) assert.ok(handoff.includes(`'${getToolBySlug(slug).id}'`), `${slug} hands PDFs off`);

// Decoder assets must ship with the site and match the installed pdf.js.
for (const f of ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm']) {
  const shipped = readFileSync(path.join(root, 'public/pdfjs/wasm', f));
  assert.ok(shipped.equals(readFileSync(path.join(root, 'node_modules/pdfjs-dist/wasm', f))), `${f} matches pdfjs-dist`);
}

console.log(`PDF enhance checks passed (shadowed paper ${before.mean.toFixed(0)} -> ${paperAfter.mean.toFixed(0)}, grain ${raw.toFixed(1)} -> ${cleaned.toFixed(1)}).`);
