import type * as PdfLib from 'pdf-lib';
import type { PDFDocument, PDFFont, PDFName, PDFOperator, PDFPage, PDFPageDrawTextOptions } from 'pdf-lib';

/**
 * Shaped, bidirectional text for pdf-lib. pdf-lib drops the glyph offsets
 * that Devanagari and Arabic need and has no bidi handling, so this module
 * positions every glyph itself and mixes fonts within one line.
 */

type Lib = typeof PdfLib;
interface FkGlyph { id: number; advanceWidth: number; codePoints: number[] }
interface FkPos { xAdvance: number; xOffset: number; yOffset: number }
interface FkFont { unitsPerEm: number; layout: (text: string) => { glyphs: FkGlyph[]; positions: FkPos[]; direction: string } }
interface Embedder {
  font: FkFont;
  subset: { includeGlyph: (g: FkGlyph) => number };
  glyphs: FkGlyph[];
  glyphIdMap: Map<number, number>;
  glyphCache: { invalidate: () => void };
  embedUnicodeCmap: (ctx: PDFDocument['context']) => unknown;
}

export type ScriptFace = 'latin' | 'devanagari' | 'arabic' | 'cjk';
export interface ShapedFace { kind: ScriptFace; font: PDFFont; has: (ch: string) => boolean }

const DEVA = /[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF]/;
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const HEBREW = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
const CJK = /[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF]/;
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/;
const JOINER = /[\u200C\u200D]/;
const LETTER = /\p{L}/u;
const MARK = /\p{M}/u;

export const needsShaping = (text: string) => DEVA.test(text) || ARABIC.test(text) || HEBREW.test(text);
const isRtlChar = (ch: string) => (ARABIC.test(ch) || HEBREW.test(ch)) && !DIGIT.test(ch) && LETTER.test(ch);

/** True when the first strong character reads right to left. */
export function isRtlParagraph(text: string): boolean {
  for (const ch of text) {
    if (isRtlChar(ch)) return true;
    if (LETTER.test(ch)) return false;
  }
  return false;
}

const MIRROR: Record<string, string> = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«' };

type Cls = 'L' | 'R' | 'N' | 'O';
interface Seg { text: string; rtl: boolean }

function classify(ch: string, prev: Cls): Cls {
  if (DIGIT.test(ch)) return 'N';
  if (isRtlChar(ch)) return 'R';
  if (LETTER.test(ch)) return 'L';
  if (MARK.test(ch) || JOINER.test(ch)) return prev;
  return 'O';
}

