import type { PDFDocument, PDFFont, PDFPage, PDFPageDrawTextOptions } from 'pdf-lib';
import { ensureFontkitRuntime } from '@/lib/fontkit-runtime';
import { createShapedFont, createShaper, isRtlParagraph, isShapedFont, needsShaping, padSubsetGlyphs, tagRtlLine, type ShapedFace, type Shaper } from '@/lib/pdf-shaped-text';

/**
 * Draws text in any script with pdf-lib.
 * Latin text keeps the caller's standard font. Other scripts lazily embed a
 * subset of a bundled Unicode font, so Japanese, Cyrillic, Arabic, Hindi and
 * extended Latin survive export instead of being stripped.
 */

type FontKind = 'latin' | 'latinBold' | 'cjk' | 'arabic' | 'devanagari';

const FONT_PATHS: Record<FontKind, string> = {
  latin: '/pdfjs/standard_fonts/LiberationSans-Regular.ttf',
  latinBold: '/pdfjs/standard_fonts/LiberationSans-Bold.ttf',
  cjk: '/fonts/ocr/DroidSansFallback.ttf',
  arabic: '/fonts/ocr/NotoSansArabic-Regular.ttf',
  devanagari: '/fonts/ocr/NotoSansDevanagari-Regular.ttf',
};

// Characters in the 0x80–0x9F slots of WinAnsi that standard PDF fonts encode.
const WIN_ANSI_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const DEVANAGARI_RE = /[\u0900-\u097F\uA8E0-\uA8FF]/;
const CJK_RE = /[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF]/;

export type FontLoader = (publicPath: string) => Promise<Uint8Array | null>;

let customLoader: FontLoader | null = null;
const bytesCache = new Map<string, Promise<Uint8Array | null>>();

/** Server routes and tests register a filesystem loader here. */
export function setPdfFontLoader(loader: FontLoader) {
  customLoader = loader;
}

async function defaultLoader(publicPath: string): Promise<Uint8Array | null> {
  if (typeof window !== 'undefined' || typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') {
    const res = await fetch(publicPath);
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  }
  const proc = (globalThis as { process?: { cwd?: () => string; getBuiltinModule?: (id: string) => unknown } }).process;
  const fs = proc?.getBuiltinModule?.('fs') as { promises: { readFile: (p: string) => Promise<Uint8Array> } } | undefined;
  if (!fs || !proc?.cwd) return null;
  return new Uint8Array(await fs.promises.readFile(`${proc.cwd()}/public${publicPath}`));
}

function loadFontBytes(kind: FontKind): Promise<Uint8Array | null> {
  const publicPath = FONT_PATHS[kind];
  let pending = bytesCache.get(publicPath);
  if (!pending) {
    pending = (customLoader ?? defaultLoader)(publicPath).catch(() => null).then((bytes) => {
      if (!bytes) bytesCache.delete(publicPath);
      return bytes;
    });
    bytesCache.set(publicPath, pending);
  }
  return pending;
}

function isWinAnsiChar(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WIN_ANSI_EXTRA.includes(ch);
}

export function normalizePdfText(value: string): string {
  return (value || '')
    .normalize('NFC')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B\uFEFF\uFE0E\uFE0F]/g, '')
    .replace(/[\u2002-\u200A\u202F]/g, ' ');
}

export function isWinAnsiText(value: string): boolean {
  for (const ch of normalizePdfText(value)) if (!isWinAnsiChar(ch)) return false;
  return true;
}

function toWinAnsi(value: string): string {
  let out = '';
  for (const ch of value) out += isWinAnsiChar(ch) ? ch : '?';
  return out;
}

function kindFor(ch: string, bold: boolean): FontKind {
  if (ARABIC_RE.test(ch)) return 'arabic';
  if (DEVANAGARI_RE.test(ch)) return 'devanagari';
  if (CJK_RE.test(ch)) return 'cjk';
  return bold ? 'latinBold' : 'latin';
}

