import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { toSafeWinAnsi } from '@/lib/pdf-api';
import { wrapPdfText } from '@/lib/pdf-unicode-text';
import { createServerPdfTextWriter } from '@/lib/pdf-unicode-text-server';

function decodeXmlEntities(raw: string): string {
  return raw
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
    })
    .replace(/&amp;/g, '&');
}

function colRefToIndex(cellRef: string): number {
  const letters = /^[A-Z]+/i.exec(cellRef)?.[0]?.toUpperCase() ?? '';
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx > 0 ? idx - 1 : -1;
}

const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1];

const BUILTIN_FORMATS: Record<number, string> = {
  1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00',
  14: 'yyyy-mm-dd', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM',
  20: 'h:mm', 21: 'h:mm:ss', 22: 'yyyy-mm-dd h:mm', 37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00',
  45: 'mm:ss', 46: '[h]:mm:ss', 49: '@',
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatExcelDate(serial: number, code: string, date1904: boolean): string {
  const ms = Math.round((serial + (date1904 ? 1462 : 0) - 25569) * 86400) * 1000;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return String(serial);
  const pad = (n: number) => String(n).padStart(2, '0');
  const twelve = /AM\/PM|A\/P/i.test(code);
  const tokens = code.match(/"[^"]*"|\\.|\[h+\]|\[m+\]|\[s+\]|AM\/PM|A\/P|y+|m+|d+|h+|s+|./gi) || [];
  const kinds = tokens.map((t) => t[0].toLowerCase());
  return tokens.map((t, i) => {
    const k = kinds[i];
    if (k === '"') return t.slice(1, -1);
    if (k === '\\') return t.slice(1);
    if (k === '[') {
      const unit = t[1].toLowerCase();
      return String(Math.floor(serial * (unit === 'h' ? 24 : unit === 'm' ? 1440 : 86400) + 1e-6));
    }
    if (/^a/i.test(t) && t.includes('/')) return d.getUTCHours() < 12 ? 'AM' : 'PM';
    if (k === 'y') return t.length <= 2 ? pad(d.getUTCFullYear() % 100) : String(d.getUTCFullYear());
    if (k === 'd') {
      if (t.length >= 4) return DAYS[d.getUTCDay()];
      if (t.length === 3) return DAYS[d.getUTCDay()].slice(0, 3);
      return t.length === 2 ? pad(d.getUTCDate()) : String(d.getUTCDate());
    }
    if (k === 'h') {
      const h = twelve ? d.getUTCHours() % 12 || 12 : d.getUTCHours();
      return t.length >= 2 ? pad(h) : String(h);
    }
    if (k === 's') return t.length >= 2 ? pad(d.getUTCSeconds()) : String(d.getUTCSeconds());
    if (k === 'm') {
      const near = (dir: number) => {
        for (let j = i + dir; j >= 0 && j < tokens.length; j += dir) if (/[ymdhs\[]/.test(kinds[j])) return tokens[j].replace('[', '')[0].toLowerCase();
        return '';
      };
      if (t.length <= 2 && (near(-1) === 'h' || near(1) === 's')) return t.length === 2 ? pad(d.getUTCMinutes()) : String(d.getUTCMinutes());
      const m = d.getUTCMonth();
      if (t.length >= 4) return MONTHS[m];
      if (t.length === 3) return MONTHS[m].slice(0, 3);
      return t.length === 2 ? pad(m + 1) : String(m + 1);
    }
    return t;
  }).join('');
}

/** Applies the common Excel number formats: dates, percentages, currency, grouping. */
export function formatExcelNumber(raw: string, format: string | undefined, date1904 = false): string {
  const value = Number(raw);
  if (raw === '' || !Number.isFinite(value)) return raw;
  const general = () => String(Number(value.toPrecision(11)));
  if (!format || /^general$/i.test(format) || format === '@') return general();

  const sections = format.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  const useAbs = value < 0 && sections.length > 1 && sections[1] !== '';
  let code = (useAbs ? sections[1] : value === 0 && sections[2] ? sections[2] : sections[0]);
  code = code.replace(/\[\$-[^\]]*\]/g, '').replace(/\[\$([^\]-]*)[^\]]*\]/g, '"$1"')
    .replace(/\[(?![hms]+\])[^\]]*\]/gi, '').replace(/_./g, '').replace(/\*./g, '');
  const bare = code.replace(/"[^"]*"|\\./g, '');
  if (/[ymdhs]/i.test(bare.replace(/E[+-]/gi, '')) && !/[#0]/.test(bare.replace(/s\.0+/i, 's'))) {
    return formatExcelDate(value, code, date1904);
  }
  const match = /^((?:"[^"]*"|\\.|[^#0?.,"\\])*)([#0?,]*\.?[#0?]*)([\s\S]*)$/.exec(code);
  if (!match || !/[#0?]/.test(match[2])) return general();
  const literal = (s: string) => s.replace(/"([^"]*)"|\\(.)/g, (_, a, b) => a ?? b);
  const [, prefix, digits, suffix] = match;
  if (/E[+-]/i.test(suffix)) return value.toExponential((digits.split('.')[1] || '').length).toUpperCase();
  let n = useAbs ? Math.abs(value) : value;
  if (suffix.includes('%') || prefix.includes('%')) n *= 100;
  const trailing = /,+$/.exec(digits)?.[0].length || 0;
  n /= 1000 ** trailing;
  const decimals = Math.min(10, (digits.split('.')[1] || '').length);
  const minDecimals = (digits.split('.')[1] || '').replace(/[^0]/g, '').length;
  let text = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: minDecimals, maximumFractionDigits: decimals, useGrouping: /\d|#/.test(digits) && /[#0],[#0]/.test(digits),
  });
  if (/^0{2,}$/.test(digits)) text = text.padStart(digits.length, '0');
  return `${n < 0 ? '-' : ''}${literal(prefix)}${text}${literal(suffix)}`.trim();
}

