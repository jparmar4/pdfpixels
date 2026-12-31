import { apiError, apiInternalError } from '@/lib/api-response';
import { NextRequest, NextResponse } from 'next/server';
import { METADATA_FIELDS, readPdfMetadata, writePdfMetadata, type PdfMetadata } from '@/lib/pdf-metadata-edit';
import {
  openEditablePdf,
  sanitizeDownloadFileName,
} from '@/lib/pdf-api';

export const maxDuration = 60;
export const runtime = 'nodejs';

const MAX_LENGTH = 512;

function clean(value: unknown): string | undefined {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) return undefined;
  return str.slice(0, MAX_LENGTH);
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const title = clean(formData.get('title'));
    const author = clean(formData.get('author'));
    const subject = clean(formData.get('subject'));
    const keywords = clean(formData.get('keywords'));

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { pdf } = opened;

    // Fields the editor emptied on purpose. Other omitted fields stay untouched.
    const clearList = String(formData.get('clear') || '').split(',').map((k) => k.trim());
    const cleared = METADATA_FIELDS.filter((k) => clearList.includes(k));

    if (!title && !author && !subject && !keywords && !cleared.length) {
      return apiError('Provide at least one property to edit (title, author, subject, or keywords).', 400);
    }

    const current = readPdfMetadata(pdf);
    const changes: Partial<PdfMetadata> = {};
    for (const k of cleared) changes[k] = '';
    const given = { title, author, subject, keywords };
    for (const k of METADATA_FIELDS) {
      const value = given[k];
      if (value === undefined || value === current[k].slice(0, MAX_LENGTH).trim()) continue;
      changes[k] = k === 'keywords' ? value.split(',').map((w) => w.trim()).filter(Boolean).join(' ') : value;
    }
    writePdfMetadata(pdf, changes);

    const bytes = await pdf.save();
    const baseName = (file?.name ?? 'document.pdf').replace(/\.pdf$/i, '');
    return new NextResponse(bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(`${baseName}-updated.pdf`)}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to edit PDF metadata', 'PDF metadata error');
  }
}
