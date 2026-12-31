/**
 * Page analysis and PDF rewriting for the Upscale PDF tool.
 * Pages are edited in place so text layers, links, bookmarks, and untouched pages survive.
 */
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  PDFStream,
  decodePDFRawStream,
  type PDFObject,
  type PDFPage,
} from 'pdf-lib';

import type { PageAnalysis } from './pdf-enhance-limits';

export * from './pdf-enhance-limits';

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function multiply(m: ArrayLike<number>, n: ArrayLike<number>): Matrix {
  return [
    m[0] * n[0] + m[1] * n[2],
    m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2],
    m[2] * n[1] + m[3] * n[3],
    m[4] * n[0] + m[5] * n[2] + n[4],
    m[4] * n[1] + m[5] * n[3] + n[5],
  ];
}

/** A few visible characters on a full-page scan are usually a scanner watermark or page stamp. */
const MAX_STAMP_GLYPHS = 40;

/** Classifies a page from a pdf.js operator list (annotations excluded). */
export function analyzePageOps(
  ops: { fnArray: ArrayLike<number>; argsArray: ArrayLike<any> },
  OPS: Record<string, number>,
  view: ArrayLike<number>,
  isGlyphlessFont?: (fontId: string) => boolean,
): PageAnalysis {
  const [vx0, vy0, vx1, vy1] = [view[0], view[1], view[2], view[3]];
  const pageArea = Math.max(1, (vx1 - vx0) * (vy1 - vy0));
  const pageLong = Math.max(vx1 - vx0, vy1 - vy0);

  type State = { ctm: Matrix; mode: number; alpha: number; strokeAlpha: number; glyphless: boolean };
  let st: State = { ctm: IDENTITY, mode: 0, alpha: 1, strokeAlpha: 1, glyphless: false };
  const stack: State[] = [];
  let coverage = 0;
  let density = 0; // source pixels per PDF unit for the largest image
  let largest = 0;
  let visible = 0;
  let total = 0;

  const area = (m: Matrix) => {
    const xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]];
    const ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
    const w = Math.min(vx1, Math.max(...xs)) - Math.max(vx0, Math.min(...xs));
    const h = Math.min(vy1, Math.max(...ys)) - Math.max(vy0, Math.min(...ys));
    return w > 0 && h > 0 ? (w * h) / pageArea : 0;
  };
  const image = (m: Matrix, pw?: number, ph?: number) => {
    const a = area(m);
    coverage += a;
    const len = Math.hypot(m[0], m[1]);
    const len2 = Math.hypot(m[2], m[3]);
    if (pw && ph && len > 0 && len2 > 0) {
      const d = Math.max(pw / len, ph / len2);
      // Layered scans pair a coarse background with a fine text mask: prefer the finer layer.
      if (a > largest * 1.5 || (a >= largest / 1.5 && d > density)) {
        density = d;
        largest = Math.max(largest, a);
      }
    }
    if (a >= 0.6) visible = 0; // text painted before a full-page image is hidden beneath it
  };

  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    switch (fn) {
      case OPS.save:
        stack.push({ ...st });
        break;
      case OPS.restore:
      case OPS.paintFormXObjectEnd:
        st = stack.pop() ?? st;
        break;
      case OPS.transform:
        st.ctm = multiply(args, st.ctm);
        break;
      case OPS.paintFormXObjectBegin:
        stack.push({ ...st });
        if (args?.[0]) st.ctm = multiply(args[0], st.ctm);
        break;
      case OPS.setTextRenderingMode:
        st.mode = args[0];
        break;
      case OPS.setFont:
        st.glyphless = isGlyphlessFont ? isGlyphlessFont(args[0]) : false;
        break;
      case OPS.setGState:
        for (const [key, value] of args[0] as [string, any][]) {
          if (key === 'ca') st.alpha = value;
          else if (key === 'CA') st.strokeAlpha = value;
        }
        break;
      case OPS.showText:
      case OPS.showSpacedText: {
        let count = 0;
        for (const g of args[0] ?? []) if (g && typeof g === 'object' && !g.isSpace) count++;
        total += count;
        const mode = st.mode & 3;
        const fills = mode === 0 || mode === 2;
        const strokes = mode === 1 || mode === 2;
        const shown = (fills && st.alpha > 0.05) || (strokes && st.strokeAlpha > 0.05);
        if (shown && !st.glyphless) visible += count;
        break;
      }
      case OPS.paintImageXObject:
        image(st.ctm, args[1], args[2]);
        break;
      case OPS.paintInlineImageXObject:
      case OPS.paintImageMaskXObject:
        image(st.ctm, args[0]?.width, args[0]?.height);
        break;
      case OPS.paintImageMaskXObjectGroup:
        for (const img of args[0] ?? []) if (img?.transform) image(multiply(img.transform, st.ctm), img.width, img.height);
        break;
      case OPS.paintInlineImageXObjectGroup:
        for (const entry of args[1] ?? []) if (entry?.transform) image(multiply(entry.transform, st.ctm), entry.w, entry.h);
        break;
      case OPS.paintImageXObjectRepeat:
        for (let k = 0; k + 1 < (args[3]?.length ?? 0); k += 2) image(multiply([args[1], 0, 0, args[2], args[3][k], args[3][k + 1]], st.ctm));
        break;
      case OPS.paintImageMaskXObjectRepeat:
        for (let k = 0; k + 1 < (args[5]?.length ?? 0); k += 2) {
          image(multiply([args[1], args[2], args[3], args[4], args[5][k], args[5][k + 1]], st.ctm), args[0]?.width, args[0]?.height);
        }
        break;
    }
  }

  coverage = Math.min(1, coverage);
  const isScan =
    (coverage >= 0.5 && visible <= MAX_STAMP_GLYPHS) ||
    (coverage >= 0.3 && visible === 0) ||
    (coverage >= 0.08 && total === 0);
  return {
    kind: isScan ? (total > 0 ? 'searchable-scan' : 'scan') : 'digital',
    coverage,
    nativeLongEdge: density ? Math.round(density * pageLong) : 0,
    hasText: total > 0,
  };
}

