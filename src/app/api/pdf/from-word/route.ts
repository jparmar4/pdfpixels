import { apiError, apiInternalError } from '@/lib/api-response';
import { pdfBinaryResponse, sanitizeDownloadFileName, toSafeWinAnsi } from '@/lib/pdf-api';
import { NextRequest } from 'next/server';
import { wrapPdfText } from '@/lib/pdf-unicode-text';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import sharp from 'sharp';

export const maxDuration = 60;
export const runtime = 'nodejs';

interface ParagraphItem {
  type: 'paragraph';
  text: string;
  isHeading: boolean;
  headingLevel: number;
  isBold: boolean;
  isList: boolean;
  marker?: string;
  level?: number;
  align?: 'center' | 'right';
}

interface BreakItem {
  type: 'break';
}

interface TableItem {
  type: 'table';
  rows: string[][];
}

interface ImageItem {
  type: 'image';
  bytes: Buffer;
  widthPt: number;
  heightPt: number;
}

type DocBlock = ParagraphItem | TableItem | ImageItem | BreakItem;

const EMU_PER_POINT = 12700;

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

function extractWordText(xml: string, keepBreaks = false): string {
  let text = '';
  const tokenRegex = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\b[^/]*\/>|<w:br\b[^/]*\/>|<w:cr\b[^/]*\/>/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(xml)) !== null) {
    if (match[1] !== undefined) text += decodeXmlEntities(match[1]);
    else if (match[0].startsWith('<w:tab')) text += ' ';
    else text += keepBreaks && !/w:type="page"/.test(match[0]) ? '\n' : ' ';
  }
  return keepBreaks ? text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).join('\n').trim() : text.replace(/\s+/g, ' ').trim();
}

const BOLD_RE = /<w:b\b(?![^>]*w:val="(?:0|false|off)")/i;

/** Bold only when most of the paragraph is bold, not for one emphasized word. */
function mostlyBold(xml: string): boolean {
  let bold = 0, total = 0;
  for (const run of xml.matchAll(/<w:r(?:\s[^>]*)?>([\s\S]*?)<\/w:r>/g)) {
    const len = extractWordText(run[1]).length;
    total += len;
    if (BOLD_RE.test(run[1])) bold += len;
  }
  return total > 0 && bold / total > 0.6;
}

/** Resolves list numbering from word/numbering.xml. */
function createListNumberer(xml: string) {
  const abstract = new Map<string, Map<string, { fmt: string; start: number }>>();
  for (const a of xml.matchAll(/<w:abstractNum\b[^>]*w:abstractNumId="(\d+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g)) {
    const levels = new Map<string, { fmt: string; start: number }>();
    for (const l of a[2].matchAll(/<w:lvl\b[^>]*w:ilvl="(\d+)"[^>]*>([\s\S]*?)<\/w:lvl>/g)) {
      levels.set(l[1], { fmt: /<w:numFmt\s+w:val="([^"]+)"/.exec(l[2])?.[1] ?? 'bullet', start: Number(/<w:start\s+w:val="(\d+)"/.exec(l[2])?.[1] ?? 1) });
    }
    abstract.set(a[1], levels);
  }
  const nums = new Map<string, string>();
  for (const n of xml.matchAll(/<w:num\b[^>]*w:numId="(\d+)"[^>]*>([\s\S]*?)<\/w:num>/g)) {
    nums.set(n[1], /<w:abstractNumId\s+w:val="(\d+)"/.exec(n[2])?.[1] ?? '');
  }
  const counters = new Map<string, number>();
  return (numId: string, level: number): string => {
    const def = abstract.get(nums.get(numId) ?? '')?.get(String(level));
    if (!def || def.fmt === 'bullet' || def.fmt === 'none') return '';
    const key = `${numId}:${level}`;
    const n = (counters.get(key) ?? def.start - 1) + 1;
    counters.set(key, n);
    for (let deeper = level + 1; deeper < 9; deeper++) counters.delete(`${numId}:${deeper}`);
    if (/letter/i.test(def.fmt)) {
      const ch = String.fromCharCode(97 + ((n - 1) % 26));
      return `${def.fmt.startsWith('upper') ? ch.toUpperCase() : ch}.`;
    }
    if (/roman/i.test(def.fmt) && n < 40) {
      const r = ['', 'x', 'xx', 'xxx'][Math.floor(n / 10)] + ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix'][n % 10];
      return `${def.fmt.startsWith('upper') ? r.toUpperCase() : r}.`;
    }
    return `${n}.`;
  };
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

function parseParagraph(pContent: string, numberer: (id: string, level: number) => string): ParagraphItem | null {
  let isHeading = false;
  let headingLevel = 1;
  const styleMatch = /<w:pStyle\s+[^>]*w:val="([^"]+)"/i.exec(pContent);
  if (styleMatch) {
    // Word localizes style ids (Ttulo1, berschrift1, Titre1, Kop1...).
    const style = styleMatch[1].toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    const level = /^(?:heading|ttulo|titulo|titolo|titre|berschrift|uberschrift|kop)([1-6])$/.exec(style)?.[1];
    if (level || /^(?:title|ttulo|titulo|titolo|titre|titel)$/.test(style)) {
      isHeading = true;
      headingLevel = Math.min(3, Number(level ?? 1));
    }
  }

  const text = extractWordText(pContent, true);
  if (!text) return null;
  const numId = /<w:numId\s+w:val="(\d+)"/.exec(pContent)?.[1];
  const level = Math.min(6, Number(/<w:ilvl\s+w:val="(\d+)"/.exec(pContent)?.[1] ?? 0));
  const isList = /<w:numPr\b/i.test(pContent) && numId !== '0' && !isHeading;
  const jc = /<w:jc\s+w:val="(center|right|end)"/.exec(pContent)?.[1];
  return {
    type: 'paragraph',
    text,
    isHeading,
    headingLevel,
    isBold: mostlyBold(pContent),
    isList,
    level,
    marker: isList && numId ? numberer(numId, level) : '',
    align: jc === 'center' ? 'center' : jc ? 'right' : undefined,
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
      cells.push(extractWordText(rowXml.slice(cellMatch.index, cellEnd).replace(/<\/w:p>/g, '<w:br/>')));
      cellOpen.lastIndex = cellEnd;
    }
    if (cells.some((cell) => cell.length > 0)) rows.push(cells);
    rowOpen.lastIndex = rowEnd;
  }
  return rows.length > 0 ? { type: 'table', rows } : null;
}

