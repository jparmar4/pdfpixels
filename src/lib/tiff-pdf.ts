import zlib from 'node:zlib';
import { PDFName, type PDFDocument, type PDFRef } from 'pdf-lib';

/**
 * Embeds TIFF pages into a PDF without decoding pixels. PDF shares TIFF's
 * CCITT, LZW, Flate and JPEG encodings, so this also works on servers whose
 * image library cannot read TIFF.
 */

export const MAX_TIFF_PAGES = 100;

export function isTiff(buf: Uint8Array): boolean {
  return buf.length > 8 && ((buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 42 && buf[3] === 0) ||
    (buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0 && buf[3] === 42));
}

type Tags = Map<number, number[]>;
export interface TiffPage { width: number; height: number; density: number; tags: Tags; little: boolean }

const TYPE_SIZE: Record<number, number> = { 1: 1, 3: 2, 4: 4, 5: 8, 7: 1 };

export function readTiffPages(buf: Buffer): TiffPage[] {
  if (!isTiff(buf)) throw new Error('Not a TIFF file');
  const little = buf[0] === 0x49;
  const u16 = (o: number) => (little ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
  const u32 = (o: number) => (little ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
  const pages: TiffPage[] = [];
  const seen = new Set<number>();
  let offset = u32(4);
  while (offset && offset + 2 <= buf.length && !seen.has(offset) && pages.length < MAX_TIFF_PAGES) {
    seen.add(offset);
    const count = u16(offset);
    if (offset + 2 + count * 12 > buf.length) break;
    const tags: Tags = new Map();
    for (let i = 0; i < count; i++) {
      const e = offset + 2 + i * 12;
      const type = u16(e + 2);
      const n = u32(e + 4);
      const size = TYPE_SIZE[type];
      if (!size || n > 1_000_000) continue;
      const at = n * size <= 4 ? e + 8 : u32(e + 8);
      if (at + n * size > buf.length) continue;
      const values: number[] = [];
      for (let k = 0; k < n; k++) {
        const p = at + k * size;
        values.push(size === 1 ? buf[p] : size === 2 ? u16(p) : size === 4 ? u32(p) : u32(p) / (u32(p + 4) || 1));
      }
      tags.set(u16(e), values);
    }
    const width = tags.get(256)?.[0] || 0;
    const height = tags.get(257)?.[0] || 0;
    const isThumbnail = ((tags.get(254)?.[0] || 0) & 1) === 1;
    if (width && height && !isThumbnail) {
      const res = tags.get(282)?.[0] || 0;
      pages.push({ width, height, density: tags.get(296)?.[0] === 3 ? res * 2.54 : res, tags, little });
    }
    const next = offset + 2 + count * 12;
    offset = next + 4 <= buf.length ? u32(next) : 0;
  }
  return pages;
}

export interface TiffStrip { ref: PDFRef; top: number; rows: number }

const REVERSED = Uint8Array.from({ length: 256 }, (_, b) => parseInt(b.toString(2).padStart(8, '0').split('').reverse().join(''), 2));

function unpackBits(src: Buffer, limit: number): Buffer {
  const out = Buffer.alloc(limit);
  let i = 0, o = 0;
  while (i < src.length && o < limit) {
    const n = src.readInt8(i++);
    if (n >= 0) { src.copy(out, o, i, i + n + 1); i += n + 1; o += n + 1; }
    else if (n !== -128) { out.fill(src[i++], o, Math.min(limit, o + 1 - n)); o += 1 - n; }
  }
  return out;
}

/** Returns one image XObject per strip, or null when the encoding is unsupported. */
export function embedTiffPage(doc: PDFDocument, buf: Buffer, page: TiffPage): TiffStrip[] | null {
  const { tags, width, height } = page;
  const one = (tag: number, fallback: number) => tags.get(tag)?.[0] ?? fallback;
  const bits = one(258, 1);
  const compression = one(259, 1);
  const photometric = one(262, 1);
  const samples = one(277, 1);
  const predictor = one(317, 1);
  const offsets = tags.get(273);
  const counts = tags.get(279);
  const rowsPerStrip = Math.min(height, one(278, height) || height);
  if (!offsets?.length || !counts || counts.length < offsets.length) return null;
  if (width * height > 100_000_000 || one(284, 1) !== 1 || predictor > 2) return null;

  const isFax = compression === 3 || compression === 4;
  const isJpeg = compression === 7;
  const gray = photometric <= 1 && samples === 1;
  const rgb = (photometric === 2 || (photometric === 6 && isJpeg)) && samples === 3 && bits === 8;
  const cmyk = photometric === 5 && samples === 4 && bits === 8 && !isJpeg;
  const palette = photometric === 3 && samples === 1 && bits === 8 && tags.get(320)?.length === 768;
  if (!(gray || rgb || cmyk || palette)) return null;
  if (gray && ![1, 4, 8].includes(bits)) return null;
  if (isFax && (!gray || bits !== 1)) return null;
  if (![1, 3, 4, 5, 7, 8, 32946, 32773].includes(compression)) return null;

  const ctx = doc.context;
  let colorSpace: unknown = rgb ? 'DeviceRGB' : cmyk ? 'DeviceCMYK' : 'DeviceGray';
  if (palette) {
    const map = tags.get(320)!;
    const table = Buffer.alloc(768);
    for (let i = 0; i < 256; i++) for (let c = 0; c < 3; c++) table[i * 3 + c] = map[c * 256 + i] >> 8;
    colorSpace = [PDFName.of('Indexed'), PDFName.of('DeviceRGB'), 255, ctx.register(ctx.flateStream(table))];
  }

  const rowBytes = Math.ceil((width * samples * bits) / 8);
  const strips: TiffStrip[] = [];
  for (let s = 0, top = 0; s < offsets.length && top < height; s++, top += rowsPerStrip) {
    const rows = Math.min(rowsPerStrip, height - top);
    if (offsets[s] >= buf.length) return null;
    let data: Buffer = buf.subarray(offsets[s], Math.min(buf.length, offsets[s] + counts[s]));
    if (one(266, 1) === 2) data = Buffer.from(data.map((b) => REVERSED[b]));
    const dict: Record<string, unknown> = {
      Type: 'XObject', Subtype: 'Image', Width: width, Height: rows, ColorSpace: colorSpace, BitsPerComponent: bits,
    };
    // CCITT in PDF already maps white to 1; other encodings need inverting.
    if (isFax ? photometric === 1 : photometric === 0) dict.Decode = [1, 0];
    const parms = predictor === 2 ? { Predictor: 2, Colors: samples, BitsPerComponent: bits, Columns: width } : undefined;
    if (isFax) {
      const t4 = one(292, 0);
      dict.Filter = 'CCITTFaxDecode';
      dict.DecodeParms = compression === 4
        ? { K: -1, Columns: width, Rows: rows }
        : { K: t4 & 1 ? 1 : 0, Columns: width, Rows: rows, EncodedByteAlign: Boolean(t4 & 4) };
    } else if (isJpeg) {
      const tables = tags.get(347);
      if (tables && tables.length > 4) data = Buffer.concat([Buffer.from(tables.slice(0, -2)), data.subarray(2)]);
      dict.Filter = 'DCTDecode';
      dict.BitsPerComponent = 8;
    } else if (compression === 5 || compression === 8 || compression === 32946) {
      dict.Filter = compression === 5 ? 'LZWDecode' : 'FlateDecode';
      if (parms) dict.DecodeParms = parms;
    } else {
      if (predictor === 2) return null;
      const raw = compression === 32773 ? unpackBits(data, rowBytes * rows) : data.subarray(0, rowBytes * rows);
      data = zlib.deflateSync(raw);
      dict.Filter = 'FlateDecode';
    }
    strips.push({ ref: ctx.register(ctx.stream(data, dict as Parameters<typeof ctx.stream>[1])), top, rows });
  }
  return strips;
}
