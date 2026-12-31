import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { PDFDocument } from 'pdf-lib';
import { createPdfTextWriter, setPdfFontLoader, type PdfTextWriter } from '@/lib/pdf-unicode-text';

setPdfFontLoader(async (publicPath) => {
  const relative = publicPath.replace(/^\/+/, '');
  const candidates = [
    path.join(process.cwd(), 'public', relative),
    path.join(process.cwd(), '.next', 'standalone', 'public', relative),
  ];
  if (relative.startsWith('pdfjs/')) {
    candidates.push(path.join(process.cwd(), 'node_modules', 'pdfjs-dist', relative.slice('pdfjs/'.length)));
  }
  for (const candidate of candidates) {
    try {
      return new Uint8Array(await readFile(candidate));
    } catch {
      // Try the next known location.
    }
  }
  return null;
});

export function createServerPdfTextWriter(pdf: PDFDocument): PdfTextWriter {
  return createPdfTextWriter(pdf);
}
