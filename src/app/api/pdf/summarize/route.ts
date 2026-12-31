import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { extractPdfTextItems } from '@/lib/pdf-text';
import { buildLayoutBlocks } from '@/lib/pdf-layout';
import { summarizeText, type SummaryLength } from '@/lib/pdf-summary';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
export const runtime = 'nodejs';

function parseLength(value: FormDataEntryValue | null): SummaryLength {
  return value === 'short' || value === 'long' ? value : 'medium';
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const length = parseLength(formData.get('length'));
    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;

    const blocks = buildLayoutBlocks(await extractPdfTextItems(opened.buffer));
    const prose = blocks.flatMap((block) => (block.kind === 'para' || block.kind === 'li' ? [block.text] : []));
    const everything = blocks.flatMap((block) => (block.kind === 'table' ? block.rows.map((row) => row.filter(Boolean).join('\t')) : [block.text]));
    // Prefer running prose; fall back to every line for table-only or heading-only files.
    const text = (prose.join(' ').length >= 200 ? prose : everything).join('\n');
    if (!text.trim()) {
      return apiError('No selectable text found. Run OCR on scanned PDFs first.', 422);
    }

    const result = summarizeText(text, length);
    result.wordCount = everything.join(' ').split(/\s+/).filter(Boolean).length;
    if (!result.summary.trim()) {
      return apiError('Could not build a summary from this PDF.', 422);
    }

    const baseName = sanitizeDownloadFileName(file?.name?.replace(/\.pdf$/i, '') || 'document');
    return NextResponse.json({
      ...result,
      pageCount: opened.pdf.getPageCount(),
      fileName: `${baseName}-summary.txt`,
      length,
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('PDF summarize error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to summarize PDF'),
      pdfTextErrorStatus(error),
    );
  }
}
