import { apiError, apiInternalError } from '@/lib/api-response';
import { openEditablePdf, pdfBinaryResponse, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest, NextResponse } from 'next/server';
import { PDFName, PDFDict, PDFStream, PDFRef } from 'pdf-lib';

export const maxDuration = 60;
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const action = (formData.get('action') as string) || 'sanitize'; // 'inspect' or 'sanitize'
    const flatten = formData.get('flatten') === '1' || formData.get('flatten') === 'true';

    if (action !== 'inspect' && action !== 'sanitize') {
      return apiError("Invalid action. Use 'inspect' or 'sanitize'.", 400);
    }

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { pdf } = opened;

    const title = pdf.getTitle() || '';
    const author = pdf.getAuthor() || '';
    const subject = pdf.getSubject() || '';
    const keywords = pdf.getKeywords() || '';
    const creator = pdf.getCreator() || '';
    const producer = pdf.getProducer() || '';
    // Malformed date strings must not block cleaning the file.
    const readDate = (get: () => Date | undefined) => {
      try { return get()?.toISOString() || ''; } catch { return ''; }
    };
    const creationDate = readDate(() => pdf.getCreationDate());
    const modificationDate = readDate(() => pdf.getModificationDate());

    // Check for catalog-level XMP Metadata stream
    const catalog = pdf.catalog;
    const hasXmp = catalog.has(PDFName.of('Metadata'));

    if (action === 'inspect') {
      return NextResponse.json({
        metadata: {
          title,
          author,
          subject,
          keywords,
          creator,
          producer,
          creationDate,
          modificationDate,
          hasXmpMetadata: hasXmp,
        },
        hasAnyMetadata: Boolean(title || author || subject || keywords || creator || producer || creationDate || modificationDate || hasXmp),
      });
    }

    // ── Sanitize mode ──
    const info = pdf.context.trailerInfo.Info;
    if (info instanceof PDFRef) pdf.context.delete(info);
    pdf.context.trailerInfo.Info = undefined;
    // Delete metadata objects as well as references: orphan bytes are recoverable.
    const metadataRefs = new Set<PDFRef>();
    for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
      const dict = object instanceof PDFStream ? object.dict : object instanceof PDFDict ? object : null;
      if (!dict) continue;
      const metadata = dict.get(PDFName.of('Metadata'));
      if (metadata instanceof PDFRef) metadataRefs.add(metadata);
      dict.delete(PDFName.of('Metadata'));
      // Private application data (editing history, authoring-tool state).
      const pieceInfo = dict.get(PDFName.of('PieceInfo'));
      if (pieceInfo instanceof PDFRef) metadataRefs.add(pieceInfo);
      dict.delete(PDFName.of('PieceInfo'));
      if (dict.get(PDFName.of('Type')) === PDFName.of('Metadata')) metadataRefs.add(ref);
    }
    for (const ref of metadataRefs) pdf.context.delete(ref);

    // Optional form flattening
    if (flatten) {
      try {
        const form = pdf.getForm();
        if (form) form.flatten();
      } catch { return apiError('Could not flatten this form. No sanitized file was produced.', 422); }
    }

    const outBytes = await pdf.save({ useObjectStreams: false });
    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'document';
    const fileName = `${sanitizeDownloadFileName(baseName)}-sanitized.pdf`;

    return pdfBinaryResponse(outBytes, fileName, {
      'x-sanitized': 'true',
      'x-xmp-stripped': String(hasXmp),
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to sanitize PDF', 'Sanitize PDF error');
  }
}
