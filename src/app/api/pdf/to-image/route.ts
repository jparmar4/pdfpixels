import { apiError, apiInternalError } from '@/lib/api-response';
import {
  loadPdfWithTimeout,
  parsePageSelection,
  pdfJsonError,
  readAndValidatePdfFile,
  rejectEncryptedPdf,
  sanitizeDownloadFileName,
  validatePdfUpload,
  PDF_MAX_FILE_SIZE,
} from '@/lib/pdf-api';
import { runGhostscriptWithFallback } from '@/lib/ghostscript';
import { capPageDpi, getPageSizesPt, pagePixels } from '@/lib/pdf-raster-budget';

export const maxDuration = 60;
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import os from 'os';

const CACHE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

const MAX_PAGES = 25;
const MAX_TOTAL_IMAGE_BYTES = 40 * 1024 * 1024;
/** Leaves headroom inside the 60s route limit for zipping and transfer. */
const RENDER_BUDGET_MS = 45_000;
/** Lowest DPI the adaptive fallback will choose to fit a long job. */
const ADAPTIVE_FLOOR_DPI = 96;

export const runtime = 'nodejs';

type RasterFormat = 'jpg' | 'png' | 'webp';

async function renderPdfPagesWithGhostscript(
  inputPath: string,
  outputPattern: string,
  firstPage: number,
  lastPage: number,
  dpi: number,
  format: RasterFormat,
  quality: number,
  timeoutMs: number,
) {
  // JPEG is encoded once by Ghostscript. PNG/WebP rasterize losslessly first
  // so WebP is the only lossy step.
  const device = format === 'jpg' ? 'jpeg' : 'png16m';
  const args = [
    `-sDEVICE=${device}`,
    `-r${dpi}`,
    '-dAutoRotatePages=/None',
    '-dTextAlphaBits=4',
    '-dGraphicsAlphaBits=4',
    '-dDOINTERPOLATE',
    '-dUseCropBox',
    ...(format === 'jpg' ? [`-dJPEGQ=${quality}`] : []),
    `-dFirstPage=${firstPage}`,
    `-dLastPage=${lastPage}`,
    '-dNOPAUSE',
    '-dQUIET',
    '-dBATCH',
    '-dSAFER',
    `-sOutputFile=${outputPattern}`,
    inputPath,
  ];

  await runGhostscriptWithFallback(args, {
    timeoutMs: Math.max(3_000, Math.min(30_000, timeoutMs)),
    timeoutMessage: 'Rasterization timed out.',
  });
}

