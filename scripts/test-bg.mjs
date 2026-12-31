// Background removal checks. Run with Node >= 22.15: node scripts/test-bg.mjs
import { registerHooks } from 'node:module';
import { readFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import ts from 'typescript';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);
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

const stateDir = mkdtempSync(path.join(os.tmpdir(), 'pp-bg-test-'));
process.env.SEGMENTATION_STATE_DIR = stateDir;
for (const k of ['SEGMENTATION_ENGINE', 'SEGMENTATION_TIMEOUT_MS', 'SEGMENTATION_WORKER', 'BIREFNET_ONNX_MODEL_PATH']) delete process.env[k];

const load = (p) => import(pathToFileURL(path.join(root, p)).href);
const matte = await load('src/lib/ai/utils/matte.ts');
const runner = await load('src/lib/ai/pipelines/birefnet-runner.ts');
const { segmentForeground } = await load('src/lib/ai/pipelines/segmentation.ts');
const { applyTransparentBackground } = await load('src/lib/ai/pipelines/compositor.ts');
const { POST } = await load('src/app/api/ai/route.ts');
const { NextRequest } = await import('next/server.js');

const check = async (name, fn) => {
  const t = Date.now();
  await fn();
  console.log(`ok  ${name} (${Date.now() - t}ms)`);
};

// A shaded, textured object on a textured backdrop.
async function scene(w, h) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 400 300" preserveAspectRatio="none">
    <defs><radialGradient id="o" cx=".35" cy=".3"><stop offset="0" stop-color="#ffb199"/><stop offset=".5" stop-color="#d6281e"/><stop offset="1" stop-color="#5c0a06"/></radialGradient>
    <filter id="n"><feTurbulence baseFrequency=".04" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 .6 0 0 .3  0 0 .5 0 .45  0 0 0 0 1"/></filter></defs>
    <rect width="400" height="300" filter="url(#n)"/><ellipse cx="200" cy="150" rx="80" ry="95" fill="url(#o)"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer();
}
const at = (seg, fx, fy) => seg.softFgMask[Math.floor(seg.image.height * fy) * seg.image.width + Math.floor(seg.image.width * fx)];
const call = async (buf, tool, mode = 'high') => {
  const fd = new FormData();
  fd.append('image', new File([buf], 'a.jpg', { type: 'image/jpeg' }));
  fd.append('tool', tool);
  fd.append('mode', mode);
  const res = await POST(new NextRequest('http://localhost/api/ai', { method: 'POST', body: fd }));
  return { status: res.status, json: await res.json() };
};

