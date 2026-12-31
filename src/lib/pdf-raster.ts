import { mkdtemp, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { runGhostscriptWithFallback } from './ghostscript';
import { chooseDocumentDpi, getPageSizesPt } from './pdf-raster-budget';

/** About 12 A4 pages at 300 DPI; longer documents step down toward 150 DPI. */
const TOTAL_PIXEL_BUDGET = 110_000_000;
/** Above this, photo-heavy pages are stored as JPEG to bound memory and time. */
const PNG_TOTAL_BUDGET = 10 * 1024 * 1024;
const HEAVY_PAGE_BYTES = 1.5 * 1024 * 1024;

/** Rebuild from rendered pixels; no source streams, attachments or metadata survive. */
export async function rasterizePdf(bytes: Uint8Array, pageCount: number): Promise<Uint8Array> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'pdfpixels-redact-'));
  try {
    const input = path.join(dir, 'input.pdf');
    await writeFile(input, bytes);
    const sizes = getPageSizesPt(await PDFDocument.load(bytes, { updateMetadata: false }));
    const dpi = chooseDocumentDpi(sizes, { totalPixels: TOTAL_PIXEL_BUDGET, floor: 150, maxPixels: 25_000_000 });
    await runGhostscriptWithFallback([
      '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dQUIET', '-sDEVICE=png16m',
      `-r${dpi}`, '-dAutoRotatePages=/None', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4', '-dUseCropBox',
      `-sOutputFile=${path.join(dir, 'page-%05d.png')}`, input,
    ], { timeoutMs: 45_000 });
    const files = (await readdir(dir)).filter(name => /^page-\d+\.png$/.test(name)).sort();
    if (files.length !== pageCount) throw new Error('Not every page could be securely redacted.');
    let totalBytes = 0;
    for (const file of files) totalBytes += (await stat(path.join(dir, file))).size;
    const useJpegForHeavyPages = totalBytes > PNG_TOTAL_BUDGET;
    const output = await PDFDocument.create();
    for (const file of files) {
      const png = await readFile(path.join(dir, file));
      const metadata = await sharp(png).metadata();
      // Both encodings contain only rendered pixels, so covered content stays gone.
      const image = useJpegForHeavyPages && png.length > HEAVY_PAGE_BYTES
        ? await output.embedJpg(await sharp(png).jpeg({ quality: 90 }).toBuffer())
        : await output.embedPng(png);
      await image.embed();
      const width = metadata.width! * 72 / dpi;
      const height = metadata.height! * 72 / dpi;
      output.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
    }
    return output.save();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