function resolvePart(base: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/');
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

async function readRels(zip: JSZip, path: string): Promise<Map<string, string>> {
  const rels = new Map<string, string>();
  const xml = (await zip.file(path)?.async('string')) || '';
  for (const m of xml.matchAll(/<Relationship\b([^>]*)>/g)) {
    const id = attr(m[1], 'Id');
    const target = attr(m[1], 'Target');
    if (id && target && attr(m[1], 'TargetMode') !== 'External') rels.set(id, decodeXmlEntities(target));
  }
  return rels;
}

export interface XlsxSheet { name: string; rows: string[][] }

/**
 * Pure-JS fallback parser for ECMA-376 .xlsx workbooks when LibreOffice is absent.
 * Reads every visible worksheet with shared strings, sparse cells and number formats applied.
 */
export async function xlsxBufferToSheets(buffer: Buffer | Uint8Array): Promise<XlsxSheet[]> {
  const zip = await JSZip.loadAsync(buffer);
  // Some generators prefix every element (x:row, x:c).
  const read = async (path: string) => ((await zip.file(path)?.async('string')) || '').replace(/<(\/?)[A-Za-z]\w*:(?=[A-Za-z])/g, '<$1');

  const sharedStrings: string[] = [];
  const sharedXml = await read('xl/sharedStrings.xml');
  for (const match of sharedXml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)) {
    let combined = '';
    for (const tm of (match[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s+[^>]*?)?(?<!\/)>([\s\S]*?)<\/t>/g)) {
      combined += decodeXmlEntities(tm[1]);
    }
    sharedStrings.push(combined);
  }

  const stylesXml = await read('xl/styles.xml');
  const custom = new Map<number, string>();
  for (const m of stylesXml.matchAll(/<numFmt\b([^>]*)>/g)) {
    custom.set(Number(attr(m[1], 'numFmtId')), decodeXmlEntities(attr(m[1], 'formatCode') || ''));
  }
  const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml)?.[1] || '';
  const formats = [...xfs.matchAll(/<xf\b([^>]*)>/g)].map((m) => {
    const id = Number(attr(m[1], 'numFmtId') || 0);
    return custom.get(id) ?? BUILTIN_FORMATS[id] ?? (id >= 27 && id <= 36 ? 'yyyy-mm-dd' : undefined);
  });

  const workbookXml = await read('xl/workbook.xml');
  const date1904 = /<workbookPr\b[^>]*date1904="(1|true)"/.test(workbookXml);
  const rels = await readRels(zip, 'xl/_rels/workbook.xml.rels');
  let targets: Array<{ name: string; path: string }> = [];
  for (const m of workbookXml.matchAll(/<sheet\b([^>]*)>/g)) {
    if (/hidden/i.test(attr(m[1], 'state') || '')) continue;
    const target = rels.get(/\s\w+:id="([^"]*)"/.exec(m[1])?.[1] || '');
    if (target) targets.push({ name: decodeXmlEntities(attr(m[1], 'name') || ''), path: resolvePart('xl', target) });
  }
  targets = targets.filter((t) => zip.file(t.path));
  if (targets.length === 0) {
    targets = Object.keys(zip.files)
      .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
      .sort((a, b) => Number(/sheet(\d+)/i.exec(a)![1]) - Number(/sheet(\d+)/i.exec(b)![1]))
      .map((path, i) => ({ name: `Sheet${i + 1}`, path }));
  }
  if (targets.length === 0) throw new Error('No worksheet XML found inside .xlsx archive.');

  const sheets: XlsxSheet[] = [];
  for (const target of targets.slice(0, 50)) {
    const sheetXml = await read(target.path);
    const rows: string[][] = [];
    for (const rowMatch of sheetXml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      if (!rowMatch[2] || /^(1|true)$/.test(attr(rowMatch[1], 'hidden') || '')) continue;
      const cells: string[] = [];
      for (const cellMatch of rowMatch[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cellMatch[1] ?? '';
        const body = cellMatch[2] ?? '';
        const typeAttr = attr(attrs, 't') ?? '';
        let value = '';
        if (typeAttr === 'inlineStr') {
          for (const part of body.matchAll(/<t(?:\s+[^>]*?)?(?<!\/)>([\s\S]*?)<\/t>/g)) value += decodeXmlEntities(part[1]);
        } else {
          const vText = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(body)?.[1];
          if (vText !== undefined) {
            const decoded = decodeXmlEntities(vText);
            if (typeAttr === 's') value = sharedStrings[Number.parseInt(decoded, 10)] ?? '';
            else if (typeAttr === 'b') value = decoded === '1' ? 'TRUE' : 'FALSE';
            else if (typeAttr === '' || typeAttr === 'n') value = formatExcelNumber(decoded.trim(), formats[Number(attr(attrs, 's') || 0)], date1904);
            else value = decoded;
          }
        }
        const index = colRefToIndex(attr(attrs, 'r') ?? '');
        if (index > 200) continue;
        if (index >= 0) {
          while (cells.length <= index) cells.push('');
          cells[index] = value.trim();
        } else cells.push(value.trim());
      }
      if (cells.some((cell) => cell.length > 0)) rows.push(cells);
      if (rows.length > 5000) break;
    }
    if (!rows.length) continue;
    // Drop empty leading columns.
    let lead = 200;
    for (const row of rows) lead = Math.min(lead, row.findIndex(Boolean));
    sheets.push({ name: target.name, rows: lead > 0 ? rows.map((row) => row.slice(lead)) : rows });
  }

  if (sheets.length === 0) throw new Error('The Excel worksheet contains no readable cells.');
  return sheets;
}