function imageRelationshipMap(relsXml: string): Map<string, string> {
  const map = new Map<string, string>();
  const relRe = /<Relationship\b[^>]*>/g;
  let match: RegExpExecArray | null;
  while ((match = relRe.exec(relsXml)) !== null) {
    const tag = match[0];
    const id = /\bId="([^"]+)"/.exec(tag)?.[1];
    const target = /\bTarget="([^"]+)"/.exec(tag)?.[1];
    const type = /\bType="([^"]+)"/.exec(tag)?.[1] ?? '';
    if (id && target && /\/image$/i.test(type)) map.set(id, target.replace(/\\/g, '/'));
  }
  return map;
}

function drawingExtentPt(xml: string): { widthPt: number; heightPt: number } | null {
  const cxFirst = /<wp:extent\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"/.exec(xml);
  const cyFirst = /<wp:extent\b[^>]*\bcy="(\d+)"[^>]*\bcx="(\d+)"/.exec(xml);
  const cx = Number(cxFirst?.[1] ?? cyFirst?.[2]);
  const cy = Number(cxFirst?.[2] ?? cyFirst?.[1]);
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || cx <= 0 || cy <= 0) return null;
  return { widthPt: cx / EMU_PER_POINT, heightPt: cy / EMU_PER_POINT };
}

async function loadDocxImage(zip: JSZip, target: string): Promise<Buffer | null> {
  const normalized = target.replace(/^\.\//, '').replace(/^\//, '');
  const candidates = [
    normalized.startsWith('word/') ? normalized : `word/${normalized}`,
    normalized,
  ];
  for (const candidate of candidates) {
    const file = zip.file(candidate);
    if (file) return Buffer.from(await file.async('uint8array'));
  }
  return null;
}

async function extractParagraphImages(
  paragraphXml: string,
  zip: JSZip,
  relationships: Map<string, string>,
): Promise<ImageItem[]> {
  const images: ImageItem[] = [];
  const idRe = /(?:r:embed|r:id)="([^"]+)"/g;
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  const extent = drawingExtentPt(paragraphXml);

  while ((match = idRe.exec(paragraphXml)) !== null) {
    const relId = match[1];
    if (seen.has(relId)) continue;
    seen.add(relId);
    const target = relationships.get(relId);
    if (!target) continue;
    const raw = await loadDocxImage(zip, target);
    if (!raw) continue;
    try {
      const upright = sharp(raw, { failOn: 'none' }).rotate();
      const isJpeg = raw[0] === 0xff && raw[1] === 0xd8;
      const normalized = await (isJpeg ? upright.jpeg({ quality: 88 }) : upright.png()).toBuffer();
      const meta = await sharp(normalized).metadata();
      const pixelWidth = meta.width || 1;
      const pixelHeight = meta.height || 1;
      const widthPt = extent?.widthPt ?? Math.min(495, pixelWidth * 0.75);
      const heightPt = extent?.heightPt ?? (widthPt * pixelHeight) / pixelWidth;
      images.push({ type: 'image', bytes: normalized, widthPt, heightPt });
    } catch {
      // EMF/WMF and damaged media are skipped; text layout still succeeds.
    }
  }
  return images;
}

/**
 * Extracts structured paragraphs, tables, and embedded images from a DOCX in document order.
 */
