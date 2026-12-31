import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { PDFDocument, PDFFont } from 'pdf-lib';
import { ensureFontkitRuntime } from '@/lib/fontkit-runtime';
import { getGhostscriptCandidates } from '@/lib/ghostscript';
import type { OcrPageLayout } from '@/lib/pdf-ocr';

type ScriptKind = 'latin' | 'cjk' | 'arabic' | 'devanagari';

type FontkitGlyph = { id: number; codePoints: number[] };
type FontkitFont = {
  glyphsForString?: (text: string) => FontkitGlyph[];
  glyphForCodePoint?: (codePoint: number) => FontkitGlyph;
  layout?: (text: string) => { glyphs: FontkitGlyph[] };
};
type FontWithEmbedder = { embedder?: { font?: FontkitFont } };

const RTL_RE = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/** PDF viewers expect right-to-left text in visual order; digit runs stay left to right. */
function toVisualOrder(chars: string[]): string[] {
  if (!chars.some((c) => RTL_RE.test(c) && /\p{L}/u.test(c))) return chars;
  const out: string[] = [];
  let run: string[] = [];
  for (const c of [...chars].reverse()) {
    if (/[\p{Nd}A-Za-z]/u.test(c)) run.unshift(c);
    else {
      out.push(...run, c);
      run = [];
    }
  }
  return [...out, ...run];
}

/**
 * Maps each character to its own glyph with no shaping. Shaping reorders and
 * merges glyphs, which scrambles the text copied from the invisible layer.
 */
function disableShaping(font: PDFFont) {
  const fk = (font as unknown as FontWithEmbedder).embedder?.font;
  if (!fk?.glyphForCodePoint) return;
  const lookup = fk.glyphForCodePoint.bind(fk);
  fk.layout = (text: string) => ({
    glyphs: toVisualOrder(Array.from(text)).map((c) => lookup(c.codePointAt(0)!)),
  });
}

const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const DEVANAGARI_CHAR_RE = /[\u0900-\u097F\uA8E0-\uA8FF]/;
const CJK_CHAR_RE = /[\u3000-\u30FF\u31F0-\u31FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF]/;

function latinFontCandidates(): string[] {
  return [
    path.join(process.cwd(), 'public', 'pdfjs', 'standard_fonts', 'LiberationSans-Regular.ttf'),
    path.join(process.cwd(), '.next', 'standalone', 'public', 'pdfjs', 'standard_fonts', 'LiberationSans-Regular.ttf'),
    path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'standard_fonts', 'LiberationSans-Regular.ttf'),
  ];
}

function arabicFontCandidates(): string[] {
  return [
    process.env.OCR_ARABIC_FONT_PATH?.trim() || '',
    path.join(process.cwd(), 'public', 'fonts', 'ocr', 'NotoSansArabic-Regular.ttf'),
    path.join(process.cwd(), '.next', 'standalone', 'public', 'fonts', 'ocr', 'NotoSansArabic-Regular.ttf'),
    '/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf',
    '/usr/share/fonts/opentype/noto/NotoSansArabic-Regular.otf',
  ].filter(Boolean);
}

function devanagariFontCandidates(): string[] {
  return [
    process.env.OCR_DEVANAGARI_FONT_PATH?.trim() || '',
    path.join(process.cwd(), 'public', 'fonts', 'ocr', 'NotoSansDevanagari-Regular.ttf'),
    path.join(process.cwd(), '.next', 'standalone', 'public', 'fonts', 'ocr', 'NotoSansDevanagari-Regular.ttf'),
    '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf',
    '/usr/share/fonts/opentype/noto/NotoSansDevanagari-Regular.otf',
  ].filter(Boolean);
}

async function discoverGhostscriptDroidFallback(): Promise<string[]> {
  const discovered: string[] = [];
  for (const gsCmd of getGhostscriptCandidates()) {
    if (!path.isAbsolute(gsCmd)) continue;
    const candidate = path.resolve(path.dirname(gsCmd), '..', 'Resource', 'CIDFSubst', 'DroidSansFallback.ttf');
    discovered.push(candidate);
  }
  for (const root of ['/usr/share/ghostscript', '/usr/local/share/ghostscript']) {
    try {
      const entries = await readdir(root);
      for (const entry of entries.sort().reverse()) {
        discovered.push(path.join(root, entry, 'Resource', 'CIDFSubst', 'DroidSansFallback.ttf'));
      }
    } catch {
      // Directory not present on this platform.
    }
  }
  return discovered;
}

