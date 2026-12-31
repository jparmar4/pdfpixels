import { apiError, apiInternalError } from '@/lib/api-response';
import { openEditablePdf, pdfBinaryResponse, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest } from 'next/server';
import { flattenAnnotations } from '@/lib/pdf-flatten';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';

export const maxDuration = 60;
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { pdf } = opened;

    let result;
    try {
      const writer = createServerPdfTextWriter(pdf);
      result = await flattenAnnotations(pdf, (values) => writer.fontForAll(values));
    } catch (e) {
      console.warn('Form flatten failed:', e);
      return apiError('Could not flatten all fields in this PDF. No output was produced.', 422);
    }

    const outBytes = await pdf.save();
    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'document';
    const fileName = `${sanitizeDownloadFileName(baseName)}-flattened.pdf`;

    return pdfBinaryResponse(outBytes, fileName, {
      'x-flattened-fields': String(result.fields),
      'x-flattened-annotations': String(result.annotations),
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to flatten PDF', 'PDF flatten error');
  }
}
