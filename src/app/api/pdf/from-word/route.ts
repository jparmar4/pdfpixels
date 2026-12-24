import { apiError, apiInternalError } from '@/lib/api-response';
import { pdfBinaryResponse, sanitizeDownloadFileName, toSafeWinAnsi } from '@/lib/pdf-api';
import { NextRequest } from 'next/server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';

export const maxDuration = 60;
export const runtime = 'nodejs';

interface ParagraphItem {
  type: 'paragraph';
  text: string;
  isHeading: boolean;
  headingLevel: number;
  isBold: boolean;
  isList: boolean;
}

interface TableItem {
  type: 'table';
  rows: string[][];
}

type DocBlock = ParagraphItem | TableItem;

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function extractWordText(xml: string): string {
  let text = '';
  const tokenRegex = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\b[^/]*\/>|<w:br\b[^/]*\/>|<w:cr\b[^/]*\/>/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(xml)) !== null) {
    if (match[1] !== undefined) text += decodeXmlEntities(match[1]);
    else if (match[0].startsWith('<w:tab')) text += ' ';
    else text += ' ';
  }
  return text.replace(/\s+/g, ' ').trim();
}

function findMatchingClose(xml: string, openEnd: number, tag: string): number {
  const openRe = new RegExp(`<${tag}(?:\\s[^>]*)?>`, 'g');
  const closeRe = new RegExp(`</${tag}>`, 'g');
  let depth = 1;
  let cursor = openEnd;
  while (depth > 0 && cursor < xml.length) {
    openRe.lastIndex = cursor;
    closeRe.lastIndex = cursor;
    const nextOpen = openRe.exec(xml);
    const nextClose = closeRe.exec(xml);
    if (!nextClose) return -1;
    if (nextOpen && nextOpen.index < nextClose.index) {
      depth += 1;
      cursor = nextOpen.index + nextOpen[0].length;
    } else {
      depth -= 1;
      cursor = nextClose.index + nextClose[0].length;
      if (depth === 0) return cursor;
    }
  }
  return -1;
}

function parseParagraph(pContent: string): ParagraphItem | null {
  let isHeading = false;
  let headingLevel = 1;
  const styleMatch = /<w:pStyle\s+[^>]*w:val="([^"]+)"/i.exec(pContent);
  if (styleMatch) {
    const style = styleMatch[1].toLowerCase();
    if (style.includes('heading1') || style.includes('title')) {
      isHeading = true;
      headingLevel = 1;
    } else if (style.includes('heading2')) {
      isHeading = true;
      headingLevel = 2;
    } else if (style.includes('heading3')) {
      isHeading = true;
      headingLevel = 3;
    }
  }

  const text = extractWordText(pContent);
  if (!text) return null;
  return {
    type: 'paragraph',
    text,
    isHeading,
    headingLevel,
    isBold: /<w:b\b/i.test(pContent),
    isList: /<w:numPr\b/i.test(pContent),
  };
}

function parseTable(tableXml: string): TableItem | null {
  const rows: string[][] = [];
  const rowOpen = /<w:tr(?:\s[^>]*)?>/g;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowOpen.exec(tableXml)) !== null) {
    const rowEnd = findMatchingClose(tableXml, rowMatch.index + rowMatch[0].length, 'w:tr');
    if (rowEnd < 0) break;
    const rowXml = tableXml.slice(rowMatch.index, rowEnd);
    const cells: string[] = [];
    const cellOpen = /<w:tc(?:\s[^>]*)?>/g;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellOpen.exec(rowXml)) !== null) {
      const cellEnd = findMatchingClose(rowXml, cellMatch.index + cellMatch[0].length, 'w:tc');
      if (cellEnd < 0) break;
      cells.push(extractWordText(rowXml.slice(cellMatch.index, cellEnd)));
      cellOpen.lastIndex = cellEnd;
    }
    if (cells.some((cell) => cell.length > 0)) rows.push(cells);
    rowOpen.lastIndex = rowEnd;
  }
  return rows.length > 0 ? { type: 'table', rows } : null;
}

/**
 * Extracts structured paragraphs and tables from word/document.xml in document order.
 */
