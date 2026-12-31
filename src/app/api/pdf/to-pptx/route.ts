import { apiError, apiInternalError } from '@/lib/api-response';
import {
  openEditablePdf,
  sanitizeDownloadFileName,
} from '@/lib/pdf-api';
import { runGhostscriptWithFallback } from '@/lib/ghostscript';
import { chooseDocumentDpi, getPageSizesPt } from '@/lib/pdf-raster-budget';
import { NextRequest, NextResponse } from 'next/server';
import { mkdtemp, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';

export const maxDuration = 120;
export const runtime = 'nodejs';

const MAX_SLIDES = 300;
/** About 25 A4 pages at 300 DPI; longer decks step down toward 110 DPI. */
const TOTAL_PIXEL_BUDGET = 220_000_000;
/** pptxgenjs holds every image as base64, so large decks switch heavy pages to JPEG. */
const PNG_TOTAL_BUDGET = 20 * 1024 * 1024;
const HEAVY_PAGE_BYTES = 1024 * 1024;

export async function POST(request: NextRequest) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'pdfpixels-pptx-'));
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { buffer, pdf } = opened;
    const originalName = file?.name ?? 'presentation.pdf';
    const pageCount = pdf.getPageCount();
    if (pageCount > MAX_SLIDES) {
      return apiError(`PDF to PowerPoint supports up to ${MAX_SLIDES} pages. Split the document first.`, 413);
    }

    // Render every page to PNG via Ghostscript (same engine as secure rasterization).
    const input = path.join(dir, 'input.pdf');
    await writeFile(input, buffer);
    const dpi = chooseDocumentDpi(getPageSizesPt(pdf), { totalPixels: TOTAL_PIXEL_BUDGET, floor: 110, maxEdge: 5000 });
    try {
      await runGhostscriptWithFallback([
        '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dQUIET', '-sDEVICE=png16m',
        `-r${dpi}`, '-dAutoRotatePages=/None', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4', '-dUseCropBox',
        `-sOutputFile=${path.join(dir, 'page-%05d.png')}`, input,
      ], { timeoutMs: 90_000 });
    } catch (gsError) {
      const message = gsError instanceof Error ? gsError.message : '';
      if (/not available|ENOENT|spawn|not recognized/i.test(message)) {
        return apiError('The conversion engine is temporarily unavailable. Please try again in a few minutes.', 503);
      }
      if (/timed out|timed-out|timeout|aborted|abort/i.test(message)) {
        return apiError('Conversion timed out. Try a smaller PDF or fewer pages.', 408);
      }
      return apiError('Not every page could be rendered. The document may be damaged — try Repair PDF first.', 422);
    }
    const files = (await readdir(dir)).filter(n => /^page-\d+\.png$/.test(n)).sort();
    if (files.length !== pageCount) {
      // A render shortfall is an engine/input problem, not a bad request.
      return apiError('Not every page could be converted. The document may be damaged — try Repair PDF first.', 422);
    }

    const sharp = (await import('sharp')).default;
    let totalBytes = 0;
    for (const pageFile of files) totalBytes += (await stat(path.join(dir, pageFile))).size;
    const compressHeavyPages = totalBytes > PNG_TOTAL_BUDGET;
    const jpegQuality = pageCount > 100 ? 80 : 88;
    const pptx = new PptxGenJS();
    const slideW = 13.333;
    const slideH = 7.5;
    pptx.defineLayout({ name: 'WIDE', width: slideW, height: slideH });
    pptx.layout = 'WIDE';
    pptx.title = originalName.replace(/\.pdf$/i, '');

    for (const pageFile of files) {
      const png = await readFile(path.join(dir, pageFile));
      const meta = await sharp(png).metadata();
      const imgW = meta.width || slideW;
      const imgH = meta.height || slideH;
      const imgAspect = imgW / imgH;
      const slideAspect = slideW / slideH;
      let drawW = slideW;
      let drawH = slideH;
      if (imgAspect > slideAspect) {
        drawH = slideW / imgAspect;
      } else {
        drawW = slideH * imgAspect;
      }
      const x = (slideW - drawW) / 2;
      const y = (slideH - drawH) / 2;

      const data = compressHeavyPages && png.length > HEAVY_PAGE_BYTES
        ? `image/jpeg;base64,${(await sharp(png).jpeg({ quality: jpegQuality }).toBuffer()).toString('base64')}`
        : `image/png;base64,${png.toString('base64')}`;

      const slide = pptx.addSlide();
      slide.addImage({
        data,
        x,
        y,
        w: drawW,
        h: drawH,
      });
    }

    const outBuffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    const outName = sanitizeDownloadFileName(`${originalName.replace(/\.pdf$/i, '')}.pptx`);
    return new NextResponse(new Uint8Array(outBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${outName}"`,
        'Cache-Control': 'no-store',
        'X-Dpi': String(dpi),
      },
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to convert PDF to PowerPoint', 'PDF to PowerPoint error');
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
