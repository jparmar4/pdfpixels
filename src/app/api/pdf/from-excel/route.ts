import { apiError, apiInternalError } from '@/lib/api-response';
import { pdfBinaryResponse, sanitizeDownloadFileName, toSafeWinAnsi } from '@/lib/pdf-api';
import { xlsxBufferToCsvText } from '@/lib/office-pdf-fallback';
import { NextRequest } from 'next/server';
import { wrapPdfText } from '@/lib/pdf-unicode-text';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export const maxDuration = 60;
export const runtime = 'nodejs';

const OFFICE_BYTES = 25 * 1024 * 1024;

/**
 * Minimal CSV table parse: rows -> cells, tolerating quoted commas.
 */
/** European Excel exports use ";" and some tools use tabs. */
function detectDelimiter(text: string): string {
  const head = (text.split(/\r?\n/, 1)[0] ?? '').replace(/"[^"]*"/g, '');
  let best = ',';
  let bestCount = head.split(',').length - 1;
  for (const candidate of [';', '\t', '|']) {
    const count = head.split(candidate).length - 1;
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}

function decodeCsv(buffer: Buffer): string {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return buffer.subarray(2).toString('utf16le');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

function parseCsvRows(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

function toWinAnsi(text: string): string {
  return toSafeWinAnsi(text);
}

/**
 * Renders CSV rows as a simple table PDF when LibreOffice is unavailable.
 */
function wrapCellText(
  text: string,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  fontSize: number,
  maxWidth: number,
  clean?: (t: string) => string,
): string[] {
  if (clean) {
    const wrapped = wrapPdfText(clean(text), font, fontSize, maxWidth).slice(0, 6);
    return wrapped.length ? wrapped : [''];
  }
  const safe = toWinAnsi(text).trim();
  if (!safe) return [''];
  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
      current = word;
    } else {
      let slice = word;
      while (slice.length > 1 && font.widthOfTextAtSize(slice, fontSize) > maxWidth) {
        slice = slice.slice(0, -1);
      }
      lines.push(slice);
      current = word.slice(slice.length);
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

async function renderCsvPdf(rows: string[][]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const unicode = await createServerPdfTextWriter(doc).layoutFonts(rows.slice(0, 2000).flat());
  const font = unicode?.regular ?? await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = unicode?.bold ?? await doc.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 842; // A4 landscape
  const pageHeight = 595;
  const margin = 36;
  const maxCells = Math.min(14, Math.max(...rows.map((r) => r.length), 1));
  const fontSize = maxCells > 8 ? 7 : 8;
  const lineHeight = fontSize + 2;
  const cellPad = 4;
  const colWidth = (pageWidth - margin * 2) / maxCells;

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const drawHeader = () => {
    const header = rows[0] ?? [];
    const wrapped = Array.from({ length: maxCells }, (_, c) =>
      wrapCellText(header[c] ?? '', boldFont, fontSize, colWidth - cellPad * 2, unicode?.clean),
    );
    const rowHeight = Math.max(...wrapped.map((lines) => lines.length), 1) * lineHeight + cellPad * 2;
    page.drawRectangle({
      x: margin,
      y: y - rowHeight,
      width: pageWidth - margin * 2,
      height: rowHeight,
      color: rgb(0.93, 0.95, 0.98),
    });
    for (let c = 0; c < maxCells; c++) {
      page.drawRectangle({
        x: margin + c * colWidth,
        y: y - rowHeight,
        width: colWidth,
        height: rowHeight,
        borderColor: rgb(0.72, 0.76, 0.82),
        borderWidth: 0.6,
      });
      let textY = y - cellPad - fontSize;
      for (const line of wrapped[c]) {
        if (!line) continue;
        page.drawText(line, {
          x: margin + c * colWidth + cellPad,
          y: textY,
          size: fontSize,
          font: boldFont,
        });
        textY -= lineHeight;
      }
    }
    y -= rowHeight;
  };

  drawHeader();

  for (let r = 1; r < rows.length && r < 2000; r++) {
    const wrapped = Array.from({ length: maxCells }, (_, c) =>
      wrapCellText(rows[r][c] ?? '', font, fontSize, colWidth - cellPad * 2, unicode?.clean),
    );
    const rowHeight = Math.max(...wrapped.map((lines) => lines.length), 1) * lineHeight + cellPad * 2;
    if (y - rowHeight < margin) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
      drawHeader();
    }
    for (let c = 0; c < maxCells; c++) {
      page.drawRectangle({
        x: margin + c * colWidth,
        y: y - rowHeight,
        width: colWidth,
        height: rowHeight,
        borderColor: rgb(0.78, 0.81, 0.86),
        borderWidth: 0.5,
      });
      let textY = y - cellPad - fontSize;
      for (const line of wrapped[c]) {
        if (!line) continue;
        page.drawText(line, {
          x: margin + c * colWidth + cellPad,
          y: textY,
          size: fontSize,
          font,
        });
        textY -= lineHeight;
      }
    }
    y -= rowHeight;
  }
  return doc.save();
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file || typeof file.arrayBuffer !== 'function') {
      return apiError('No spreadsheet file provided', 400);
    }
    if (file.size === 0) return apiError('This spreadsheet is empty. Please choose a valid file.', 400);
    if (file.size > OFFICE_BYTES) return apiError('Spreadsheet files must be 25MB or smaller.', 400);

    const name = (file.name || '').toLowerCase();
    const isCsv = name.endsWith('.csv');
    const isXlsx = name.endsWith('.xlsx');
    const isXls = name.endsWith('.xls');
    if (!isCsv && !isXlsx && !isXls) {
      return apiError('Only .xlsx, .xls, and .csv spreadsheets are supported', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const baseName = file.name.replace(/\.(xlsx|xls|csv)$/i, '');

    let csvText = '';
    try {
      const { convertWithLibreOffice } = await import('@/lib/libreoffice');
      const pdfBytes = await convertWithLibreOffice(buffer, isCsv ? 'csv' : isXlsx ? 'xlsx' : 'xls', 'pdf');
      return pdfBinaryResponse(new Uint8Array(pdfBytes), sanitizeDownloadFileName(`${baseName}.pdf`), {
        'x-convert-engine': 'libreoffice',
      });
    } catch (error) {
      const { isLibreOfficeMissingError } = await import('@/lib/libreoffice');
      if (isCsv) {
        if (!isLibreOfficeMissingError(error)) console.error('LibreOffice Excel to PDF failed, using CSV fallback:', error);
        csvText = decodeCsv(buffer);
      } else if (isXlsx && isLibreOfficeMissingError(error)) {
        try {
          csvText = await xlsxBufferToCsvText(buffer);
        } catch (fallbackError) {
          console.error('XLSX native fallback failed:', fallbackError);
          return apiError('This .xlsx workbook could not be parsed. Try re-saving it or exporting to CSV.', 400);
        }
      } else if (!isLibreOfficeMissingError(error)) {
        console.error('LibreOffice Excel to PDF failed:', error);
        return apiError('This spreadsheet could not be converted. It may be corrupt — try re-saving it from Excel.', 400);
      } else {
        return apiError(
          'Legacy binary .xls spreadsheets require the desktop conversion engine. Please save as .xlsx or .csv and upload again.',
          400,
        );
      }
    }

    // Native table PDF fallback (.csv or pure-JS .xlsx parser).
    const parsed = parseCsvRows(csvText.replace(/^\uFEFF/, ''), isCsv ? detectDelimiter(csvText) : ',');
    if (parsed.length === 0) {
      return apiError('The spreadsheet is empty or contains no readable cells.', 400);
    }
    if (parsed.length > 5000) {
      return apiError('This spreadsheet has too many rows (5000 row max). Split it into smaller files.', 413);
    }
    const outBytes = await renderCsvPdf(parsed);
    return pdfBinaryResponse(outBytes, sanitizeDownloadFileName(`${baseName}.pdf`), {
      'x-convert-engine': isXlsx ? 'js-xlsx-fallback' : 'csv-native',
      'x-convert-note': 'LibreOffice was unavailable. Rendered as a wrapped table; Excel formatting, formulas, and extra sheets were not preserved.',
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to convert spreadsheet to PDF', 'Excel to PDF error');
  }
}
