import { apiError, apiInternalError } from '@/lib/api-response';
import { openEditablePdf, pdfBinaryResponse, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest } from 'next/server';
import { PDFDocument } from 'pdf-lib';
import { copyPdfMetadata } from '@/lib/pdf-metadata-edit';

export const maxDuration = 60;
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const orderJson = formData.get('order') as string | null;

    if (!orderJson) {
      return apiError('Page order not provided', 400);
    }

    let newOrder: number[];
    try {
      newOrder = JSON.parse(orderJson);
    } catch {
      return apiError('Invalid page order JSON', 400);
    }

    if (!Array.isArray(newOrder) || newOrder.some((p) => !Number.isInteger(p))) {
      return apiError('Page order must be an array of integers', 400);
    }

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const sourcePdf = opened.pdf;
    const totalPages = sourcePdf.getPageCount();

    if (newOrder.length !== totalPages) {
      return apiError(`Order must include all ${totalPages} page numbers`, 400);
    }

    const sorted = [...newOrder].sort((a, b) => a - b);
    const expected = Array.from({ length: totalPages }, (_, i) => i + 1);
    const isPermutation =
      sorted.length === expected.length && sorted.every((value, index) => value === expected[index]);

    if (!isPermutation) {
      return apiError(`Order must be a permutation of pages 1–${totalPages}`, 400);
    }

    const zeroIndexed = newOrder.map((p) => p - 1);
    const newPdf = await PDFDocument.create();
    const copiedPages = await newPdf.copyPages(sourcePdf, zeroIndexed);
    for (const page of copiedPages) {
      newPdf.addPage(page);
    }
    copyPdfMetadata(sourcePdf, newPdf);

    const savedPdfBytes = await newPdf.save();
    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'document';
    const fileName = `${baseName}-reordered.pdf`;
    return pdfBinaryResponse(savedPdfBytes, sanitizeDownloadFileName(fileName), {
      'X-Page-Count': String(totalPages),
      'X-NewOrder': newOrder.join(','),
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to reorder PDF pages', 'PDF reorder error');
  }
}