/** True when every sampled pixel is the same color, as when an image failed to decode. */
export function isBlankBitmap(d: Uint8ClampedArray) {
  const n = d.length >> 2;
  const step = Math.max(1, Math.floor(n / 200000));
  for (let i = 0; i < n; i += step) {
    const o = i * 4;
    if (Math.abs(d[o] - d[0]) > 2 || Math.abs(d[o + 1] - d[1]) > 2 || Math.abs(d[o + 2] - d[2]) > 2) return false;
  }
  return true;
}

// ---------- Content stream rewriting ----------

const isWhite = (c: number) => c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32;
const isDelim = (c: number) => c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37;

function latin1(bytes: Uint8Array, start: number, end: number) {
  let s = '';
  for (let i = start; i < end; i++) s += String.fromCharCode(bytes[i]);
  return s;
}

function ascii(s: string) {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

interface ScanResult {
  /** Byte ranges of `/Name Do` calls. */
  calls: { name: string; start: number; end: number }[];
  /** Byte ranges of unmatched `Q` operators. */
  strayRestores: [number, number][];
  openSaves: number;
}

/** Tokenizes a content stream. Returns null for inline images or malformed input. */
export function scanContentStream(b: Uint8Array): ScanResult | null {
  const calls: ScanResult['calls'] = [];
  const strayRestores: [number, number][] = [];
  let depth = 0;
  let nest = 0;
  let lastName: { name: string; start: number } | null = null;
  let i = 0;
  const n = b.length;
  while (i < n) {
    const c = b[i];
    if (isWhite(c)) {
      i++;
      continue;
    }
    if (c === 37) {
      while (i < n && b[i] !== 10 && b[i] !== 13) i++;
      continue;
    }
    const prevName = lastName;
    lastName = null;
    if (c === 40) {
      let level = 1;
      i++;
      while (i < n && level > 0) {
        if (b[i] === 92) i++;
        else if (b[i] === 40) level++;
        else if (b[i] === 41) level--;
        i++;
      }
      if (level > 0) return null;
    } else if (c === 60) {
      if (b[i + 1] === 60) {
        nest++;
        i += 2;
      } else {
        while (i < n && b[i] !== 62) i++;
        if (i >= n) return null;
        i++;
      }
    } else if (c === 62) {
      if (b[i + 1] !== 62) return null;
      nest--;
      i += 2;
    } else if (c === 91) {
      nest++;
      i++;
    } else if (c === 93) {
      nest--;
      i++;
    } else if (c === 47) {
      const start = i++;
      while (i < n && !isWhite(b[i]) && !isDelim(b[i])) i++;
      lastName = { name: latin1(b, start + 1, i), start };
    } else if (c === 41 || c === 123 || c === 125) {
      return null;
    } else {
      const start = i;
      while (i < n && !isWhite(b[i]) && !isDelim(b[i])) i++;
      if (nest > 0 || i - start > 2) continue;
      const op = latin1(b, start, i);
      if (op === 'BI') return null;
      if (op === 'q') depth++;
      else if (op === 'Q') {
        if (depth > 0) depth--;
        else strayRestores.push([start, i]);
      } else if (op === 'Do' && prevName) calls.push({ ...prevName, end: i });
    }
  }
  return { calls, strayRestores, openSaves: depth };
}

function cut(b: Uint8Array, ranges: [number, number][]) {
  if (!ranges.length) return b;
  ranges.sort((x, y) => x[0] - y[0]);
  const parts: Uint8Array[] = [];
  let pos = 0;
  for (const [s, e] of ranges) {
    parts.push(b.subarray(pos, s), ascii(' '));
    pos = e;
  }
  parts.push(b.subarray(pos));
  return concat(parts);
}

const N = (s: string) => PDFName.of(s);

function decodeStream(stream: PDFObject | undefined): Uint8Array | null {
  if (!(stream instanceof PDFRawStream)) return null;
  try {
    return decodePDFRawStream(stream).decode();
  } catch {
    return null;
  }
}

export type EncodedPage =
  | { format: 'jpeg'; bytes: Uint8Array; width: number; height: number }
  | { format: 'flate'; bytes: Uint8Array; width: number; height: number; channels: 1 | 3; bits: 4 | 8 };

/** Packs RGBA pixels for lossless Flate embedding. */
export function packPixels(d: Uint8ClampedArray, w: number, h: number, mode: 'rgb' | 'gray' | 'gray4'): Uint8Array {
  if (mode === 'rgb') {
    const out = new Uint8Array(w * h * 3);
    for (let i = 0, o = 0; i < w * h * 4; i += 4) {
      out[o++] = d[i];
      out[o++] = d[i + 1];
      out[o++] = d[i + 2];
    }
    return out;
  }
  if (mode === 'gray') {
    const out = new Uint8Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
    return out;
  }
  const stride = (w + 1) >> 1;
  const out = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = (d[(y * w + x) * 4] + 8) / 17 | 0;
      out[y * stride + (x >> 1)] |= x & 1 ? v : v << 4;
    }
  }
  return out;
}

