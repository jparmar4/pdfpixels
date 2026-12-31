import { apiError, apiInternalError } from '@/lib/api-response';
import { pdfBinaryResponse, sanitizeDownloadFileName, toSafeWinAnsi } from '@/lib/pdf-api';
import { xlsxBufferToSheets, type XlsxSheet } from '@/lib/office-pdf-fallback';
import { NextRequest } from 'next/server';
import { detectCsvDelimiter, fitTableColumns } from '@/lib/table-columns';
import { wrapPdfText } from '@/lib/pdf-unicode-text';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export const maxDuration = 60;
export const runtime = 'nodejs';

const OFFICE_BYTES = 25 * 1024 * 1024;

/**
 * Minimal CSV table parse: rows -> cells, tolerating quoted commas.
 */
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

const NUMERIC_CELL = /^[-+(]?[$€£¥₹]?\s?-?[\d.,]*\d[\d.,]*%?\)?$/;

async function renderSheetsPdf(sheets: XlsxSheet[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const unicode = await createServerPdfTextWriter(doc).layoutFonts(sheets.flatMap((s) => [s.name, ...s.rows.slice(0, 2000).flat()]));
  const font = unicode?.regular ?? await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = unicode?.bold ?? await doc.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 842; // A4 landscape
  const pageHeight = 595;
  const margin = 36;
  const tableWidth = pageWidth - margin * 2;

  for (const sheet of sheets) {
    const rows = sheet.rows.slice(0, 2000);
    const maxCells = Math.min(24, rows.reduce((max, r) => Math.max(max, r.length), 1));
    const fontSize = maxCells > 14 ? 6.5 : maxCells > 8 ? 8 : 9;
    const lineHeight = fontSize + 2.5;
    const cellPad = maxCells > 14 ? 2.5 : 4;

    // A lone title above the table is drawn as a heading, not as the header row.
    const filled = (r: string[]) => r.filter((c) => c?.trim()).length;
    let start = 0;
    if (maxCells > 1) while (start < Math.min(5, rows.length - 1) && filled(rows[start]) === 1) start++;

    // Size columns by content, keeping short values on one line.
    const measure = (t: string) => font.widthOfTextAtSize((unicode?.clean ?? toWinAnsi)(t), fontSize);
    const sample = rows.slice(start, start + 200);
    const natural: number[] = [];
    const minimum: number[] = [];
    for (let c = 0; c < maxCells; c++) {
      let w = 18;
      let word = 12;
      for (const r of sample) {
        const cell = (r[c] ?? '').slice(0, 120);
        w = Math.max(w, measure(cell));
        for (const part of cell.split(/\s+/)) word = Math.max(word, measure(part));
      }
      natural.push(Math.min(260, w) + cellPad * 2 + 4);
      minimum.push(Math.min(120, word) + cellPad * 2 + 2);
    }
    const total = natural.reduce((a, b) => a + b, 0);
    const widths = fitTableColumns(natural, minimum, Math.min(tableWidth, Math.max(total * 1.3, tableWidth * 0.6)));
    const xs = widths.map((_, c) => margin + widths.slice(0, c).reduce((a, b) => a + b, 0));
    const usedWidth = widths.reduce((a, b) => a + b, 0);

    let page = doc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;
    const titles = rows.slice(0, start).map((r) => r.find((c) => c?.trim()) ?? '');
    if (sheets.length > 1 && sheet.name) titles.unshift(sheet.name);
    titles.forEach((title, i) => {
      const size = i === 0 ? 13 : 10;
      for (const line of wrapCellText(title, i === 0 ? boldFont : font, size, tableWidth, unicode?.clean)) {
        y -= size + 4;
        page.drawText(line, { x: margin, y, size, font: i === 0 ? boldFont : font });
      }
    });
    if (titles.length) y -= 10;

    const drawRow = (row: string[], header: boolean) => {
      const face = header ? boldFont : font;
      const wrapped = widths.map((w, c) => wrapCellText(row[c] ?? '', face, fontSize, w - cellPad * 2, unicode?.clean));
      const rowHeight = Math.max(...wrapped.map((lines) => lines.length), 1) * lineHeight + cellPad * 2;
      if (!header && y - rowHeight < margin) {
        page = doc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
        drawRow(rows[start], true);
      }
      if (header) page.drawRectangle({ x: margin, y: y - rowHeight, width: usedWidth, height: rowHeight, color: rgb(0.93, 0.95, 0.98) });
      for (let c = 0; c < maxCells; c++) {
        page.drawRectangle({
          x: xs[c],
          y: y - rowHeight,
          width: widths[c],
          height: rowHeight,
          borderColor: header ? rgb(0.72, 0.76, 0.82) : rgb(0.78, 0.81, 0.86),
          borderWidth: header ? 0.6 : 0.5,
        });
        const right = !header && NUMERIC_CELL.test((row[c] ?? '').trim());
        let textY = y - cellPad - fontSize;
        for (const line of wrapped[c]) {
          if (!line) continue;
          const x = right ? xs[c] + widths[c] - cellPad - face.widthOfTextAtSize(line, fontSize) : xs[c] + cellPad;
          page.drawText(line, { x, y: textY, size: fontSize, font: face });
          textY -= lineHeight;
        }
      }
      y -= rowHeight;
    };

    drawRow(rows[start] ?? [], true);
    for (let r = start + 1; r < rows.length; r++) drawRow(rows[r], false);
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

    let sheets: XlsxSheet[] = [];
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
        const csvText = decodeCsv(buffer).replace(/^\uFEFF/, '');
        sheets = [{ name: '', rows: parseCsvRows(csvText, detectCsvDelimiter(csvText)) }];
      } else if (isXlsx && isLibreOfficeMissingError(error)) {
        try {
          sheets = await xlsxBufferToSheets(buffer);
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
    const rowCount = sheets.reduce((sum, s) => sum + s.rows.length, 0);
    if (rowCount === 0) {
      return apiError('The spreadsheet is empty or contains no readable cells.', 400);
    }
    if (rowCount > 5000) {
      return apiError('This spreadsheet has too many rows (5000 row max). Split it into smaller files.', 413);
    }
    const outBytes = await renderSheetsPdf(sheets);
    return pdfBinaryResponse(outBytes, sanitizeDownloadFileName(`${baseName}.pdf`), {
      'x-convert-engine': isXlsx ? 'js-xlsx-fallback' : 'csv-native',
      'x-convert-note': 'Rendered as a simplified table. Cell values and number formats are kept; colors, charts, and merged cells are not.',
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to convert spreadsheet to PDF', 'Excel to PDF error');
  }
}
