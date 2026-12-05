#!/usr/bin/env node
/**
 * Reproducible local PDF processing benchmark using the exact `pdf-lib` engine
 * that executes inside the user's browser on PdfPixels client-side tools.
 *
 * Measures local Merge, Split (page range extraction), and Metadata Flatten/Purge
 * latency across 1 MB, 5 MB, 10 MB, and 25 MB synthetic PDF payloads containing
 * embedded high-resolution page textures + vector text.
 *
 * Output: logs summary metrics and writes tmp/pdf-benchmark-results.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeSyntheticJpegLikePngBuffer(width, height, seed) {
  // Build an uncompressed valid RGB PNG (easy deterministic payload sizing)
  const rawRowLen = 1 + width * 3;
  const raw = Buffer.alloc(rawRowLen * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rawRowLen;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const i = rowStart + 1 + x * 3;
      raw[i] = ((x * 17 + y * 31 + seed * 53) ^ (x >> 2)) & 255;
      raw[i + 1] = ((x * 29 + y * 13 + seed * 97) ^ (y >> 1)) & 255;
      raw[i + 2] = ((x * 43 + y * 7 + seed * 71) ^ ((x + y) >> 2)) & 255;
    }
  }
  const idat = zlib.deflateSync(raw, { level: 1 });
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 4, 'ascii');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function buildFixturePdf(targetBytes) {
  const doc = await PDFDocument.create();
  doc.setTitle('Benchmark Fixture');
  doc.setAuthor('PdfPixels Research Lab');
  const font = await doc.embedFont(StandardFonts.Helvetica);

  // Use deterministic image chunks until saved document approximates targetBytes
  const imgW = 640;
  const imgH = 480;
  let bytes = new Uint8Array(0);
  let seed = 1;
  while (bytes.byteLength < targetBytes && seed <= 40) {
    const png = makeSyntheticJpegLikePngBuffer(imgW, imgH, seed++);
    const embedded = await doc.embedPng(png);
    const page = doc.addPage([612, 792]);
    page.drawImage(embedded, { x: 36, y: 260, width: 540, height: 405 });
    page.drawText(`PdfPixels Benchmark Page ${seed - 1}`, {
      x: 36,
      y: 220,
      size: 12,
      font,
      color: rgb(0.1, 0.12, 0.18),
    });
    bytes = await doc.save();
  }
  return { bytes, pageCount: doc.getPageCount() };
}

async function measureLocalOps(fixtureBytes) {
  // Split fixture in half for merge test
  const halfDocA = await PDFDocument.create();
  const halfDocB = await PDFDocument.create();
  const src = await PDFDocument.load(fixtureBytes);
  const total = src.getPageCount();
  const mid = Math.max(1, Math.floor(total / 2));
  const copiedA = await halfDocA.copyPages(src, Array.from({ length: mid }, (_, i) => i));
  copiedA.forEach((p) => halfDocA.addPage(p));
  const copiedB = await halfDocB.copyPages(
    src,
    Array.from({ length: Math.max(1, total - mid) }, (_, i) => Math.min(total - 1, mid + i)),
  );
  copiedB.forEach((p) => halfDocB.addPage(p));
  const partA = await halfDocA.save();
  const partB = await halfDocB.save();

  // 1. Local Merge
  const tMerge0 = performance.now();
  const merged = await PDFDocument.create();
  const docA = await PDFDocument.load(partA);
  const docB = await PDFDocument.load(partB);
  (await merged.copyPages(docA, docA.getPageIndices())).forEach((p) => merged.addPage(p));
  (await merged.copyPages(docB, docB.getPageIndices())).forEach((p) => merged.addPage(p));
  const mergedOut = await merged.save();
  const mergeMs = performance.now() - tMerge0;

  // 2. Local Split (extract first 25% of pages)
  const tSplit0 = performance.now();
  const splitSrc = await PDFDocument.load(fixtureBytes);
  const splitOutDoc = await PDFDocument.create();
  const extractCount = Math.max(1, Math.ceil(splitSrc.getPageCount() * 0.25));
  const splitPages = await splitOutDoc.copyPages(
    splitSrc,
    Array.from({ length: extractCount }, (_, i) => i),
  );
  splitPages.forEach((p) => splitOutDoc.addPage(p));
  await splitOutDoc.save();
  const splitMs = performance.now() - tSplit0;

  // 3. Local Metadata Purge + Flatten
  const tSan0 = performance.now();
  const sanDoc = await PDFDocument.load(fixtureBytes);
  try {
    sanDoc.getForm().flatten();
  } catch {
    // No widgets
  }
  sanDoc.setTitle('');
  sanDoc.setAuthor('');
  sanDoc.setSubject('');
  sanDoc.setKeywords([]);
  sanDoc.setCreator('');
  sanDoc.setProducer('');
  try {
    sanDoc.catalog.delete(PDFName.of('Metadata'));
    sanDoc.catalog.delete(PDFName.of('PieceInfo'));
  } catch {
    // Optional
  }
  await sanDoc.save();
  const sanitizeMs = performance.now() - tSan0;

  return {
    actualBytes: mergedOut.byteLength,
    pageCount: total,
    mergeMs: Math.round(mergeMs * 10) / 10,
    splitMs: Math.round(splitMs * 10) / 10,
    sanitizeMs: Math.round(sanitizeMs * 10) / 10,
  };
}

async function run() {
  const tiers = [
    { label: '1 MB', targetBytes: 1 * 1024 * 1024 },
    { label: '5 MB', targetBytes: 5 * 1024 * 1024 },
    { label: '10 MB', targetBytes: 10 * 1024 * 1024 },
    { label: '25 MB', targetBytes: 25 * 1024 * 1024 },
  ];

  // Warm JIT
  const warm = await buildFixturePdf(256 * 1024);
  await measureLocalOps(warm.bytes);

  const results = [];
  for (const tier of tiers) {
    const fixture = await buildFixturePdf(tier.targetBytes);
    const measured = await measureLocalOps(fixture.bytes);
    const sizeMb = Math.round((measured.actualBytes / (1024 * 1024)) * 100) / 100;
    // Modeled uplink + download transfer overhead on 10 Mbps up / 50 Mbps down & 25 Mbps up / 100 Mbps down
    // Transfer time = (payload bits / bandwidth bps) for round-trip upload + output download, excluding server queue jitter
    const cloud10MbpsTransferMs = Math.round(((sizeMb * 8) / 10 + (sizeMb * 8) / 50) * 1000);
    const cloud25MbpsTransferMs = Math.round(((sizeMb * 8) / 25 + (sizeMb * 8) / 100) * 1000);
    results.push({
      tier: tier.label,
      sizeMb,
      pageCount: measured.pageCount,
      localMergeMs: measured.mergeMs,
      localSplitMs: measured.splitMs,
      localSanitizeMs: measured.sanitizeMs,
      cloud10MbpsTransferMs,
      cloud25MbpsTransferMs,
    });
    console.log(
      `${tier.label} (${sizeMb} MB, ${measured.pageCount} pg): merge=${measured.mergeMs}ms, split=${measured.splitMs}ms, sanitize=${measured.sanitizeMs}ms | cloud transfer only @10Mbps=${cloud10MbpsTransferMs}ms`,
    );
  }

  fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    nodeVersion: process.version,
    engine: 'pdf-lib 1.17.1',
    results,
  };
  fs.writeFileSync(path.join(ROOT, 'tmp', 'pdf-benchmark-results.json'), JSON.stringify(payload, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