try {
  await check('bundled model matches its checksum', () => {
    const buf = readFileSync(path.join(root, 'models/segmentation', runner.BIREFNET_MODEL.file));
    assert.equal(buf.length, runner.BIREFNET_MODEL.bytes);
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), runner.BIREFNET_MODEL.sha256);
  });

  await check('cleanup drops haze and weak islands', () => {
    const w = 200, h = 200, p = new Float32Array(w * h).fill(0.05);
    const fill = (x0, y0, s, v) => { for (let y = y0; y < y0 + s; y++) for (let x = x0; x < x0 + s; x++) p[y * w + x] = v; };
    fill(60, 60, 80, 1); fill(10, 10, 12, 0.45); fill(180, 180, 2, 1);
    matte.cleanMatte(p, w, h, { floor: 0.08, ceil: 0.92, minIsland: 0.01, keepConfident: 0.85 });
    assert.equal(p[100 * w + 100], 1);
    assert.equal(p[15 * w + 15], 0);
    assert.equal(p[180 * w + 180], 0);
    assert.equal(p[5 * w + 100], 0);
  });

  await check('guided filter snaps a blurry matte to the image edge', () => {
    const w = 64, h = 32, rgb = new Uint8Array(w * h * 3), rgba = new Uint8Array(w * h * 4), a = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, v = x < 32 ? 220 : 30;
      rgb.fill(v, i * 3, i * 3 + 3); rgba.fill(v, i * 4, i * 4 + 3); rgba[i * 4 + 3] = 255;
      a[i] = Math.min(1, Math.max(0, (38 - x) / 12));
    }
    const out = matte.refineMatte(a, rgb, w, h, rgba, w, h, { radius: 6, eps: 1e-4, strength: 1 });
    const before = (a[16 * w + 30] - a[16 * w + 33]) * 255;
    assert.ok(out[16 * w + 30] - out[16 * w + 33] > before + 40);
    assert.equal(out[16 * w + 2], 255);
    assert.equal(out[16 * w + 60], 0);
  });

  await check('decontamination removes background tint from edges', () => {
    const w = 100, h = 20, rgba = new Uint8Array(w * h * 4), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = x < 48 ? 1 : x > 52 ? 0 : 0.5;
      m[i] = Math.round(a * 255);
      rgba.set([255 * a, 255 * (1 - a), 0, 255], i * 4); // red subject on green
    }
    const out = matte.decontaminate(rgba, m, w, h);
    const i = (10 * w + 50) * 4;
    assert.ok(out[i] > 180 && out[i + 1] < 80, `got ${out[i]},${out[i + 1]}`);
    assert.equal(out[(10 * w + 10) * 4], 255);
  });

  const img = await scene(800, 600);

  await check('BiRefNet cuts out the subject', async () => {
    const seg = await segmentForeground(sharp, img, 'high');
    assert.match(seg.engine, /^onnx-birefnet-lite-512/);
    assert.ok(at(seg, 0.5, 0.5) > 230 && at(seg, 0.05, 0.05) < 10);
    const meta = await sharp(await applyTransparentBackground(sharp, seg.image, seg.softFgMask)).metadata();
    assert.ok(meta.hasAlpha);
  });

  await check('concurrent requests all succeed', async () => {
    const all = await Promise.all([1, 2, 3, 4, 5].map(() => segmentForeground(sharp, img, 'balanced')));
    for (const seg of all) assert.match(seg.engine, /^onnx-/);
    assert.ok(all.some((s) => s.engine.includes('u2netp')), 'overflow goes to the fallback');
  });

  await check('flat graphics keep every shape', async () => {
    const sq = (width, height, r, g, b) => sharp({ create: { width, height, channels: 3, background: { r, g, b } } }).png().toBuffer();
    const flat = await sharp(await sq(120, 160, 235, 238, 242)).composite([
      { input: await sq(50, 50, 212, 172, 140), left: 35, top: 25 },
      { input: await sq(90, 75, 240, 195, 25), left: 15, top: 80 },
    ]).jpeg().toBuffer();
    const seg = await segmentForeground(sharp, flat, 'balanced');
    assert.ok(seg.softFgMask[0] < 60 && seg.softFgMask[45 * 120 + 60] > 200 && seg.softFgMask[120 * 120 + 60] > 200);
  });

  await check('timeout falls back to u2netp and pauses the model', async () => {
    runner.resetBiRefNet();
    process.env.SEGMENTATION_TIMEOUT_MS = '100';
    const seg = await segmentForeground(sharp, img, 'high');
    assert.match(seg.engine, /^onnx-u2netp-320/);
    delete process.env.SEGMENTATION_TIMEOUT_MS;
    assert.match((await segmentForeground(sharp, img, 'high')).engine, /^onnx-u2netp-320/);
  });

  await check('a broken model falls back to u2netp', async () => {
    runner.resetBiRefNet();
    const bad = path.join(stateDir, 'bad.onnx');
    writeFileSync(bad, 'not a model');
    process.env.BIREFNET_ONNX_MODEL_PATH = bad;
    assert.match((await segmentForeground(sharp, img, 'high')).engine, /^onnx-u2netp-320/);
    delete process.env.BIREFNET_ONNX_MODEL_PATH;
    runner.resetBiRefNet();
  });

  await check('worker-thread transport works', async () => {
    process.env.SEGMENTATION_WORKER = 'thread';
    assert.match((await segmentForeground(sharp, img, 'high')).engine, /^onnx-birefnet/);
    delete process.env.SEGMENTATION_WORKER;
    runner.resetBiRefNet();
  });

  process.env.SEGMENTATION_ENGINE = 'u2netp';

  await check('EXIF rotation is applied', async () => {
    const rotated = await sharp(await sharp(img).rotate(270).toBuffer()).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const seg = await segmentForeground(sharp, rotated, 'high');
    assert.deepEqual([seg.image.width, seg.image.height], [800, 600]);
    const { status, json } = await call(rotated, 'remove-background');
    assert.equal(status, 200);
    assert.deepEqual([json.width, json.height], [800, 600]);
  });

  await check('large, grayscale and transparent inputs work', async () => {
    const big = await call(await sharp(img).resize(5000, 3750).jpeg().toBuffer(), 'blur-background');
    assert.equal(big.status, 200);
    assert.equal(big.json.width, 4096);
    const gray = await segmentForeground(sharp, await sharp(img).grayscale().jpeg().toBuffer());
    assert.equal(gray.image.data.length, 800 * 600 * 4);
    const cut = await applyTransparentBackground(sharp, gray.image, gray.softFgMask);
    const again = await segmentForeground(sharp, cut);
    const { data } = await sharp(await applyTransparentBackground(sharp, again.image, again.softFgMask)).raw().toBuffer({ resolveWithObject: true });
    assert.equal(data[3], 0);
  });

  console.log('All background removal checks passed.');
} finally {
  runner.resetBiRefNet();
  rmSync(stateDir, { recursive: true, force: true });
}