type Coverage = { font: PDFFont; has: (ch: string) => boolean };

export interface PreparedText {
  width: (size: number) => number;
  draw: (page: PDFPage, options: Omit<PDFPageDrawTextOptions, 'font'>) => void;
}

export interface PdfTextWriter {
  prepare: (text: string, baseFont: PDFFont, bold?: boolean) => Promise<PreparedText>;
  /** A single embedded font able to render every value, for AcroForm appearances. */
  fontForAll: (values: string[]) => Promise<PDFFont | null>;
  /** Regular and bold fonts covering a whole document, for layout engines. */
  layoutFonts: (values: string[]) => Promise<LayoutFonts | null>;
}

export interface LayoutFonts {
  regular: PDFFont;
  bold: PDFFont;
  /** Drops characters the chosen font cannot draw. Keeps line breaks. */
  clean: (text: string) => string;
}

/** Wraps text to a width, breaking inside long words and CJK runs. */
export function wrapPdfText(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxWidth: number): string[] {
  const lines = wrapLines(text, font, size, maxWidth);
  return isShapedFont(font) && isRtlParagraph(text) ? lines.map((l) => tagRtlLine(l, maxWidth)) : lines;
}

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = (word: string) => (segmenter && needsShaping(word) ? Array.from(segmenter.segment(word), (s) => s.segment) : Array.from(word));

function wrapLines(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  let lineWidth = 0;
  const space = font.widthOfTextAtSize(' ', size);
  const flush = () => {
    if (line) lines.push(line);
    line = '';
    lineWidth = 0;
  };
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const width = font.widthOfTextAtSize(word, size);
    const gap = line ? space : 0;
    if (lineWidth + gap + width <= maxWidth) {
      line = line ? `${line} ${word}` : word;
      lineWidth += gap + width;
      continue;
    }
    if (width <= maxWidth || !CJK_RE.test(word)) flush();
    else if (line) {
      line += ' ';
      lineWidth += space;
    }
    if (width <= maxWidth) {
      line = word;
      lineWidth = width;
      continue;
    }
    for (const ch of graphemes(word)) {
      const w = font.widthOfTextAtSize(ch, size);
      if (line && lineWidth + w > maxWidth && !'、。，．）」』！？'.includes(ch)) flush();
      line += ch;
      lineWidth += w;
    }
  }
  flush();
  return lines;
}