async function parseDocxContent(buffer: Buffer): Promise<DocBlock[]> {
  const zip = await JSZip.loadAsync(buffer);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid DOCX file: word/document.xml missing');
  }

  const xmlText = await docXmlFile.async('text');
  const body = /<w:body\b[^>]*>([\s\S]*)<\/w:body>/.exec(xmlText)?.[1] ?? xmlText;
  const blocks: DocBlock[] = [];
  const blockOpen = /<w:(p|tbl)(?:\s[^>]*)?>/g;
  let match: RegExpExecArray | null;

  while ((match = blockOpen.exec(body)) !== null) {
    const tag = match[1] === 'tbl' ? 'w:tbl' : 'w:p';
    const end = findMatchingClose(body, match.index + match[0].length, tag);
    if (end < 0) break;
    const chunk = body.slice(match.index, end);
    if (tag === 'w:tbl') {
      const table = parseTable(chunk);
      if (table) blocks.push(table);
    } else {
      const paragraph = parseParagraph(chunk);
      if (paragraph) blocks.push(paragraph);
    }
    blockOpen.lastIndex = end;
  }

  return blocks;
}

/**
 * Word wraps text to fit within a given maxWidth at a given font & fontSize.
 */
function toWinAnsi(text: string): string {
  return toSafeWinAnsi(text);
}

/** Probe whether pdf-lib can encode this line; degrade leftovers if not. */
function encodeSafeLine(font: { encodeText: (text: string) => unknown }, line: string): string {
  const safe = toWinAnsi(line);
  try {
    font.encodeText(safe);
    return safe;
  } catch {
    // Rare undefined WinAnsi slots (e.g. U+0081) — degrade just those.
    return safe.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  }
}