function wrapTextToWidth(
  text: string,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  fontSize: number,
  maxWidth: number,
  clean?: (t: string) => string,
): string[] {
  if (clean) return wrapPdfText(clean(text), font, fontSize, maxWidth);
  const safe = toSafeWinAnsi(text).trim();
  if (!safe) return [];
  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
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
  }
  if (current) lines.push(current);
  return lines;
}

type SlideBlock = { text: string; bullet: boolean } | { table: string[][] };

function paragraphText(xml: string): string {
  let line = '';
  for (const tm of xml.replace(/<a:br\b[^>]*?(?:\/>|>[\s\S]*?<\/a:br>)/g, '<a:t> </a:t>').matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)) {
    line += decodeXmlEntities(tm[1]);
  }
  return line.replace(/\s+/g, ' ').trim();
}

function readSlideBlocks(xml: string): SlideBlock[] {
  const blocks: SlideBlock[] = [];
  for (const m of xml.matchAll(/<a:tbl\b[^>]*>([\s\S]*?)<\/a:tbl>|<a:p\b[^>]*?(?:\/>|>([\s\S]*?)<\/a:p>)/g)) {
    if (m[1] !== undefined) {
      const table = [...m[1].matchAll(/<a:tr\b[^>]*>([\s\S]*?)<\/a:tr>/g)].map((tr) =>
        [...tr[1].matchAll(/<a:tc\b[^>]*?(?:\/>|>([\s\S]*?)<\/a:tc>)/g)].map((tc) =>
          [...(tc[1] || '').matchAll(/<a:p\b[^>]*?(?:\/>|>([\s\S]*?)<\/a:p>)/g)].map((p) => paragraphText(p[1] || '')).filter(Boolean).join(' ')));
      const filled = table.filter((row) => row.some(Boolean));
      if (filled.length) blocks.push({ table: filled });
      continue;
    }
    const text = paragraphText(m[2] || '');
    if (text) blocks.push({ text, bullet: /<a:buFont|<a:buChar|<a:buAutoNum/.test(m[2]) });
  }
  return blocks;
}