/** Splits a line into directional segments in visual (left to right) order. */
export function bidiSegments(text: string, baseRtl: boolean): Seg[] {
  const chars = Array.from(text);
  const cls: Cls[] = [];
  chars.forEach((ch, i) => cls.push(classify(ch, cls[i - 1] ?? 'O')));
  if (!baseRtl && !cls.includes('R')) return [{ text, rtl: false }];

  // Keep separators inside numbers (1,250.50 12:30 10/12) and signs attached.
  for (let i = 1; i < chars.length - 1; i++) {
    if (cls[i] === 'O' && /[.,:/]/.test(chars[i]) && cls[i - 1] === 'N' && cls[i + 1] === 'N') cls[i] = 'N';
  }
  for (let i = 0; i < chars.length; i++) {
    if (cls[i] === 'O' && /[%$€£₹#]/.test(chars[i]) && (cls[i - 1] === 'N' || cls[i + 1] === 'N')) cls[i] = 'N';
  }

  const dir: ('L' | 'R')[] = new Array(chars.length);
  const base = baseRtl ? 'R' : 'L';
  let lastStrong: 'L' | 'R' = base;
  const strongBefore: ('L' | 'R')[] = cls.map((c) => {
    if (c === 'L' || c === 'R') lastStrong = c;
    return lastStrong;
  });
  cls.forEach((c, i) => {
    if (c === 'L' || c === 'R') dir[i] = c;
    else if (c === 'N') dir[i] = 'L';
  });
  for (let i = 0; i < chars.length; i++) {
    if (cls[i] !== 'O') continue;
    let j = i;
    while (j < chars.length && cls[j] === 'O') j++;
    const side = (k: number): 'L' | 'R' => {
      if (k < 0 || k >= chars.length) return base;
      if (cls[k] === 'N') return strongBefore[k];
      return cls[k] as 'L' | 'R';
    };
    const a = side(i - 1);
    const b = side(j);
    const resolved = a === b ? a : base;
    for (let k = i; k < j; k++) dir[k] = resolved;
    i = j - 1;
  }

  const segs: Array<Seg & { numeric: boolean }> = [];
  chars.forEach((ch, i) => {
    const rtl = dir[i] === 'R';
    const numeric = cls[i] === 'N' && (baseRtl || strongBefore[i] === 'R');
    const prev = segs[segs.length - 1];
    if (prev && prev.rtl === rtl && prev.numeric === numeric) prev.text += ch;
    else segs.push({ text: ch, rtl, numeric });
  });

  if (baseRtl) return segs.reverse();
  // In a left-to-right line, reverse each embedded right-to-left stretch.
  const out: Seg[] = [];
  for (let i = 0; i < segs.length; i++) {
    if (!segs[i].rtl) {
      out.push(segs[i]);
      continue;
    }
    let j = i;
    while (j + 1 < segs.length && (segs[j + 1].rtl || segs[j + 1].numeric)) j++;
    out.push(...segs.slice(i, j + 1).reverse());
    i = j;
  }
  return out;
}

interface PlacedGlyph { face: ShapedFace; glyph: FkGlyph; x: number; y: number }
interface ShapedLine { glyphs: PlacedGlyph[]; width: number }

const embedderOf = (font: PDFFont) => (font as unknown as { embedder: Embedder }).embedder;

function faceFor(ch: string, faces: ShapedFace[], prev?: ShapedFace): ShapedFace | undefined {
  if (prev && (MARK.test(ch) || JOINER.test(ch) || (ch === ' ' && prev.has(ch)))) return prev;
  const want: ScriptFace = DEVA.test(ch) ? 'devanagari' : ARABIC.test(ch) ? 'arabic' : CJK.test(ch) ? 'cjk' : 'latin';
  return faces.find((f) => f.kind === want && f.has(ch)) ?? faces.find((f) => f.has(ch));
}

function shapeLine(text: string, faces: ShapedFace[], baseRtl: boolean): ShapedLine {
  const glyphs: PlacedGlyph[] = [];
  let pen = 0;
  for (const seg of bidiSegments(text, baseRtl)) {
    const runs: Array<{ face: ShapedFace; text: string }> = [];
    for (const raw of seg.text) {
      const ch = seg.rtl ? MIRROR[raw] ?? raw : raw;
      const prev = runs[runs.length - 1];
      const face = faceFor(ch, faces, prev?.face) ?? faces.find((f) => f.has('?'));
      if (!face) continue;
      const out = face.has(ch) || JOINER.test(ch) ? ch : '?';
      if (prev && prev.face === face) prev.text += out;
      else runs.push({ face, text: out });
    }
    if (seg.rtl) runs.reverse();
    for (const run of runs) {
      const fk = embedderOf(run.face.font).font;
      const unit = 1 / fk.unitsPerEm;
      let shaped: Array<{ g: FkGlyph; p: FkPos }>;
      const layout = (s: string) => {
        const r = fk.layout(s);
        return { dir: r.direction, items: r.glyphs.map((g, i) => ({ g, p: r.positions[i] })) };
      };
      try {
        const r = layout(run.text);
        shaped = r.items;
        if ((r.dir === 'rtl') !== seg.rtl) shaped = shaped.reverse();
      } catch {
        shaped = Array.from(run.text).flatMap((c) => { try { return layout(c).items; } catch { return []; } });
        if (seg.rtl) shaped.reverse();
      }
      for (const { g, p } of shaped) {
        glyphs.push({ face: run.face, glyph: g, x: pen + p.xOffset * unit, y: p.yOffset * unit });
        pen += p.xAdvance * unit;
      }
    }
  }
  return { glyphs, width: pen };
}

const hex4 = (n: number) => n.toString(16).toUpperCase().padStart(4, '0');
const utf16hex = (s: string) => Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join('');

/**
 * fontkit's subsetter can emit odd glyph offsets, which the short `loca`
 * format truncates and which corrupts later glyphs. Pad each glyph to 4 bytes.
 */
export function padSubsetGlyphs(font: PDFFont) {
  const subset = embedderOf(font).subset as unknown as {
    _addGlyph?: (gid: number) => number; glyf: Uint8Array[]; offset: number; __padded?: boolean;
  } | undefined;
  if (!subset?._addGlyph || subset.__padded) return;
  subset.__padded = true;
  const add = subset._addGlyph.bind(subset);
  subset._addGlyph = (gid) => {
    const index = add(gid);
    const data = subset.glyf[index];
    const extra = (4 - (data.length % 4)) % 4;
    if (extra) {
      const Ctor = data.constructor as new (n: number) => Uint8Array;
      const padded = new Ctor(data.length + extra);
      padded.set(data);
      subset.glyf[index] = padded;
      subset.offset += extra;
    }
    return index;
  };
}

/** pdf-lib writes invalid empty entries for glyphs without code points. */
function fixCmap(font: PDFFont) {
  padSubsetGlyphs(font);
  const e = embedderOf(font);
  e.embedUnicodeCmap = (ctx) => {
    const entries: string[] = [];
    e.glyphs.forEach((g, i) => {
      if (g?.codePoints.length) entries.push(`<${hex4(i + 1)}> <${utf16hex(String.fromCodePoint(...g.codePoints))}>`);
    });
    let body = '';
    for (let i = 0; i < entries.length; i += 100) {
      const chunk = entries.slice(i, i + 100);
      body += `${chunk.length} beginbfchar\n${chunk.join('\n')}\nendbfchar\n`;
    }
    return ctx.register(ctx.flateStream(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${body}endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`));
  };
}

function encodeGlyph(face: ShapedFace, g: FkGlyph): string {
  const e = embedderOf(face.font);
  let id = e.glyphIdMap.get(g.id);
  if (id === undefined) {
    id = e.subset.includeGlyph(g);
    e.glyphs[id - 1] = g;
    e.glyphIdMap.set(g.id, id);
    e.glyphCache.invalidate();
  }
  return hex4(id);
}

const pageKeys = new WeakMap<PDFPage, Map<PDFFont, PDFName>>();

export interface Shaper {
  width: (text: string, size: number) => number;
  draw: (page: PDFPage, text: string, options: Omit<PDFPageDrawTextOptions, 'font'>) => void;
}

// Wrapped right-to-left lines carry their box width so they can be right-aligned.
const ALIGN_OPEN = '\uE000';
const ALIGN_RE = /\uE000([\uE010-\uE019]+)\uE001$/;
export const tagRtlLine = (line: string, boxWidth: number) =>
  line + ALIGN_OPEN + String(Math.round(boxWidth * 10)).replace(/\d/g, (d) => String.fromCharCode(0xe010 + Number(d))) + '\uE001';
function untag(line: string): { text: string; box?: number } {
  const m = ALIGN_RE.exec(line);
  if (!m) return { text: line };
  return { text: line.slice(0, m.index), box: Number(Array.from(m[1], (c) => c.charCodeAt(0) - 0xe010).join('')) / 10 };
}

export function createShaper(lib: Lib, pdf: PDFDocument, faces: ShapedFace[], fauxBold = false): Shaper {
  faces.forEach((f) => fixCmap(f.font));
  const cache = new Map<string, ShapedLine>();
  const shape = (text: string, rtl: boolean) => {
    const key = (rtl ? 'r' : 'l') + text;
    let line = cache.get(key);
    if (!line) {
      line = shapeLine(text, faces, rtl);
      if (cache.size > 20000) cache.clear();
      cache.set(key, line);
    }
    return line;
  };

  return {
    width: (raw, size) => {
      const { text, box } = untag(raw);
      return shape(text, box !== undefined || isRtlParagraph(text)).width * size;
    },
    draw: (page, raw, options) => {
      const { text, box } = untag(raw);
      if (!text) return;
      const size = options.size ?? 12;
      const line = shape(text, box !== undefined || isRtlParagraph(text));
      const shift = box !== undefined ? Math.max(0, box - line.width * size) : 0;
      const rad = options.rotate ? lib.toRadians(options.rotate) : 0;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const ox = options.x ?? 0;
      const oy = options.y ?? 0;
      const color = options.color ?? lib.rgb(0, 0, 0);

      let keys = pageKeys.get(page);
      if (!keys) pageKeys.set(page, (keys = new Map()));
      const ops: PDFOperator[] = [lib.pushGraphicsState()];
      if (options.opacity !== undefined) {
        ops.push(lib.setGraphicsState(page.node.newExtGState('GS', pdf.context.obj({ Type: 'ExtGState', ca: options.opacity, CA: options.opacity }))));
      }
      ops.push(lib.beginText(), lib.setFillingColor(color));
      // A stroked outline shows through translucent fills.
      const embolden = fauxBold && (options.opacity ?? 1) >= 1;
      if (embolden) ops.push(lib.setStrokingColor(color), lib.setLineWidth(size * 0.035));

      let current: ShapedFace | undefined;
      // Batch glyphs that follow each other naturally into one show operator.
      let batch = '';
      let bx = 0;
      let by = 0;
      let next = 0;
      const flush = () => {
        if (!batch) return;
        const dx = shift + bx * size;
        const dy = by * size;
        ops.push(lib.setTextMatrix(cos, sin, -sin, cos, ox + dx * cos - dy * sin, oy + dx * sin + dy * cos), lib.showText(lib.PDFHexString.of(batch)));
        batch = '';
      };
      for (const { face, glyph, x, y } of line.glyphs) {
        if (face !== current) {
          flush();
          current = face;
          let key = keys.get(face.font);
          if (!key) keys.set(face.font, (key = page.node.newFontDictionary(face.font.name, face.font.ref)));
          ops.push(lib.setFontAndSize(key, size));
          if (embolden) ops.push(lib.setTextRenderingMode(face.kind === 'latin' ? lib.TextRenderingMode.Fill : lib.TextRenderingMode.FillAndOutline));
        }
        if (batch && (Math.abs(x - next) > 0.002 || Math.abs(y - by) > 0.002)) flush();
        if (!batch) {
          bx = x;
          by = y;
          next = x;
        }
        batch += encodeGlyph(face, glyph);
        next += glyph.advanceWidth / embedderOf(face.font).font.unitsPerEm;
      }
      flush();
      ops.push(lib.endText(), lib.popGraphicsState());
      page.pushOperators(...ops);
    },
  };
}

const shapers = new WeakMap<object, Shaper>();
export const isShapedFont = (font: object) => shapers.has(font);
const hooked = new WeakSet<PDFDocument>();

/** A PDFFont stand-in that routes measuring and drawing through the shaper. */
export function createShapedFont(pdf: PDFDocument, base: PDFFont, shaper: Shaper): PDFFont {
  const facade = Object.create(base) as PDFFont;
  facade.widthOfTextAtSize = (text, size) => shaper.width(text, size);
  facade.heightAtSize = (size) => size;
  shapers.set(facade, shaper);

  if (!hooked.has(pdf)) {
    hooked.add(pdf);
    const hook = (page: PDFPage) => {
      const original = page.drawText.bind(page);
      page.drawText = (text, options = {}) => {
        const s = options.font && shapers.get(options.font);
        if (s) s.draw(page, text, options);
        else original(text, options);
      };
      return page;
    };
    pdf.getPages().forEach(hook);
    const insert = pdf.insertPage.bind(pdf);
    pdf.insertPage = (index, page) => hook(insert(index, page));
  }
  return facade;
}
