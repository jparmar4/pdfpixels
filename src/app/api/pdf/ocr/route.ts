import { apiInternalError } from '@/lib/api-response';
import { loadPdfWithTimeout, validatePdfUpload, readAndValidatePdfFile, pdfJsonError, rejectEncryptedPdf, pdfBinaryResponse } from '@/lib/pdf-api';
import { NextRequest } from 'next/server';

export const maxDuration = 60;
export const runtime = 'nodejs';

const MAX_OCR_PAGES = 15;
const OCR_BUDGET_MS = 50_000;
const TEXT_LAYER_MIN_CHARS = 10;

function wantsPdfOutput(formData: FormData): boolean {
  return String(formData.get('output') || '').toLowerCase() === 'pdf';
}

function jsonResult(payload: {
  text: string;
  usedOcr: boolean;
  pagesProcessed: number;
  totalPages: number;
  truncated: boolean;
}) {
  return Response.json({
    ...payload,
    charCount: payload.text.length,
    wordCount: payload.text.split(/\s+/).filter(Boolean).length,
  }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
}

function pdfResult(
  bytes: Uint8Array | Buffer,
  fileName: string,
  meta: { usedOcr: boolean; pagesProcessed: number; totalPages: number; truncated: boolean; wordCount: number },
) {
  return pdfBinaryResponse(bytes, fileName, {
    'x-ocr-used': meta.usedOcr ? 'true' : 'false',
    'x-pages-processed': String(meta.pagesProcessed),
    'x-total-pages': String(meta.totalPages),
    'x-truncated': meta.truncated ? 'true' : 'false',
    'x-word-count': String(meta.wordCount),
  });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawLang = (formData.get('lang') as string | null) ?? 'eng';
    const forceOcr = formData.get('forceOcr') === 'true';
    const outputPdf = wantsPdfOutput(formData);

    const validation = validatePdfUpload(file);
    if (!validation.ok) return validation.response;
    const read = await readAndValidatePdfFile(file!);
    if (!read.ok) return read.response;

    try {
      const probe = await loadPdfWithTimeout(read.buffer, { ignoreEncryption: true, updateMetadata: false });
      const encrypted = rejectEncryptedPdf(probe);
      if (encrypted) return encrypted;
    } catch {
      // Load failures fall through: extraction/OCR below report them as
      // 422/503 with their own context.
    }
    let totalPages = 0;
    try {
      const counter = await loadPdfWithTimeout(read.buffer, { ignoreEncryption: true, updateMetadata: false });
      totalPages = counter.getPageCount();
    } catch {
      // Leave totalPages 0 when the catalog is unreadable.
    }

    const { extractPdfPageTexts } = await import('@/lib/pdf-text');
    let pageTexts: string[] = [];
    try {
      pageTexts = await extractPdfPageTexts(read.buffer, totalPages);
    } catch {
      // Extraction errors (corrupt structures, timeouts) just fall through to OCR.
    }
    if (totalPages <= 0) totalPages = pageTexts.length;

    const windowPages = Math.min(totalPages || MAX_OCR_PAGES, MAX_OCR_PAGES);
    const nativePage = (pageNumber: number) => (pageTexts[pageNumber - 1] || '').trim();
    const pageNeedsOcr = (pageNumber: number) => forceOcr || nativePage(pageNumber).length < TEXT_LAYER_MIN_CHARS;
    const pagesNeedingOcr: number[] = [];
    for (let pageNumber = 1; pageNumber <= windowPages; pageNumber += 1) {
      if (pageNeedsOcr(pageNumber)) pagesNeedingOcr.push(pageNumber);
    }
    const existingText = pageTexts.join('\n');
    const laterScanPages = totalPages > windowPages
      && pageTexts.slice(windowPages).some((text) => text.trim().length < TEXT_LAYER_MIN_CHARS);
    const skipPages = Array.from({ length: windowPages }, (_, index) => index + 1).filter(
      (pageNumber) => !pagesNeedingOcr.includes(pageNumber),
    );

    const nativeTextResult = (truncated: boolean) => {
      if (outputPdf) {
        const base = (file?.name || 'document.pdf').replace(/\.pdf$/i, '') || 'document';
        return pdfResult(read.buffer, `${base}-searchable.pdf`, {
          usedOcr: false,
          pagesProcessed: 0,
          totalPages,
          truncated,
          wordCount: existingText.split(/\s+/).filter(Boolean).length,
        });
      }
      return jsonResult({
        text: existingText,
        usedOcr: false,
        pagesProcessed: 0,
        totalPages,
        truncated,
      });
    };

    if (pagesNeedingOcr.length === 0) {
      return nativeTextResult(laterScanPages);
    }

    const { ocrPdfPages, normalizeOcrLanguage } = await import('@/lib/pdf-ocr');
    const lang = normalizeOcrLanguage(rawLang);
    const result = await ocrPdfPages(read.buffer, {
      maxPages: MAX_OCR_PAGES,
      budgetMs: OCR_BUDGET_MS,
      lang,
      skipPages,
    });

    if (result.unavailable || result.pages.length === 0) {
      // A text PDF with a blank page is still useful without OCR.
      if (!forceOcr && existingText.trim().length > 0) {
        return nativeTextResult(laterScanPages || result.truncated);
      }
      if (result.unavailable) {
        return pdfJsonError('OCR is temporarily unavailable on this server. Please try again later.', 503);
      }
      if (result.timedOut) {
        return pdfJsonError('OCR took too long on this file. Try fewer pages or a smaller PDF.', 504);
      }
      return pdfJsonError(
        'No text could be recognized. The PDF may be empty, encrypted, or contain handwriting the OCR engine cannot read.',
        422,
      );
    }

    const ocrByPage = new Map(result.pages.map((page) => [page.pageNumber, page.text]));
    const combinedPages: string[] = [];
    for (let pageNumber = 1; pageNumber <= Math.max(windowPages, pageTexts.length); pageNumber += 1) {
      if (ocrByPage.has(pageNumber)) combinedPages.push(ocrByPage.get(pageNumber) || '');
      else combinedPages.push(pageTexts[pageNumber - 1] || '');
    }
    const text = combinedPages.join('\n\n');
    const truncated = result.truncated || laterScanPages || totalPages > MAX_OCR_PAGES;
    if (outputPdf) {
      const { buildSearchablePdf } = await import('@/lib/pdf-searchable');
      const searchable = await buildSearchablePdf(read.buffer, result.pages);
      const base = (file?.name || 'document.pdf').replace(/\.pdf$/i, '') || 'document';
      return pdfResult(searchable, `${base}-searchable.pdf`, {
        usedOcr: true,
        pagesProcessed: result.pages.length,
        totalPages: result.totalPages || totalPages,
        truncated,
        wordCount: text.split(/\s+/).filter(Boolean).length,
      });
    }

    return jsonResult({
      text,
      usedOcr: true,
      pagesProcessed: result.pages.length,
      totalPages: result.totalPages || totalPages,
      truncated,
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to OCR PDF', 'PDF OCR error');
  }
}