async function cjkFontCandidates(): Promise<string[]> {
  const gsFallbacks = await discoverGhostscriptDroidFallback();
  return [
    process.env.OCR_CJK_FONT_PATH?.trim() || '',
    path.join(process.cwd(), 'public', 'fonts', 'ocr', 'DroidSansFallback.ttf'),
    path.join(process.cwd(), '.next', 'standalone', 'public', 'fonts', 'ocr', 'DroidSansFallback.ttf'),
    ...gsFallbacks,
    '/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansJP-Regular.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansSC-Regular.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansKR-Regular.ttf',
  ].filter(Boolean);
}

async function loadFirstAvailableFont(candidates: string[]): Promise<Buffer | null> {
  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    try {
      return await readFile(candidate);
    } catch {
      // Try the next known location used by standalone and local builds.
    }
  }
  return null;
}

function classifyChar(ch: string): ScriptKind {
  if (ARABIC_CHAR_RE.test(ch)) return 'arabic';
  if (DEVANAGARI_CHAR_RE.test(ch)) return 'devanagari';
  if (CJK_CHAR_RE.test(ch)) return 'cjk';
  return 'latin';
}

function splitScriptRuns(text: string): Array<{ script: ScriptKind; text: string }> {
  const runs: Array<{ script: ScriptKind; text: string }> = [];
  for (const ch of text) {
    const script = classifyChar(ch);
    const prev = runs[runs.length - 1];
    if (prev && prev.script === script) {
      prev.text += ch;
    } else {
      runs.push({ script, text: ch });
    }
  }
  return runs;
}

function countMissingGlyphs(font: PDFFont, text: string): number {
  const customFont = (font as unknown as FontWithEmbedder).embedder?.font;
  if (customFont?.glyphsForString) {
    try {
      const glyphs = customFont.glyphsForString(text);
      return glyphs.filter((glyph: { id: number }) => glyph.id === 0).length;
    } catch {
      return text.length;
    }
  }
  try {
    font.widthOfTextAtSize(text, 10);
    return 0;
  } catch {
    return text.length;
  }
}

function stripUnencodableChars(font: PDFFont, text: string): string {
  if (countMissingGlyphs(font, text) === 0) return text;
  let kept = '';
  for (const ch of text) {
    if (countMissingGlyphs(font, ch) === 0) {
      kept += ch;
    }
  }
  return kept.trim();
}

function mapRotatedWordPlacement(
  crop: { x: number; y: number; width: number; height: number },
  rotationDeg: number,
  word: { left: number; top: number; width: number; height: number },
  imageWidth: number,
  imageHeight: number,
): { x: number; y: number; fontSize: number; textRotate: 0 | 90 | 180 | 270 } {
  const normalized = ((((Math.round(rotationDeg / 90) * 90) % 360) + 360) % 360) as 0 | 90 | 180 | 270;
  const imgW = Math.max(1, imageWidth);
  const imgH = Math.max(1, imageHeight);

  if (normalized === 90) {
    const scaleX = crop.height / imgW;
    const scaleY = crop.width / imgH;
    const u = word.left * scaleX;
    const v = (word.top + word.height) * scaleY;
    return {
      x: crop.x + v,
      y: crop.y + u,
      fontSize: Math.max(4, Math.min(72, word.height * scaleY * 0.9)),
      textRotate: 90,
    };
  }

  if (normalized === 180) {
    const scaleX = crop.width / imgW;
    const scaleY = crop.height / imgH;
    const u = word.left * scaleX;
    const v = (word.top + word.height) * scaleY;
    return {
      x: crop.x + crop.width - u,
      y: crop.y + v,
      fontSize: Math.max(4, Math.min(72, word.height * scaleY * 0.9)),
      textRotate: 180,
    };
  }

  if (normalized === 270) {
    const scaleX = crop.height / imgW;
    const scaleY = crop.width / imgH;
    const u = word.left * scaleX;
    const v = (word.top + word.height) * scaleY;
    return {
      x: crop.x + crop.width - v,
      y: crop.y + crop.height - u,
      fontSize: Math.max(4, Math.min(72, word.height * scaleY * 0.9)),
      textRotate: 270,
    };
  }

  const scaleX = crop.width / imgW;
  const scaleY = crop.height / imgH;
  const u = word.left * scaleX;
  const v = (word.top + word.height) * scaleY;
  return {
    x: crop.x + u,
    y: crop.y + crop.height - v,
    fontSize: Math.max(4, Math.min(72, word.height * scaleY * 0.9)),
    textRotate: 0,
  };
}

/**
 * Stamp an invisible OCR text layer onto the original scanned PDF so the
 * downloaded file looks the same but supports select, copy, and Ctrl+F
 * across Latin, Cyrillic, CJK, Arabic, Hindi, and rotated pages.
 */
