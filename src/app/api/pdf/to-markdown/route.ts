import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { extractPdfMarkdown } from '@/lib/pdf-markdown';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;

    const { markdown, pageCount, wordCount } = await extractPdfMarkdown(opened.buffer);
    if (!markdown.trim()) {
      return apiError('No selectable text found. Run OCR on scanned PDFs first.', 422);
    }

    const baseName = sanitizeDownloadFileName(file?.name?.replace(/\.pdf$/i, '') || 'document');
    return NextResponse.json({
      markdown,
      pageCount,
      wordCount,
      fileName: `${baseName}.md`,
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('PDF to Markdown error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to convert PDF to Markdown'),
      pdfTextErrorStatus(error),
    );
  }
}