/**
 * Pure-JS fallback converter for ECMA-376 .pptx decks when LibreOffice is absent.
 * Renders each slide on a crisp 16:9 widescreen PDF page with title hierarchy,
 * wrapped bullet points, tables, images and slide pagination footer.
 */
export async function pptxBufferToPdf(
  buffer: Buffer | Uint8Array,
  deckTitle = 'Presentation',
): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(buffer);
  // The presentation part holds the real slide order.
  const presentation = (await zip.file('ppt/presentation.xml')?.async('string')) || '';
  const deckRels = await readRels(zip, 'ppt/_rels/presentation.xml.rels');
  let slidePaths = [...presentation.matchAll(/<p:sldId\b([^>]*)>/g)]
    .map((m) => deckRels.get(/\s\w+:id="([^"]*)"/.exec(m[1])?.[1] || ''))
    .filter((t): t is string => Boolean(t))
    .map((t) => resolvePart('ppt', t))
    .filter((p) => zip.file(p));
  if (slidePaths.length === 0) {
    slidePaths = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => Number(/slide(\d+)/i.exec(a)![1]) - Number(/slide(\d+)/i.exec(b)![1]));
  }

  if (slidePaths.length === 0) {
    throw new Error('No slides found in .pptx archive.');
  }

  const slides: Array<{ blocks: SlideBlock[]; images: Uint8Array[] }> = [];
  for (const slidePath of slidePaths) {
    const xml = await zip.file(slidePath)!.async('string');
    if (/<p:sld\b[^>]*\sshow="(0|false)"/.test(xml)) continue;
    const images: Uint8Array[] = [];
    const rels = await readRels(zip, `${slidePath.replace('ppt/slides/', 'ppt/slides/_rels/')}.rels`);
    for (const target of rels.values()) {
      if (!/\.(png|jpe?g)$/i.test(target) || images.length >= 4) continue;
      const media = zip.file(resolvePart('ppt/slides', target));
      if (media) images.push(await media.async('uint8array'));
    }
    slides.push({ blocks: readSlideBlocks(xml), images });
  }
  if (slides.length === 0) throw new Error('No visible slides found in .pptx archive.');

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(deckTitle);
  const allText = slides.flatMap((s) => s.blocks.flatMap((b) => ('table' in b ? b.table.flat() : [b.text])));
  const unicode = await createServerPdfTextWriter(pdfDoc).layoutFonts([deckTitle, ...allText]);
  const regular = unicode?.regular ?? await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = unicode?.bold ?? await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const clean = unicode?.clean ?? toSafeWinAnsi;

  const pageWidth = 960;
  const pageHeight = 540;
  const marginX = 56;
  const contentWidth = pageWidth - marginX * 2;
  const totalSlides = slides.length;

  for (let s = 0; s < totalSlides; s++) {
    const slide = slides[s];
    const first = slide.blocks[0];
    const hasTitle = first !== undefined && !('table' in first);
    const heading = hasTitle ? (first as { text: string }).text : slide.images.length || first ? '' : `Slide ${s + 1}`;
    const body = hasTitle ? slide.blocks.slice(1) : slide.blocks;

    let page = pdfDoc.addPage([pageWidth, pageHeight]);

    const drawChrome = (targetPage: typeof page, continued: boolean) => {
      targetPage.drawRectangle({
        x: 0,
        y: pageHeight - 6,
        width: pageWidth,
        height: 6,
        color: rgb(0.31, 0.27, 0.9),
      });
      targetPage.drawText(
        clean(`${deckTitle}  -  Slide ${s + 1} of ${totalSlides}${continued ? ' (cont.)' : ''}`),
        {
          x: marginX,
          y: 22,
          size: 9,
          font: regular,
          color: rgb(0.45, 0.48, 0.55),
        },
      );
    };

    drawChrome(page, false);
    const nextPage = () => {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      drawChrome(page, true);
      cursorY = pageHeight - 56;
    };

    let cursorY = pageHeight - 64;
    if (heading) {
      const titleLines = wrapTextToWidth(heading, bold, 24, contentWidth, unicode?.clean);
      for (const line of titleLines) {
        page.drawText(line, {
          x: marginX,
          y: cursorY,
          size: 24,
          font: bold,
          color: rgb(0.08, 0.1, 0.16),
        });
        cursorY -= 30;
      }

      page.drawLine({
        start: { x: marginX, y: cursorY + 8 },
        end: { x: pageWidth - marginX, y: cursorY + 8 },
        thickness: 1.5,
        color: rgb(0.88, 0.9, 0.94),
      });
      cursorY -= 18;
    }

    const images = [];
    for (const bytes of slide.images) {
      try {
        images.push(bytes[0] === 0x89 ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes));
      } catch {
        // Skip unsupported or corrupt slide media and keep the text layout.
      }
    }

    // Text and pictures sit side by side, as on most slides.
    const top = cursorY + 12;
    const sideBySide = images.length > 0 && body.length > 0;
    const textWidth = sideBySide ? contentWidth * 0.52 : contentWidth;
    if (images.length) {
      const boxX = sideBySide ? marginX + contentWidth * 0.56 : marginX;
      const boxW = sideBySide ? contentWidth * 0.44 : contentWidth;
      const cols = !sideBySide && images.length > 1 ? 2 : 1;
      const rowsCount = Math.ceil(images.length / cols);
      const gap = 12;
      const cellW = (boxW - gap * (cols - 1)) / cols;
      const cellH = (top - 48 - gap * (rowsCount - 1)) / rowsCount;
      images.forEach((img, i) => {
        const scale = Math.min(cellW / img.width, cellH / img.height, 2);
        const w = img.width * scale;
        const h = img.height * scale;
        const cx = boxX + (i % cols) * (cellW + gap);
        const cy = top - Math.floor(i / cols) * (cellH + gap);
        page.drawImage(img, { x: cx + (cellW - w) / 2, y: cy - h, width: w, height: h });
      });
    }

    for (const block of body) {
      if ('table' in block) {
        const colCount = Math.min(12, Math.max(...block.table.map((r) => r.length)));
        const size = colCount > 6 ? 10 : 13;
        const colW = textWidth / colCount;
        cursorY += 8;
        block.table.forEach((row, r) => {
          const font = r === 0 ? bold : regular;
          const wrapped = Array.from({ length: colCount }, (_, c) => wrapTextToWidth(row[c] ?? '', font, size, colW - 12, unicode?.clean).slice(0, 8));
          const rowH = Math.max(1, ...wrapped.map((l) => l.length)) * (size + 4) + 10;
          if (cursorY - rowH < 48) nextPage();
          for (let c = 0; c < colCount; c++) {
            const x = marginX + c * colW;
            page.drawRectangle({
              x, y: cursorY - rowH, width: colW, height: rowH,
              color: r === 0 ? rgb(0.9, 0.91, 0.98) : rgb(1, 1, 1),
              borderColor: rgb(0.78, 0.81, 0.86), borderWidth: 0.75,
            });
            wrapped[c].forEach((line, i) => {
              page.drawText(line, { x: x + 6, y: cursorY - 5 - size - i * (size + 4), size, font, color: rgb(0.12, 0.15, 0.22) });
            });
          }
          cursorY -= rowH;
        });
        cursorY -= 26;
        continue;
      }
      const para = block;
      const wrapped = wrapTextToWidth(para.text, regular, 14, textWidth - (para.bullet ? 18 : 0), unicode?.clean);
      for (let i = 0; i < wrapped.length; i++) {
        if (cursorY < 54) nextPage();
        if (para.bullet && i === 0) {
          page.drawEllipse({ x: marginX + 5, y: cursorY + 5, xScale: 2.6, yScale: 2.6, color: rgb(0.31, 0.27, 0.9) });
        }
        page.drawText(wrapped[i], {
          x: marginX + (para.bullet ? 18 : 0),
          y: cursorY,
          size: 14,
          font: regular,
          color: rgb(0.18, 0.22, 0.29),
        });
        cursorY -= 21;
      }
      cursorY -= 6;
    }
  }

  return pdfDoc.save();
}
