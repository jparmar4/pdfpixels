import { apiError } from '@/lib/api-response';
import { openEditablePdf, pdfTextErrorMessage, pdfTextErrorStatus, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { extractPdfLines, extractPdfTextItems, itemsToTableRows, type PdfTextItem } from '@/lib/pdf-text';

export const maxDuration = 60;
export const runtime = 'nodejs';

function parseCellNumber(rawVal: string): string | null {
  const trimmed = rawVal.trim();
  if (!trimmed) return null;
  const isPercent = trimmed.endsWith('%');
  const cleaned = trimmed
    .replace(/[$€£¥₹\s,']/g, '')
    .replace(/%$/, '');
  if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(cleaned)) return null;
  if (cleaned.replace(/[^0-9]/g, '').length > 15) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return String(isPercent ? num / 100 : num);
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetters(col: number): string {
  let temp = col;
  let letter = '';
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

interface SheetPayload {
  name: string;
  rows: string[][];
}

function buildWorksheetXml(rows: string[][]): string {
  const maxCols = Math.max(1, ...rows.map((r) => r.length));
  const colWidths = Array.from({ length: maxCols }, (_, colIdx) => {
    let longest = 10;
    for (let r = 0; r < Math.min(rows.length, 300); r++) {
      const len = (rows[r]?.[colIdx] ?? '').length;
      if (len > longest) longest = len;
    }
    return Math.min(54, Math.max(11, longest + 4));
  });

  const colsXml = `<cols>${colWidths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join('')}</cols>`;

  let sheetDataXml = '';
  for (let r = 0; r < rows.length; r++) {
    const rowNumber = r + 1;
    const row = rows[r];
    const isHeader = r === 0 && row.filter(Boolean).length >= 2;
    let rowCellsXml = '';

    for (let c = 0; c < row.length; c++) {
      const cellRef = `${colIndexToLetters(c)}${rowNumber}`;
      const rawVal = row[c] ?? '';
      const numeric = !isHeader ? parseCellNumber(rawVal) : null;
      const styleAttr = isHeader ? ' s="1"' : '';

      if (numeric !== null) {
        rowCellsXml += `<c r="${cellRef}"${styleAttr}><v>${numeric}</v></c>`;
      } else {
        rowCellsXml += `<c r="${cellRef}"${styleAttr} t="inlineStr"><is><t>${escapeXml(rawVal)}</t></is></c>`;
      }
    }

    sheetDataXml += `<row r="${rowNumber}">${rowCellsXml}</row>`;
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colsXml}
  <sheetData>
    ${sheetDataXml}
  </sheetData>
</worksheet>`;
}

/**
 * Builds a valid multi-sheet ECMA-376 .xlsx package with auto-fitted column widths
 * and styled bold header rows.
 */
async function buildXlsxZip(sheets: SheetPayload[]): Promise<Buffer> {
  const safeSheets = sheets.length > 0 ? sheets.slice(0, 50) : [{ name: 'Table Data', rows: [] }];
  const zip = new JSZip();

  const sheetOverrides = safeSheets
    .map(
      (_, idx) =>
        `  <Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('\n');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
${sheetOverrides}
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
  );

  const wbRels = safeSheets
    .map(
      (_, idx) =>
        `  <Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`,
    )
    .join('\n');
  const styleRelId = `rId${safeSheets.length + 1}`;

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${wbRels}
  <Relationship Id="${styleRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  );

  const wbSheetsXml = safeSheets
    .map(
      (sheet, idx) =>
        `    <sheet name="${escapeXml(sheet.name.slice(0, 31))}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`,
    )
    .join('\n');

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
${wbSheetsXml}
  </sheets>
</workbook>`,
  );

  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><name val="Calibri"/><sz val="11"/><color rgb="FF1E293B"/></font>
    <font><b/><name val="Calibri"/><sz val="11"/><color rgb="FF1E1B4B"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEEF2FF"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border/>
    <border><bottom style="thin"><color rgb="FFCBD5E1"/></bottom></border>
  </borders>
  <cellStyleXfs count="1"><xf/></cellStyleXfs>
  <cellXfs count="2">
    <xf fontId="0" fillId="0" borderId="0"/>
    <xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>
  </cellXfs>
</styleSheet>`,
  );

  safeSheets.forEach((sheet, idx) => {
    zip.file(`xl/worksheets/sheet${idx + 1}.xml`, buildWorksheetXml(sheet.rows));
  });

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export async function POST(request: NextRequest) {
  // Leaves time to build the response inside maxDuration.
  const ocrDeadline = Date.now() + 45_000;
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const format = ((formData.get('format') as string) || 'xlsx').toLowerCase();
    const sheetMode = ((formData.get('sheetMode') as string) || 'merged').toLowerCase();

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { buffer } = opened;

    const items = await extractPdfTextItems(buffer).catch(() => [] as PdfTextItem[]);
    const tableRows: string[][] = items.length > 0 ? itemsToTableRows(items) : [];

    if (tableRows.length === 0) {
      const rawLines = await extractPdfLines(buffer).catch(() => [] as string[]);
      for (const line of rawLines) {
        let cols: string[] = [];
        if (line.includes('\t')) {
          cols = line.split('\t').map((c) => c.trim());
        } else if (line.includes('|')) {
          cols = line.split('|').map((c) => c.trim());
        } else if (/\s{2,}/.test(line)) {
          cols = line.split(/\s{2,}/).map((c) => c.trim());
        } else {
          cols = [line.trim()];
        }
        if (cols.length > 0) tableRows.push(cols);
      }
    }

    if (tableRows.length === 0) {
      const { ocrPdfLines } = await import('@/lib/pdf-ocr');
      const ocrLines = await ocrPdfLines(buffer, 10, 'eng', ocrDeadline);
      for (const line of ocrLines) tableRows.push([line]);
    }

    if (tableRows.length === 0) {
      return apiError('No selectable text found. OCR could not read this scan either.', 422);
    }

    if (format === 'json') {
      return NextResponse.json(
        {
          ok: true,
          rowCount: tableRows.length,
          previewRows: tableRows.slice(0, 60),
        },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } },
      );
    }

    const baseName = file?.name ? file.name.replace(/\.pdf$/i, '') : 'financial-table';

    if (format === 'csv') {
      const csvContent = tableRows
        .map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
        .join('\n');
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(baseName)}.csv"`,
          'Cache-Control': 'no-store, max-age=0',
          'x-convert-engine': 'spatial-table',
        },
      });
    }

    let sheets: SheetPayload[] = [{ name: 'All Pages', rows: tableRows }];
    if (sheetMode === 'per-page' && items.length > 0) {
      const byPage = new Map<number, PdfTextItem[]>();
      for (const item of items) {
        const list = byPage.get(item.page) || [];
        list.push(item);
        byPage.set(item.page, list);
      }
      const pageSheets: SheetPayload[] = [];
      for (const pageNum of [...byPage.keys()].sort((a, b) => a - b)) {
        const rows = itemsToTableRows(byPage.get(pageNum) || []);
        if (rows.length > 0) {
          pageSheets.push({ name: `Page ${pageNum}`, rows });
        }
      }
      if (pageSheets.length > 0) {
        sheets = pageSheets;
      }
    }

    const xlsxBuffer = await buildXlsxZip(sheets);
    const fileName = `${sanitizeDownloadFileName(baseName)}.xlsx`;

    return new NextResponse(new Uint8Array(xlsxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, max-age=0',
        'x-convert-engine': 'spatial-xlsx',
      },
    });
  } catch (error) {
    console.error('PDF to Excel error:', error);
    return apiError(
      pdfTextErrorMessage(error, 'Failed to convert PDF to Excel spreadsheet'),
      pdfTextErrorStatus(error),
    );
  }
}
