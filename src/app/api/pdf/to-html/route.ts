import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { extractPdfHtml } from '@/lib/pdf-html';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;

    const baseName = sanitizeDownloadFileName(file?.name?.replace(/\.pdf$/i, '') || 'document');
    const { html, pageCount, wordCount } = await extractPdfHtml(opened.buffer, baseName);
    if (!html.trim()) {
      return apiError('No selectable text found. Run OCR on scanned PDFs first.', 422);
    }

    return NextResponse.json({
      html,
      pageCount,
      wordCount,
      fileName: `${baseName}.html`,
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('PDF to HTML error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to convert PDF to HTML'),
      pdfTextErrorStatus(error),
    );
  }
}
