// Image tool regressions. Run with Node >= 22.15: node scripts/test-image.mjs
import { registerHooks } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
import sharp from 'sharp';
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
    if (url.startsWith('file://') && url.endsWith('.ts') && !url.includes('node_modules')) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      });
      return { format: 'module', shortCircuit: true, source: outputText };
    }
    return next(url, context);
  },
});

async function call(route, bytes, name, type, fields = {}) {
  const { POST } = await import(`../src/app/api/${route}/route.ts`);
  const form = new FormData();
  form.append('file', new File([bytes], name, { type }));
  for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
  const res = await POST(new NextRequest(`http://localhost/api/${route}`, { method: 'POST', body: form }));
  assert.equal(res.status, 200, `${route} ${JSON.stringify(fields)} -> ${res.status}`);
  return res;
}
const processImage = async (bytes, name, type, fields) => {
  const res = await call('image/process', bytes, name, type, { ...fields, responseType: 'binary' });
  return { buf: Buffer.from(await res.arrayBuffer()), headers: res.headers };
};

// A textured, photo-like image.
const W = 1600, H = 1200;
const noise = await sharp({ create: { width: W / 2, height: H / 2, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 50 } } }).png().toBuffer();
const photo = await sharp(noise).resize(W, H).jpeg({ quality: 92 }).toBuffer();

// Tight budgets shrink the image and still use most of the budget.
for (const kb of [20, 60, 150]) {
  const { buf } = await processImage(photo, 'p.jpg', 'image/jpeg', { targetSize: kb });
  const meta = await sharp(buf).metadata();
  assert.ok(buf.length <= kb * 1024, `${kb}KB ceiling, got ${buf.length}`);
  assert.ok(buf.length >= kb * 1024 * 0.8, `${kb}KB budget used, got ${buf.length}`);
  assert.ok(meta.width < W, 'oversized photo is downscaled');
  assert.ok(Math.abs(meta.width / meta.height - W / H) < 0.02, 'aspect kept');
}
// Explicit dimensions are respected while quality alone can meet the budget.
{
  const { buf } = await processImage(photo, 'p.jpg', 'image/jpeg', { targetSize: 60, width: 800, height: 600 });
  assert.equal((await sharp(buf).metadata()).width, 800);
  assert.ok(buf.length <= 60 * 1024);
}
// PNG target size.
{
  const png = await sharp(photo).resize(600).png().toBuffer();
  const { buf } = await processImage(png, 'p.png', 'image/png', { targetSize: 80 });
  assert.ok(buf.length <= 80 * 1024 && buf.length > 50 * 1024, `png target, got ${buf.length}`);
}
// Increasing size lands on the target without overshooting.
{
  const small = await sharp(photo).resize(500).jpeg({ quality: 40 }).toBuffer();
  const kb = Math.ceil(small.length / 1024) + 5;
  const { buf } = await processImage(small, 's.jpg', 'image/jpeg', { targetSize: kb, sizeMode: 'increase' });
  assert.ok(buf.length >= kb * 1024 && buf.length < kb * 1024 + 16, `increase lands on target, got ${buf.length}`);
  const png = await sharp({ create: { width: 50, height: 50, channels: 4, background: '#ff000080' } }).png().toBuffer();
  const grown = (await processImage(png, 's.png', 'image/png', { targetSize: 50, sizeMode: 'increase' })).buf;
  assert.equal(grown.length, 50 * 1024);
  assert.equal(grown.subarray(-8, -4).toString(), 'IEND');
  assert.equal((await sharp(grown, { failOn: 'warning' }).metadata()).width, 50);
}
// AVIF and SVG inputs without an explicit format get a matching extension.
{
  const avif = await sharp(photo).resize(200).avif().toBuffer();
  const { buf, headers } = await processImage(avif, 'a.avif', 'image/avif', { targetSize: 50 });
  assert.equal(headers.get('x-image-format'), 'avif');
  assert.equal((await sharp(buf).metadata()).compression, 'av1');
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><circle cx="25" cy="25" r="20"/></svg>');
  const out = await processImage(svg, 'a.svg', 'image/svg+xml', { width: 200, height: 100 });
  assert.equal(out.headers.get('x-image-format'), 'png');
}
// Letterboxing pads with white on JPEG.
{
  const { buf } = await processImage(photo, 'p.jpg', 'image/jpeg', { width: 400, height: 400, fit: 'contain' });
  const px = await sharp(buf).extract({ left: 200, top: 5, width: 1, height: 1 }).raw().toBuffer();
  assert.ok(px[0] > 245 && px[1] > 245 && px[2] > 245, 'white padding');
}