export async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export class PdfEnhanceWriter {
  private orphans = new Set<PDFRef>();

  private constructor(readonly doc: PDFDocument) {}

  static async load(bytes: ArrayBuffer | Uint8Array) {
    return new PdfEnhanceWriter(await PDFDocument.load(bytes, { updateMetadata: false }));
  }

  private orphan(obj: PDFObject | undefined) {
    if (obj instanceof PDFRef) this.orphans.add(obj);
  }

  private embed(img: EncodedPage): PDFRef {
    const ctx = this.doc.context;
    const gray = img.format === 'flate' ? img.channels === 1 : jpegIsGray(img.bytes);
    const dict = ctx.obj({
      Type: 'XObject',
      Subtype: 'Image',
      Width: img.width,
      Height: img.height,
      BitsPerComponent: img.format === 'flate' ? img.bits : 8,
      ColorSpace: gray ? 'DeviceGray' : 'DeviceRGB',
      Filter: img.format === 'flate' ? 'FlateDecode' : 'DCTDecode',
    });
    return ctx.register(PDFRawStream.of(dict, img.bytes));
  }

  /** Removes image draws from a stream, copying any forms that contain images. */
  private strip(content: Uint8Array, resources: PDFDict, depth: number) {
    const scan = scanContentStream(content);
    if (!scan || depth > 8) return null;
    const ctx = this.doc.context;
    const xobjects = resources.lookupMaybe(N('XObject'), PDFDict);
    const nextX = ctx.obj({});
    const ranges: [number, number][] = [...scan.strayRestores];
    const verdict = new Map<string, 'drop' | 'keep'>();
    let changed = false;

    if (xobjects) {
      for (const [key, ref] of xobjects.entries()) {
        const name = key.decodeText();
        const obj = ctx.lookup(ref);
        const subtype = obj instanceof PDFStream ? obj.dict.get(N('Subtype')) : undefined;
        if (subtype === N('Image')) {
          verdict.set(name, 'drop');
          this.orphan(ref);
          changed = true;
        } else if (subtype === N('Form') && obj instanceof PDFStream) {
          const inner = decodeStream(obj);
          const innerRes = obj.dict.lookupMaybe(N('Resources'), PDFDict) ?? resources;
          const res = inner ? this.strip(inner, innerRes, depth + 1) : null;
          if (!res) return null;
          if (res.changed) {
            const dict = obj.dict.clone(ctx);
            dict.delete(N('DecodeParms'));
            dict.delete(N('Length'));
            dict.set(N('Filter'), N('FlateDecode'));
            dict.set(N('Resources'), res.resources);
            const stream = ctx.flateStream(res.content);
            for (const [k, v] of dict.entries()) stream.dict.set(k, v);
            nextX.set(key, ctx.register(stream));
            this.orphan(ref);
            changed = true;
          } else nextX.set(key, ref);
        } else nextX.set(key, ref);
      }
    }
    for (const call of scan.calls) {
      if (verdict.get(N(call.name).decodeText()) === 'drop') ranges.push([call.start, call.end]);
    }
    const nextRes = resources.clone(ctx);
    nextRes.set(N('XObject'), nextX);
    return { content: cut(content, ranges), resources: nextRes, xobjects: nextX, openSaves: scan.openSaves, changed };
  }

  /**
   * Replaces the visible content of a page with `img`, stretched over `view`
   * (unrotated PDF user space). With `keepText`, the original text operators stay underneath.
   */
  replacePageImage(index: number, img: EncodedPage, view: ArrayLike<number>, keepText: boolean) {
    const ctx = this.doc.context;
    const page: PDFPage = this.doc.getPage(index);
    const node = page.node;
    const rawContents = node.get(N('Contents'));
    const contents = ctx.lookup(rawContents);
    const refs: PDFObject[] = contents instanceof PDFArray ? contents.asArray() : rawContents ? [rawContents] : [];
    const resources = node.Resources() ?? ctx.obj({});

    let kept: Uint8Array[] = [];
    let keptRefs: PDFObject[] = [];
    let nextRes: PDFDict = ctx.obj({});
    let nextX: PDFDict = ctx.obj({});
    nextRes.set(N('XObject'), nextX);

    if (keepText) {
      const decoded = refs.map((r) => decodeStream(ctx.lookup(r)));
      let stripped: ReturnType<PdfEnhanceWriter['strip']> = null;
      try {
        if (decoded.every(Boolean)) stripped = this.strip(concat(decoded.flatMap((d) => [d as Uint8Array, ascii('\n')])), resources, 0);
      } catch {
        stripped = null;
      }
      if (stripped) {
        kept = [ascii('q\n'), stripped.content, ascii('\n' + 'Q\n'.repeat(stripped.openSaves + 1))];
        nextRes = stripped.resources;
        nextX = stripped.xobjects;
      } else {
        // Unusual encoding: keep the original stream as is and paint over it.
        keptRefs = [ctx.register(ctx.stream('q\n')), ...refs, ctx.register(ctx.stream('\nQ\n'))];
        nextRes = resources.clone(ctx);
        const old = resources.lookup(N('XObject'));
        nextX = old instanceof PDFDict ? old.clone(ctx) : ctx.obj({});
        nextRes.set(N('XObject'), nextX);
      }
    } else {
      const old = resources.lookup(N('XObject'));
      if (old instanceof PDFDict) for (const [, ref] of old.entries()) this.orphan(ref);
    }
    if (!keptRefs.length) for (const r of refs) this.orphan(r);
    this.orphan(node.getInheritableAttribute(N('Resources')));

    let name = 'PPEnh';
    while (nextX.has(N(name))) name += '_';
    nextX.set(N(name), this.embed(img));

    const f = (v: number) => String(Math.round(v * 1000) / 1000);
    const draw = ascii(`q ${f(view[2] - view[0])} 0 0 ${f(view[3] - view[1])} ${f(view[0])} ${f(view[1])} cm /${name} Do Q\n`);
    const streamRef = ctx.register(ctx.flateStream(concat([...kept, draw])));
    node.set(N('Contents'), keptRefs.length ? ctx.obj([...keptRefs, streamRef]) : streamRef);
    node.set(N('Resources'), nextRes);
    this.orphan(node.get(N('Thumb')));
    node.delete(N('Thumb'));
  }

  /** Drops replaced images and streams that nothing else in the file uses. */
  private collectGarbage() {
    if (!this.orphans.size) return;
    const ctx = this.doc.context;
    const live = new Set<PDFRef>();
    const stack: (PDFObject | undefined)[] = [ctx.trailerInfo.Root, ctx.trailerInfo.Info];
    const walk = (seen: Set<PDFRef>, visit?: (r: PDFRef) => void) => {
      while (stack.length) {
        const o = stack.pop();
        if (o instanceof PDFRef) {
          if (seen.has(o)) continue;
          seen.add(o);
          visit?.(o);
          stack.push(ctx.lookup(o));
        } else if (o instanceof PDFDict) for (const [, v] of o.entries()) stack.push(v);
        else if (o instanceof PDFStream) stack.push(o.dict);
        else if (o instanceof PDFArray) for (const v of o.asArray()) stack.push(v);
      }
    };
    walk(live);
    stack.push(...this.orphans);
    walk(live, (r) => ctx.delete(r));
    this.orphans.clear();
  }

  async save() {
    this.collectGarbage();
    return this.doc.save({ useObjectStreams: true });
  }
}

function jpegIsGray(b: Uint8Array) {
  let i = 2;
  while (i + 9 < b.length && b[i] === 0xff) {
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return b[i + 9] === 1;
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  return false;
}