async function parseDocxContent(buffer: Buffer): Promise<DocBlock[]> {
  const zip = await JSZip.loadAsync(buffer);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid DOCX file: word/document.xml missing');
  }

  const relsXml = (await zip.file('word/_rels/document.xml.rels')?.async('text')) ?? '';
  const relationships = imageRelationshipMap(relsXml);
  const xmlText = await docXmlFile.async('text');
  const numberer = createListNumberer((await zip.file('word/numbering.xml')?.async('text')) ?? '');
  const body = (/<w:body\b[^>]*>([\s\S]*)<\/w:body>/.exec(xmlText)?.[1] ?? xmlText)
    // Empty self-closing paragraphs and duplicate fallback content.
    .replace(/<w:p(?:\s[^>]*)?\/>/g, '')
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '');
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
      const images = relationships.size > 0 ? await extractParagraphImages(chunk, zip, relationships) : [];
      const paragraph = parseParagraph(chunk, numberer);
      const drawingAt = chunk.search(/<w:drawing\b|<w:pict\b|<v:imagedata\b/i);
      const textAt = chunk.search(/<w:t[\s>]/);
      const breakAt = chunk.search(/<w:br\b[^>]*w:type="page"/);
      const breakBefore = /<w:pageBreakBefore\b(?![^>]*w:val="(?:0|false)")/.test(chunk) || (breakAt >= 0 && textAt > breakAt);
      if (breakBefore) blocks.push({ type: 'break' });
      const imageFirst = images.length > 0 && drawingAt >= 0 && (textAt < 0 || drawingAt < textAt);
      if (imageFirst) blocks.push(...images);
      if (paragraph) blocks.push(paragraph);
      if (!imageFirst) blocks.push(...images);
      if (breakAt >= 0 && !breakBefore) blocks.push({ type: 'break' });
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
    const unicode = await createServerPdfTextWriter(pdf).layoutFonts(
      blocks.flatMap((b) => (b.type === 'paragraph' ? [b.text] : b.type === 'table' ? b.rows.flat() : [])),
    );
    const regularFont = unicode?.regular ?? await pdf.embedFont(StandardFonts.Helvetica);
    const boldFont = unicode?.bold ?? await pdf.embedFont(StandardFonts.HelveticaBold);
    const clean = unicode ? unicode.clean : toWinAnsi;
    const wrap = unicode
      ? (text: string, maxWidth: number, font: typeof regularFont, size: number) => wrapPdfText(text, font, size, maxWidth)
      : wrapText;
    const encode = unicode ? (_font: unknown, line: string) => line : encodeSafeLine;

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
      if (block.type === 'break') {
        if (currentY < pageHeight - margin) ensureSpace(pageHeight);
        continue;
      }
      if (block.type === 'image') {
        const maxWidth = contentWidth;
        const maxHeight = pageHeight - margin * 2;
        const scale = Math.min(1, maxWidth / block.widthPt, maxHeight / block.heightPt);
        const drawWidth = Math.max(24, block.widthPt * scale);
        const drawHeight = Math.max(24, block.heightPt * scale);
        if (!ensureSpace(drawHeight + 10)) {
          return apiError('This Word document is too long (500 page max). Split it into smaller files.', 413);
        }
        try {
          const embedded = block.bytes[0] === 0xff ? await pdf.embedJpg(block.bytes) : await pdf.embedPng(block.bytes);
          currentPage.drawImage(embedded, {
            x: margin,
            y: currentY - drawHeight,
            width: drawWidth,
            height: drawHeight,
          });
          currentY -= drawHeight + 10;
        } catch {
          // Skip an image pdf-lib cannot embed and keep the rest of the document.
        }
        continue;
      }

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
            wrap(clean(block.rows[r][c] ?? ''), colWidth - cellPad * 2, font, tableFontSize),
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
              currentPage.drawText(encode(font, line), {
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
      const indent = p.isList ? 30 + (p.level ?? 0) * 16 : 0;
      if (p.isList) spaceAfter = 4;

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

      // Keep a heading on the same page as the text after it.
      if (p.isHeading && currentY < pageHeight - margin) {
        if (!ensureSpace(lineSpacing * 3)) {
          return apiError('This Word document is too long (500 page max). Split it into smaller files.', 413);
        }
        currentY -= 6;
      }
      const lines = p.text.split('\n').flatMap((part) => wrap(clean(part), contentWidth - indent, font, fontSize));

      for (const [index, line] of lines.entries()) {
        if (!ensureSpace(lineSpacing)) {
          return apiError('This Word document is too long (500 page max). Split it into smaller files.', 413);
        }

        const safeLine = encode(font, line);
        if (p.isList && index === 0) {
          if (p.marker) currentPage.drawText(p.marker, { x: margin + indent - 20, y: currentY - fontSize, size: fontSize, font: regularFont, color });
          else currentPage.drawEllipse({ x: margin + indent - 10, y: currentY - fontSize * 0.65, xScale: 2, yScale: 2, color });
        }
        const slack = p.align ? Math.max(0, contentWidth - indent - font.widthOfTextAtSize(safeLine, fontSize)) : 0;
        currentPage.drawText(safeLine, {
          x: margin + indent + (p.align === 'center' ? slack / 2 : slack),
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
      'x-convert-note': 'LibreOffice was unavailable. Text, lists, tables, and images were laid out; exact Word styling may differ.',
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to convert Word document to PDF', 'Word to PDF error');
  }
}