/** Scale DPI so the projected output fits `ratio` of its current cost. */
function reduceDpi(dpi: number, ratio: number, floor: number): number {
  return Math.max(floor, Math.floor(dpi * Math.sqrt(Math.max(0.05, ratio)) * 0.9));
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  let workDir = '';

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const format = (formData.get('format') as string) || 'jpg';
    const quality = parseInt(formData.get('quality') as string) || 95;
    const dpi = parseInt(formData.get('dpi') as string) || 300;
    const pagesParam = (formData.get('pages') as string) || 'all';

    const validation = validatePdfUpload(file, { maxBytes: PDF_MAX_FILE_SIZE });
    if (!validation.ok) return validation.response;

    const read = await readAndValidatePdfFile(file!);
    if (!read.ok) return read.response;

    const safeFormat = ['jpg', 'png', 'webp'].includes(format) ? (format as RasterFormat) : 'jpg';
    const safeQuality = Math.min(100, Math.max(30, quality));
    const safeDpi = Math.min(300, Math.max(72, dpi));

    const pdfBytes = new Uint8Array(read.buffer);
    const damaged = () => pdfJsonError('Could not read this PDF. The file may be damaged.', 400);
    const pdf = await loadPdfWithTimeout(pdfBytes).catch((error: unknown) => {
      if (error instanceof Error && error.message.includes('timed out')) throw error;
      return null;
    });
    if (!pdf) return damaged();
    const encrypted = rejectEncryptedPdf(pdf);
    if (encrypted) return encrypted;
    let totalPages: number;
    try {
      totalPages = pdf.getPageCount();
    } catch {
      return damaged();
    }

    const selected = parsePageSelection(pagesParam, totalPages);
    const requestedPages = selected.length;
    const pageIndices = selected.slice(0, MAX_PAGES);

    if (pageIndices.length === 0) {
      return apiError('No valid PDF pages selected.', 400);
    }

    const AdmZip = (await import('adm-zip')).default;
    const zip = new AdmZip();
    let totalImageBytes = 0;
    let convertedPages = 0;

    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfpixels-img-'));
    const inputPath = path.join(workDir, 'input.pdf');
    fs.writeFileSync(inputPath, read.buffer);

    const sizes = getPageSizesPt(pdf);
    const rawExt = safeFormat === 'jpg' ? 'jpg' : 'png';
    const floorDpi = Math.min(safeDpi, ADAPTIVE_FLOOR_DPI);
    const remainingMs = () => RENDER_BUDGET_MS - (Date.now() - startedAt);
    let jobDpi = safeDpi;
    let lowestDpi = safeDpi;
    let attempt = 0;

    /** Render consecutive pages in one Ghostscript run. */
    const renderBatch = async (indices: number[], batchDpi: number): Promise<Buffer[]> => {
      attempt += 1;
      const prefix = `r${attempt}-`;
      await renderPdfPagesWithGhostscript(
        inputPath,
        path.join(workDir, `${prefix}%03d.${rawExt}`),
        indices[0] + 1,
        indices[indices.length - 1] + 1,
        batchDpi,
        safeFormat,
        safeQuality,
        remainingMs() + 5_000,
      );
      const buffers: Buffer[] = [];
      for (let i = 0; i < indices.length; i++) {
        const outputPath = path.join(workDir, `${prefix}${String(i + 1).padStart(3, '0')}.${rawExt}`);
        const raw = fs.readFileSync(outputPath);
        fs.rmSync(outputPath, { force: true });
        buffers.push(safeFormat === 'webp' ? await sharp(raw).webp({ quality: safeQuality }).toBuffer() : raw);
      }
      return buffers;
    };

    const dpiFor = (idx: number, base = jobDpi) => capPageDpi(sizes[idx], base);
    const areaOf = (indices: number[]) => indices.reduce((sum, idx) => sum + pagePixels(sizes[idx], dpiFor(idx)), 0);

    let cursor = 0;
    let sampled = false;
    let consecutiveFailures = 0;
    while (cursor < pageIndices.length && remainingMs() > 0 && consecutiveFailures < 3) {
      const batchDpi = dpiFor(pageIndices[cursor]);
      // The first page is rendered alone to measure cost before committing.
      const batch = [pageIndices[cursor]];
      while (
        sampled &&
        batch.length < 4 &&
        cursor + batch.length < pageIndices.length &&
        pageIndices[cursor + batch.length] === batch[batch.length - 1] + 1 &&
        dpiFor(pageIndices[cursor + batch.length]) === batchDpi
      ) {
        batch.push(pageIndices[cursor + batch.length]);
      }

      let buffers: Buffer[];
      let usedDpi = batchDpi;
      const batchStart = Date.now();
      try {
        buffers = await renderBatch(batch, batchDpi);
      } catch (pageError) {
        if ((pageError as NodeJS.ErrnoException)?.code === 'ENOENT' && (pageError as NodeJS.ErrnoException).syscall?.startsWith('spawn')) throw pageError;
        console.error(`PDF page ${batch[0] + 1} conversion failed:`, pageError);
        if (batch.length > 1) {
          // Retry the batch one page at a time so one bad page can't drop the rest.
          buffers = [];
          for (const idx of batch) {
            try {
              buffers.push((await renderBatch([idx], batchDpi))[0]);
            } catch {
              buffers.push(Buffer.alloc(0));
            }
          }
        } else if (batchDpi > floorDpi && remainingMs() > 8_000) {
          usedDpi = reduceDpi(batchDpi, 0.4, floorDpi);
          try {
            buffers = await renderBatch(batch, usedDpi);
          } catch {
            buffers = [Buffer.alloc(0)];
          }
        } else {
          buffers = [Buffer.alloc(0)];
        }
      }

      const batchMs = Date.now() - batchStart;
      const batchBytes = buffers.reduce((sum, b) => sum + b.length, 0);
      const rest = pageIndices.slice(cursor + batch.length);

      if (batchBytes > 0 && rest.length > 0 && jobDpi > floorDpi) {
        const scale = areaOf(rest) / Math.max(1, areaOf(batch));
        const bytesLeft = MAX_TOTAL_IMAGE_BYTES - totalImageBytes;
        const projectedBytes = batchBytes * (1 + scale);
        // Discount process start-up so short jobs aren't judged too harshly.
        const projectedMs = batchMs + Math.max(0, batchMs - 250) * scale;
        const timeLeft = remainingMs() + batchMs;
        // Aim below the hard cap because later pages can be heavier than the sample.
        const ratio = Math.min((bytesLeft * 0.9) / projectedBytes, timeLeft / projectedMs);
        if (ratio < 1) {
          const nextDpi = reduceDpi(jobDpi, ratio, floorDpi);
          if (!sampled && nextDpi < jobDpi) {
            // Re-render the sample so the whole export shares one resolution.
            jobDpi = nextDpi;
            sampled = true;
            continue;
          }
          jobDpi = nextDpi;
        }
      }
      if (batchBytes > 0) sampled = true;

      let full = false;
      for (let i = 0; i < batch.length; i++) {
        const buffer = buffers[i];
        if (!buffer.length) {
          consecutiveFailures += 1;
          continue;
        }
        consecutiveFailures = 0;
        if (totalImageBytes + buffer.length > MAX_TOTAL_IMAGE_BYTES) {
          full = true;
          break;
        }
        totalImageBytes += buffer.length;
        zip.addFile(`page-${batch[i] + 1}.${safeFormat}`, buffer);
        convertedPages++;
        lowestDpi = Math.min(lowestDpi, usedDpi);
      }
      if (full) break;
      cursor += batch.length;
    }

    if (convertedPages === 0) {
      return apiError(
        'Could not convert any pages. The PDF may be too large, unsupported, or Ghostscript is unavailable.',
        422,
      );
    }

    const zipBuffer = zip.toBuffer();
    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'converted';
    const fileName = `${baseName}-${safeFormat}.zip`;
    const truncated = convertedPages < requestedPages || selected.length > MAX_PAGES;

    return new NextResponse(zipBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(fileName)}"`,
        ...CACHE_HEADERS,
        'X-Total-Pages': String(totalPages),
        'X-Requested-Pages': String(requestedPages),
        'X-Converted-Pages': String(convertedPages),
        'X-Format': safeFormat,
        'X-Dpi': String(lowestDpi),
        'X-Requested-Dpi': String(safeDpi),
        'X-Truncated': String(truncated),
        'X-Max-Pages': String(MAX_PAGES),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('Ghostscript is not available') ||
      ((error as NodeJS.ErrnoException)?.code === 'ENOENT' && (error as NodeJS.ErrnoException).syscall?.startsWith('spawn'))) {
      console.error('PDF to image error:', error);
      return NextResponse.json(
        { error: 'The image conversion engine is not available in the current environment.' },
        { status: 503, headers: CACHE_HEADERS },
      );
    }
    return apiInternalError(error, 'Failed to convert PDF to images', 'PDF to image error');
  } finally {
    if (workDir) {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch {
        // Windows can keep a raster locked briefly; don't fail the job.
      }
    }
  }
}