// Crop geometry keeps the chosen ratio inside the image.
{
  const g = await import('../src/lib/crop-geometry.ts');
  const inside = (b, w, h) => b.x >= -1e-6 && b.y >= -1e-6 && b.x + b.w <= w + 1e-6 && b.y + b.h <= h + 1e-6;
  for (const ratio of [1, 16 / 9, 9 / 16, 2 / 3]) {
    const start = { x: 135, y: 135, w: 630, h: 330 };
    for (const b of [g.reshapeBox(start, ratio, 900, 600), g.spanBox(800, 500, 900, 600, 900, 600, ratio), g.spanBox(300, 300, 100, 50, 900, 600, ratio, 20, 'nw'), g.clampBox({ x: 800, y: -50, w: 2000, h: 10 }, 900, 600, ratio)]) {
      assert.ok(inside(b, 900, 600), `inside ${JSON.stringify(b)}`);
      assert.ok(Math.abs(b.w / b.h - ratio) < 1e-6, `ratio ${ratio}`);
      const px = g.toSourcePixels(b, 900, 600, 2400, 1600, ratio);
      assert.ok(inside(px, 2400, 1600));
      assert.ok(Math.abs(px.w - px.h * ratio) <= 2);
    }
  }
}

// SVG tracing keeps the source colors and produces closed outlines.
{
  const { traceToSvg, traceLoops } = await import('../src/lib/image-trace.ts');
  const ring = new Uint8Array([1, 1, 1, 1, 0, 1, 1, 1, 1]);
  assert.equal(traceLoops(ring, 3, 3).length, 2, 'outer edge and hole');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><circle cx="100" cy="100" r="80" fill="#e4572e"/><rect x="80" y="80" width="40" height="40" fill="#1d3557"/></svg>';
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = traceToSvg({ width: info.width, height: info.height, data }, '8col');
  assert.equal((out.match(/<path/g) || []).length, 2);
  assert.ok(out.includes('#e4572e') && out.includes('#1d3557'), out.slice(0, 200));
  const back = await sharp(Buffer.from(out)).resize(200, 200).ensureAlpha().raw().toBuffer();
  assert.equal(back[3], 0, 'background stays transparent');
  assert.ok(Math.abs(back[(100 * 200 + 100) * 4] - 0x1d) < 6 && Math.abs(back[(100 * 200 + 40) * 4] - 0xe4) < 6);
  const mono = traceToSvg({ width: info.width, height: info.height, data }, 'mono');
  assert.ok(mono.includes('<path'));
}

// Signature ink survives uneven lighting while the paper is removed.
{
  const { extractInk } = await import('../src/lib/signature-canvas.ts');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><defs><linearGradient id="g"><stop offset="0" stop-color="#f4f4f4"/><stop offset="1" stop-color="#8c8c8c"/></linearGradient></defs><rect width="600" height="300" fill="url(#g)"/><path d="M100 150 H500" stroke="#222" stroke-width="6"/></svg>';
  const raw = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  const d = new Uint8ClampedArray(raw);
  extractInk(d, 600, 300);
  const a = (x, y) => d[(y * 600 + x) * 4 + 3];
  assert.ok(a(150, 150) > 200 && a(450, 150) > 200, 'ink kept on both sides');
  assert.equal(a(50, 40) + a(560, 40) + a(560, 260), 0, 'paper removed');
}