function splitLongWord(word: string, maxWidth: number, font: any, fontSize: number): string[] {
  const safe = toWinAnsi(word);
  if (font.widthOfTextAtSize(safe, fontSize) <= maxWidth) return [word];
  // Greedy character split so a single long token can't overflow the page.
  const parts: string[] = [];
  let current = '';
  for (const char of word) {
    const test = current + char;
    if (font.widthOfTextAtSize(toWinAnsi(test), fontSize) <= maxWidth || !current) {
      current = test;
    } else {
      parts.push(current);
      current = char;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function wrapText(text: string, maxWidth: number, font: any, fontSize: number): string[] {
  const words = text.split(/\s+/).flatMap((word) => splitLongWord(word, maxWidth, font, fontSize));
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    // Strip non-latin1 characters for StandardFonts compatibility
    const safeTest = toWinAnsi(testLine);
    const width = font.widthOfTextAtSize(safeTest, fontSize);

    if (width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) lines.push(currentLine);
  return lines;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file || typeof file.arrayBuffer !== 'function') {
      return apiError('No Word (.docx) file provided', 400);
    }

    if (file.size === 0) return apiError('This Word file is empty. Please choose a valid .docx file.', 400);
    if (file.size > 50 * 1024 * 1024) return apiError('Word files must be 50MB or smaller.', 400);
    const name = (file.name || '').toLowerCase();
    if (!name.endsWith('.docx')) {
      return apiError('Only .docx Word documents are supported', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    try {
      const { convertWithLibreOffice } = await import('@/lib/libreoffice');
      const pdfBytes = await convertWithLibreOffice(buffer, 'docx', 'pdf');
      const convertedName = file.name.replace(/\.docx$/i, '');
      return pdfBinaryResponse(new Uint8Array(pdfBytes), sanitizeDownloadFileName(`${convertedName}.pdf`), {
        'x-convert-engine': 'libreoffice',
      });
    } catch (error) {
      const { isLibreOfficeMissingError } = await import('@/lib/libreoffice');
      if (!isLibreOfficeMissingError(error)) {
        console.error('LibreOffice Word to PDF failed, using text layout:', error);
      }
    }
    let blocks: DocBlock[];
    try {
      blocks = await parseDocxContent(buffer);
    } catch {
      return apiError('This .docx file could not be read. It may be corrupt — try re-saving it from Word.', 400);
    }
    if (blocks.length > 5000) {
      return apiError('This Word document is too long (5000 block max). Split it into smaller files.', 413);
    }

    if (blocks.length === 0) {
      return apiError('The Word document is empty or text could not be parsed', 400);
    }

    // Create PDF document
    const pdf = await PDFDocument.create();
    const regularFont = await pdf.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

    // Standard A4: 595.28 x 841.89 points
    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin = 50;
    const contentWidth = pageWidth - (margin * 2);

    let currentPage = pdf.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    const ensureSpace = (needed: number) => {
      if (currentY - needed >= margin) return true;
      if (pdf.getPageCount() > 500) return false;
      currentPage = pdf.addPage([pageWidth, pageHeight]);
      currentY = pageHeight - margin;
      return true;
    };

    for (const block of blocks) {
      if (block.type === 'table') {
        const colCount = Math.max(...block.rows.map((row) => row.length), 1);
        const colWidth = contentWidth / colCount;
        const cellPad = 4;
        const tableFontSize = colCount > 6 ? 8 : 9;
        const tableLine = tableFontSize + 3;

        for (let r = 0; r < block.rows.length; r++) {
          const isHeader = r === 0;
          const font = isHeader ? boldFont : regularFont;
          const wrappedCells = Array.from({ length: colCount }, (_, c) =>
            wrapText(toWinAnsi(block.rows[r][c] ?? ''), colWidth - cellPad * 2, font, tableFontSize),
          );
          const rowHeight = Math.max(...wrappedCells.map((lines) => Math.max(lines.length, 1))) * tableLine + cellPad * 2;
          if (!ensureSpace(rowHeight + 4)) {
            return apiError('This Word document is too long (500 page max). Split it into smaller files.', 413);
          }

          const rowTop = currentY;
          const rowBottom = currentY - rowHeight;
          if (isHeader) {
            currentPage.drawRectangle({
              x: margin,
              y: rowBottom,
              width: contentWidth,
              height: rowHeight,
              color: rgb(0.93, 0.95, 0.98),
            });
          }
          for (let c = 0; c < colCount; c++) {
            currentPage.drawRectangle({
              x: margin + c * colWidth,
              y: rowBottom,
              width: colWidth,
              height: rowHeight,
              borderColor: rgb(0.75, 0.78, 0.84),
              borderWidth: 0.6,
            });
            let textY = rowTop - cellPad - tableFontSize;
            for (const line of wrappedCells[c]) {
              currentPage.drawText(encodeSafeLine(font, line), {
                x: margin + c * colWidth + cellPad,
                y: textY,
                size: tableFontSize,
                font,
                color: rgb(0.12, 0.14, 0.18),
              });
              textY -= tableLine;
            }
          }
          currentY = rowBottom;
        }
        currentY -= 12;
        continue;
      }

      const p = block;
      let font = regularFont;
      let fontSize = 11;
      let lineSpacing = 16;
      let spaceAfter = 8;
      let color = rgb(0.15, 0.15, 0.15);
      const indent = p.isList ? 16 : 0;

      if (p.isHeading) {
        font = boldFont;
        if (p.headingLevel === 1) {
          fontSize = 18;
          lineSpacing = 24;
          spaceAfter = 14;
          color = rgb(0.05, 0.05, 0.05);
        } else if (p.headingLevel === 2) {
          fontSize = 14;
          lineSpacing = 20;
          spaceAfter = 10;
          color = rgb(0.1, 0.1, 0.1);
        } else {
          fontSize = 12;
          lineSpacing = 18;
          spaceAfter = 8;
        }
      } else if (p.isBold) {
        font = boldFont;
      }

      const prefix = p.isList ? '• ' : '';
      const safeParagraph = toWinAnsi(`${prefix}${p.text}`);
      const lines = wrapText(safeParagraph, contentWidth - indent, font, fontSize);

      for (const line of lines) {
        if (!ensureSpace(lineSpacing)) {
          return apiError('This Word document is too long (500 page max). Split it into smaller files.', 413);
        }

        const safeLine = encodeSafeLine(font, line);
        currentPage.drawText(safeLine, {
          x: margin + indent,
          y: currentY - fontSize,
          size: fontSize,
          font,
          color,
        });

        currentY -= lineSpacing;
      }

      currentY -= spaceAfter;
    }

    const outBytes = await pdf.save();
    const baseName = file.name.replace(/\.docx$/i, '');
    const fileName = `${baseName}.pdf`;

    return pdfBinaryResponse(outBytes, sanitizeDownloadFileName(fileName), {
      'x-convert-engine': 'text-layout',
      'x-convert-note': 'LibreOffice was unavailable. Text, lists, and tables were laid out; images and exact Word styling may differ.',
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to convert Word document to PDF', 'Word to PDF error');
  }
}