export async function buildSearchablePdf(originalPdf: Buffer, pages: OcrPageLayout[]): Promise<Uint8Array> {
  ensureFontkitRuntime();
  const { PDFDocument, StandardFonts, degrees } = await import('pdf-lib');
  const pdf: PDFDocument = await PDFDocument.load(originalPdf, { ignoreEncryption: true, updateMetadata: false });

  let fontkitRegistered = false;
  const registerFontkitOnce = async () => {
    if (fontkitRegistered) return;
    fontkitRegistered = true;
    const fontkitModule = await import('@pdf-lib/fontkit');
    const fontkit = ('default' in fontkitModule ? fontkitModule.default : fontkitModule) as Parameters<typeof pdf.registerFontkit>[0];
    pdf.registerFontkit(fontkit);
  };

  const embeddedFonts = new Map<ScriptKind, PDFFont | null>();

  const getFontForScript = async (script: ScriptKind): Promise<PDFFont | null> => {
    if (embeddedFonts.has(script)) return embeddedFonts.get(script) ?? null;

    let bytes: Buffer | null = null;
    if (script === 'latin') {
      bytes = await loadFirstAvailableFont(latinFontCandidates());
    } else if (script === 'arabic') {
      bytes = await loadFirstAvailableFont(arabicFontCandidates());
    } else if (script === 'devanagari') {
      bytes = await loadFirstAvailableFont(devanagariFontCandidates());
    } else {
      bytes = await loadFirstAvailableFont(await cjkFontCandidates());
    }

    if (bytes) {
      try {
        await registerFontkitOnce();
        const embedded = await pdf.embedFont(bytes, { subset: true });
        disableShaping(embedded);
        embeddedFonts.set(script, embedded);
        return embedded;
      } catch {
        // Fall through to fallback font.
      }
    }

    if (script === 'latin') {
      const fallback = await pdf.embedFont(StandardFonts.Helvetica);
      embeddedFonts.set(script, fallback);
      return fallback;
    }

    embeddedFonts.set(script, null);
    return null;
  };

  const pickBestFont = async (text: string, preferred: ScriptKind): Promise<PDFFont | null> => {
    const order: ScriptKind[] =
      preferred === 'latin'
        ? ['latin', 'cjk']
        : preferred === 'cjk'
          ? ['cjk', 'latin']
          : [preferred, 'cjk', 'latin'];

    let bestFont: PDFFont | null = null;
    let bestMissing = Number.POSITIVE_INFINITY;

    for (const kind of order) {
      const font = await getFontForScript(kind);
      if (!font) continue;
      const missing = countMissingGlyphs(font, text);
      if (missing === 0) return font;
      if (missing < bestMissing) {
        bestMissing = missing;
        bestFont = font;
      }
    }
    return bestFont;
  };

  const pdfPages = pdf.getPages();
  for (const layout of pages) {
    const page = pdfPages[layout.pageNumber - 1];
    if (!page || layout.words.length === 0) continue;
    const crop = page.getCropBox();
    const rotation = page.getRotation().angle;

    for (const word of layout.words) {
      const cleaned = word.text.replace(/[\u0000-\u001f]/g, '').trim();
      if (!cleaned) continue;

      const placement = mapRotatedWordPlacement(
        crop,
        rotation,
        word,
        layout.imageWidth,
        layout.imageHeight,
      );

      const runs = splitScriptRuns(cleaned);
      // Fast path: single script or a single font covers the whole token cleanly.
      const wholePreferred = runs.find((r) => r.script !== 'latin')?.script ?? 'latin';
      const wholeFont = await pickBestFont(cleaned, wholePreferred);
      const drawSegments: Array<{ text: string; font: PDFFont }> = [];

      if (wholeFont && countMissingGlyphs(wholeFont, cleaned) === 0) {
        drawSegments.push({ text: cleaned, font: wholeFont });
      } else {
        for (const run of runs) {
          const runFont = await pickBestFont(run.text, run.script);
          if (!runFont) continue;
          const safeText = stripUnencodableChars(runFont, run.text);
          if (safeText) {
            drawSegments.push({ text: safeText, font: runFont });
          }
        }
      }

      if (drawSegments.length === 0) continue;

      const rad = (placement.textRotate * Math.PI) / 180;
      const dxUnit = Math.cos(rad);
      const dyUnit = Math.sin(rad);
      let cursorX = placement.x;
      let cursorY = placement.y;

      for (const segment of drawSegments) {
        try {
          page.drawText(segment.text, {
            x: cursorX,
            y: cursorY,
            size: placement.fontSize,
            font: segment.font,
            opacity: 0,
            ...(placement.textRotate ? { rotate: degrees(placement.textRotate) } : {}),
          });
          if (drawSegments.length > 1) {
            const advance = segment.font.widthOfTextAtSize(segment.text, placement.fontSize);
            cursorX += dxUnit * advance;
            cursorY += dyUnit * advance;
          }
        } catch {
          // Skip glyphs the embedded font cannot draw; the TXT export still has them.
        }
      }
    }
  }

  return pdf.save();
}