// Edited titles can be read back and DPI survives the edit.
{
  const im = await import('../src/lib/image-metadata.ts');
  for (const fmt of ['jpeg', 'webp']) {
    const src = im.setImageDpi(new Uint8Array(await sharp({ create: { width: 32, height: 32, channels: 3, background: '#888' } })[fmt]().toBuffer()), 300);
    const out = im.writeImageMeta(src, { title: 'Tom & Jerry <3', author: 'Zoë', copyright: '', description: 'Desc', software: '' });
    const meta = im.readImageMeta(out);
    assert.equal(meta.entries.find((e) => e.key === 'Title')?.value, 'Tom & Jerry <3');
    assert.equal(meta.entries.filter((e) => e.key === 'Artist').length, 1);
    assert.equal(meta.dpi, 300);
  }
}

// DALL-E is recognised by the provenance checker.
{
  const { inspectC2paProvenanceClient } = await import('../src/lib/c2pa-inspector.ts');
  const jpg = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#888' } }).jpeg().withExif({ IFD0: { Software: 'DALL-E 3' } }).toBuffer();
  const report = await inspectC2paProvenanceClient(new File([jpg], 'a.jpg', { type: 'image/jpeg' }));
  assert.ok(report.hasGeneratorMarker);
  // Compressed PNG text is read too.
  const { deflateSync, crc32 } = await import('node:zlib');
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#888' } }).png().toBuffer();
  const body = Buffer.concat([Buffer.from('zTXtSoftware\0\0', 'latin1'), deflateSync('Midjourney v6')]);
  const chunk = Buffer.alloc(body.length + 8);
  chunk.writeUInt32BE(body.length - 4, 0); body.copy(chunk, 4); chunk.writeUInt32BE(crc32(body), body.length + 4);
  const tagged = Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]);
  assert.ok((await inspectC2paProvenanceClient(new File([tagged], 'a.png', { type: 'image/png' }))).hasGeneratorMarker);
}

// ICO conversion honors EXIF rotation.
{
  const half = await sharp({ create: { width: 100, height: 50, channels: 3, background: '#f00' } }).extend({ bottom: 50, background: '#00f' }).png().toBuffer();
  const jpg = await sharp(half).jpeg().withMetadata({ orientation: 6 }).toBuffer();
  const ico = Buffer.from(await (await call('image/ico', jpg, 'r.jpg', 'image/jpeg', { sizes: '64' })).arrayBuffer());
  const px = await sharp(ico.subarray(ico.readUInt32LE(18))).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => px.data[(y * 64 + x) * px.info.channels];
  assert.ok(at(56, 32) > 200 && at(8, 32) < 60, 'top edge rotated to the right');
}

// Photo polish brightens dim photos and keeps transparency.
{
  const dim = await sharp(photo).resize(300).linear(0.4, 0).jpeg().toBuffer();
  const before = (await sharp(dim).stats()).channels[1].mean;
  for (const tool of ['enhance-image', 'beautify', 'retouch']) {
    const j = await (await call('ai', dim, 'd.jpg', 'image/jpeg', { tool, mode: 'high' })).json();
    const after = (await sharp(Buffer.from(j.imageUrl.split(',')[1], 'base64')).stats()).channels[1].mean;
    assert.ok(after > before * 1.15, `${tool} brightens ${before} -> ${after}`);
  }
  const clear = await sharp({ create: { width: 40, height: 40, channels: 4, background: { r: 200, g: 50, b: 50, alpha: 0.5 } } }).png().toBuffer();
  const j = await (await call('ai', clear, 'c.png', 'image/png', { tool: 'beautify' })).json();
  assert.ok((await sharp(Buffer.from(j.imageUrl.split(',')[1], 'base64')).metadata()).hasAlpha);
  const big = await (await call('ai', photo, 'p.jpg', 'image/jpeg', { tool: 'retouch' })).json();
  assert.equal(big.mimeType, 'image/jpeg');
}
console.log('Image tool regressions passed.');