export function createPdfTextWriter(pdf: PDFDocument): PdfTextWriter {
  const embedded = new Map<FontKind, Promise<Coverage | null>>();
  let registered: Promise<void> | null = null;

  const register = () => {
    registered ??= (async () => {
      ensureFontkitRuntime();
      const mod = await import('@pdf-lib/fontkit');
      const fontkit = ('default' in mod ? mod.default : mod) as Parameters<typeof pdf.registerFontkit>[0];
      pdf.registerFontkit(fontkit);
    })();
    return registered;
  };

  const getCoverage = (kind: FontKind) => {
    let pending = embedded.get(kind);
    if (!pending) {
      pending = (async () => {
        try {
          const bytes = await loadFontBytes(kind);
          if (!bytes) return null;
          await register();
          const font = await pdf.embedFont(bytes, { subset: true });
          padSubsetGlyphs(font);
          const set = new Set(font.getCharacterSet());
          return { font, has: (ch: string) => set.has(ch.codePointAt(0) ?? 0) };
        } catch {
          return null;
        }
      })();
      embedded.set(kind, pending);
    }
    return pending;
  };

  const build = (runs: Array<{ text: string; font: PDFFont }>): PreparedText => ({
    width: (size) => runs.reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0),
    draw: (page, options) => {
      const size = options.size ?? 12;
      const rot = options.rotate as { angle?: number } | undefined;
      const rad = ((rot?.angle ?? 0) * Math.PI) / 180;
      let x = options.x ?? 0;
      let y = options.y ?? 0;
      for (const run of runs) {
        if (!run.text) continue;
        page.drawText(run.text, { ...options, x, y, size, font: run.font });
        if (runs.length > 1) {
          const advance = run.font.widthOfTextAtSize(run.text, size);
          x += Math.cos(rad) * advance;
          y += Math.sin(rad) * advance;
        }
      }
    },
  });

  const pickFor = async (ch: string, bold: boolean): Promise<Coverage | null> => {
    const preferred = kindFor(ch, bold);
    const order: FontKind[] = Array.from(new Set<FontKind>([preferred, 'latin', 'cjk']));
    for (const kind of order) {
      const coverage = await getCoverage(kind);
      if (coverage?.has(ch)) return coverage;
    }
    return null;
  };

  const shaperCache = new Map<string, Promise<{ shaper: Shaper; base: PDFFont; faces: ShapedFace[] } | null>>();
  const getShaper = (text: string, bold: boolean) => {
    const kinds: Array<ShapedFace['kind']> = ['latin'];
    if (DEVANAGARI_RE.test(text) || text.includes('₹')) kinds.push('devanagari');
    if (ARABIC_RE.test(text)) kinds.push('arabic');
    if (CJK_RE.test(text)) kinds.push('cjk');
    const key = kinds.join() + bold;
    let pending = shaperCache.get(key);
    if (!pending) {
      pending = (async () => {
        const lib = await import('pdf-lib');
        const faces: ShapedFace[] = [];
        for (const kind of kinds) {
          const c = await getCoverage(kind === 'latin' && bold ? 'latinBold' : kind);
          if (c) faces.push({ kind, ...c });
        }
        if (faces.length < kinds.length) return null;
        return { shaper: createShaper(lib, pdf, faces, bold && kinds.length > 1), base: faces[0].font, faces };
      })();
      shaperCache.set(key, pending);
    }
    return pending;
  };

  return {
    async prepare(raw, baseFont, bold = false) {
      const text = normalizePdfText(raw);
      if (isWinAnsiText(text)) return build([{ text, font: baseFont }]);
      if (needsShaping(text) || text.includes('₹')) {
        const s = await getShaper(text, bold);
        if (s) return { width: (size) => s.shaper.width(text, size), draw: (page, options) => s.shaper.draw(page, text, options) };
      }

      const chars = Array.from(text);
      // Prefer one font for the whole line so the baseline and weight stay even.
      const lead = chars.find((ch) => CJK_RE.test(ch) || ARABIC_RE.test(ch) || DEVANAGARI_RE.test(ch));
      const whole = await getCoverage(lead ? kindFor(lead, bold) : bold ? 'latinBold' : 'latin');
      if (whole && chars.every((ch) => whole.has(ch))) return build([{ text, font: whole.font }]);

      const runs: Array<{ text: string; font: PDFFont }> = [];
      for (const ch of chars) {
        const prev = runs[runs.length - 1];
        let font: PDFFont;
        let glyph = ch;
        if (isWinAnsiChar(ch)) {
          font = prev && prev.font === whole?.font && whole.has(ch) ? whole.font : baseFont;
        } else {
          const coverage = ch === '\u200C' || ch === '\u200D' ? null : await pickFor(ch, bold);
          if (coverage) font = coverage.font;
          else if (ch === '\u200C' || ch === '\u200D') continue;
          else {
            font = baseFont;
            glyph = toWinAnsi(ch);
          }
        }
        if (prev && prev.font === font) prev.text += glyph;
        else runs.push({ text: glyph, font });
      }
      return build(runs);
    },

    async layoutFonts(values) {
      const joined = normalizePdfText(values.join(' '));
      const chars = Array.from(new Set(Array.from(joined)));
      if (chars.every(isWinAnsiChar)) return null;
      if (needsShaping(joined) || joined.includes('₹')) {
        const [reg, heavy] = await Promise.all([getShaper(joined, false), getShaper(joined, true)]);
        if (reg && heavy) {
          const covered = (ch: string) => ch === '\u200C' || ch === '\u200D' || reg.faces.some((f) => f.has(ch));
          return {
            regular: createShapedFont(pdf, reg.base, reg.shaper),
            bold: createShapedFont(pdf, heavy.base, heavy.shaper),
            clean: (text) => text.split(/\r\n?|\n/).map((line) => Array.from(normalizePdfText(line))
              .map((ch) => (covered(ch) ? ch : /\p{Extended_Pictographic}/u.test(ch) ? '' : '?')).join('')).join('\n'),
          };
        }
      }
      const counts = new Map<FontKind, number>();
      for (const ch of chars) {
        if (isWinAnsiChar(ch)) continue;
        const kind = kindFor(ch, false);
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
      }
      const lead = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0];
      // Script-only fonts lack Latin letters and digits, so layout uses a broad font.
      if (lead === 'arabic' || lead === 'devanagari') return null;
      let kind: FontKind = lead;
      let best: Coverage | null = null;
      let bestMissing = Infinity;
      for (const candidate of new Set<FontKind>([lead, 'cjk', 'latin'])) {
        const coverage = await getCoverage(candidate);
        if (!coverage) continue;
        const missing = chars.filter((ch) => !coverage.has(ch)).length;
        if (missing < bestMissing) {
          best = coverage;
          bestMissing = missing;
          kind = candidate;
        }
        if (missing === 0) break;
      }
      if (!best) return null;
      const chosen = best;
      const bold = kind === 'latin' ? (await getCoverage('latinBold')) ?? chosen : chosen;
      const cache = new Map<string, number>();
      for (const font of new Set([chosen.font, bold.font])) {
        const measure = font.widthOfTextAtSize.bind(font);
        font.widthOfTextAtSize = (text: string, size: number) => {
          const key = (font === chosen.font ? 'r' : 'b') + text;
          let unit = cache.get(key);
          if (unit === undefined) {
            unit = measure(text, 1);
            cache.set(key, unit);
          }
          return unit * size;
        };
      }
      return {
        regular: chosen.font,
        bold: bold.font,
        clean: (text) => text.split(/\r\n?|\n/).map((line) => Array.from(normalizePdfText(line))
          .map((ch) => (chosen.has(ch) && bold.has(ch) ? ch : /\p{Extended_Pictographic}|[\u200C\u200D]/u.test(ch) ? '' : '?'))
          .join('')).join('\n'),
      };
    },

    async fontForAll(values) {
      const chars = Array.from(new Set(Array.from(values.join('').replace(/[\r\n\t]/g, ''))));
      if (chars.every(isWinAnsiChar)) return null;
      const lead = chars.find((ch) => CJK_RE.test(ch) || ARABIC_RE.test(ch) || DEVANAGARI_RE.test(ch));
      const order: FontKind[] = lead ? [kindFor(lead, false), 'cjk', 'latin'] : ['latin', 'cjk'];
      let best: Coverage | null = null;
      let bestMissing = Infinity;
      for (const kind of order) {
        const coverage = await getCoverage(kind);
        if (!coverage) continue;
        const missing = chars.filter((ch) => !coverage.has(ch)).length;
        if (missing < bestMissing) {
          best = coverage;
          bestMissing = missing;
        }
        if (missing === 0) break;
      }
      return best?.font ?? null;
    },
  };
}

/** Drop-in fonts for layout code: standard fonts for Latin text, embedded Unicode fonts otherwise. */
export async function embedLayoutFonts(pdf: PDFDocument, values: string[], regularFont: PDFFont, boldFont: PDFFont = regularFont): Promise<LayoutFonts> {
  const unicode = await createPdfTextWriter(pdf).layoutFonts(values);
  if (unicode) return unicode;
  return { regular: regularFont, bold: boldFont, clean: (text) => toWinAnsi(normalizePdfText(text)) };
}
