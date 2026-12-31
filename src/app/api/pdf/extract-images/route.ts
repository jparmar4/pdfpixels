import { apiError, apiInternalError } from '@/lib/api-response';
import { openEditablePdf, sanitizeDownloadFileName } from '@/lib/pdf-api';
import { NextRequest, NextResponse } from 'next/server';
import { PDFName, PDFRawStream, PDFDict, PDFNumber, PDFArray, PDFRef, PDFString, PDFHexString, PDFContext, PDFObject, decodePDFRawStream } from 'pdf-lib';

export const maxDuration = 60;
export const runtime = 'nodejs';

const MAX_IMAGES = 200;
const MAX_ZIP_BYTES = 80 * 1024 * 1024;
const MAX_SAMPLES = 100_000_000;

type Extracted = { name: string; data: Buffer };
type Space = { channels: 1 | 3 | 4; palette?: Buffer };
type Bitmap = { data: Buffer; width: number; height: number; channels: 1 | 3 };

const N = (s: string) => PDFName.of(s);
const num = (o: unknown, fallback = 0) => (o instanceof PDFNumber ? o.asNumber() : fallback);
const nameOf = (o: unknown) => (o instanceof PDFName ? o.decodeText() : '');

function filtersOf(dict: PDFDict): string[] {
  const f = dict.lookup(N('Filter'));
  if (f instanceof PDFName) return [f.decodeText()];
  if (f instanceof PDFArray) return f.asArray().map((_, i) => nameOf(f.lookup(i)));
  return [];
}

function bytesOf(o: PDFObject | undefined): Buffer | null {
  if (o instanceof PDFRawStream) return Buffer.from(decodePDFRawStream(o).decode());
  if (o instanceof PDFHexString || o instanceof PDFString) return Buffer.from(o.asBytes());
  return null;
}

function readSpace(ctx: PDFContext, cs: PDFObject | undefined, depth = 0): Space | null {
  const name = nameOf(cs);
  if (name === 'DeviceRGB' || name === 'RGB' || name === 'CalRGB') return { channels: 3 };
  if (name === 'DeviceGray' || name === 'G' || name === 'CalGray') return { channels: 1 };
  if (name === 'DeviceCMYK' || name === 'CMYK') return { channels: 4 };
  if (!(cs instanceof PDFArray) || depth > 2) return null;
  const family = nameOf(cs.lookup(0));
  if (family === 'ICCBased') {
    const stream = cs.lookup(1);
    const n = stream instanceof PDFRawStream ? num(stream.dict.lookup(N('N'))) : 0;
    return n === 1 || n === 3 || n === 4 ? { channels: n } : null;
  }
  if (family === 'CalRGB') return { channels: 3 };
  if (family === 'CalGray') return { channels: 1 };
  if (family === 'Indexed' || family === 'I') {
    const base = readSpace(ctx, ctx.lookup(cs.get(1)), depth + 1);
    const table = bytesOf(cs.lookup(3));
    if (!base || base.palette || !table) return null;
    return { channels: 3, palette: base.channels === 3 ? table : toRgb(table, base.channels) };
  }
  return null;
}

function toRgb(data: Buffer, channels: number): Buffer {
  const count = Math.floor(data.length / channels);
  const out = Buffer.alloc(count * 3);
  for (let i = 0; i < count; i++) {
    if (channels === 1) out.fill(data[i], i * 3, i * 3 + 3);
    else {
      const k = 255 - data[i * 4 + 3];
      for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(((255 - data[i * 4 + c]) * k) / 255);
    }
  }
  return out;
}

function undoPredictor(data: Buffer, parms: PDFObject | undefined): Buffer | null {
  const dict = parms instanceof PDFArray ? parms.lookup(parms.size() - 1) : parms;
  if (!(dict instanceof PDFDict)) return data;
  const predictor = num(dict.lookup(N('Predictor')), 1);
  if (predictor === 1) return data;
  const colors = num(dict.lookup(N('Colors')), 1);
  const bpc = num(dict.lookup(N('BitsPerComponent')), 8);
  const columns = num(dict.lookup(N('Columns')), 1);
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8));
  const rowLen = Math.ceil((colors * bpc * columns) / 8);
  if (rowLen <= 0) return null;
  if (predictor === 2) {
    if (bpc !== 8) return null;
    const out = Buffer.from(data);
    for (let r = 0; r + rowLen <= out.length; r += rowLen) for (let i = bpp; i < rowLen; i++) out[r + i] = (out[r + i] + out[r + i - bpp]) & 255;
    return out;
  }
  if (predictor < 10) return null;
  const rows = Math.floor(data.length / (rowLen + 1));
  const out = Buffer.alloc(rows * rowLen);
  for (let r = 0; r < rows; r++) {
    const type = data[r * (rowLen + 1)];
    const src = r * (rowLen + 1) + 1;
    const dst = r * rowLen;
    for (let i = 0; i < rowLen; i++) {
      const a = i >= bpp ? out[dst + i - bpp] : 0;
      const b = r > 0 ? out[dst + i - rowLen] : 0;
      const c = r > 0 && i >= bpp ? out[dst + i - rowLen - bpp] : 0;
      let v = data[src + i];
      if (type === 1) v += a;
      else if (type === 2) v += b;
      else if (type === 3) v += (a + b) >> 1;
      else if (type === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[dst + i] = v & 255;
    }
  }
  return out;
}

function decodeBitmap(ctx: PDFContext, obj: PDFRawStream, isMask = false): Bitmap | null {
  const { dict } = obj;
  if (filtersOf(dict).some((f) => !['FlateDecode', 'LZWDecode', 'ASCII85Decode', 'ASCIIHexDecode', 'RunLengthDecode'].includes(f))) return null;
  const width = num(dict.lookup(N('Width')));
  const height = num(dict.lookup(N('Height')));
  const bpc = num(dict.lookup(N('BitsPerComponent')), 8);
  const space: Space | null = isMask ? { channels: 1 } : readSpace(ctx, dict.lookup(N('ColorSpace')));
  if (!space || width <= 0 || height <= 0 || ![1, 2, 4, 8, 16].includes(bpc)) return null;
  const comps = space.palette ? 1 : space.channels;
  if (width * height * Math.max(comps, space.channels) > MAX_SAMPLES) return null;
  const raw = undoPredictor(Buffer.from(decodePDFRawStream(obj).decode()), dict.lookup(N('DecodeParms')));
  const rowLen = Math.ceil((width * comps * bpc) / 8);
  if (!raw || raw.length < rowLen * height) return null;

  let samples: Buffer;
  if (bpc === 8) samples = raw.subarray(0, rowLen * height);
  else {
    samples = Buffer.alloc(width * height * comps);
    const max = (1 << bpc) - 1;
    for (let y = 0; y < height; y++) {
      for (let i = 0; i < width * comps; i++) {
        let v: number;
        if (bpc === 16) v = raw[y * rowLen + i * 2];
        else {
          const bit = i * bpc;
          v = (raw[y * rowLen + (bit >> 3)] >> (8 - bpc - (bit & 7))) & max;
          if (!space.palette) v = Math.round((v * 255) / max);
        }
        samples[(y * width * comps) + i] = v;
      }
    }
  }
  if (space.palette) {
    const out = Buffer.alloc(width * height * 3);
    for (let i = 0; i < width * height; i++) space.palette.copy(out, i * 3, samples[i] * 3, samples[i] * 3 + 3);
    return { data: out, width, height, channels: 3 };
  }
  if (space.channels === 4) return { data: toRgb(samples, 4), width, height, channels: 3 };
  return { data: samples, width, height, channels: space.channels };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    const opened = await openEditablePdf(file);
    if (!opened.ok) return opened.response;
    const { pdf } = opened;
    const ctx = pdf.context;

    const sharp = (await import('sharp')).default;
    const extracted: Extracted[] = [];
    let skippedUnsupported = 0;

    const images = ctx.enumerateIndirectObjects().filter((e): e is [PDFRef, PDFRawStream] =>
      e[1] instanceof PDFRawStream && nameOf(e[1].dict.lookup(N('Subtype'))) === 'Image');
    // Soft masks are transparency for another image, not images of their own.
    const masks = new Set<string>();
    for (const [, obj] of images) {
      for (const key of ['SMask', 'Mask']) {
        const ref = obj.dict.get(N(key));
        if (ref instanceof PDFRef) masks.add(ref.toString());
      }
    }
    const add = (ext: string, data: Buffer) => extracted.push({ name: `image-${String(extracted.length + 1).padStart(3, '0')}.${ext}`, data });

    for (const [ref, obj] of images) {
      if (extracted.length >= MAX_IMAGES) break;
      if (masks.has(ref.toString())) continue;
      const { dict } = obj;
      const filters = filtersOf(dict);

      try {
        let bitmap: Bitmap | null = null;
        let jpeg: Buffer | null = null;
        if (filters[filters.length - 1] === 'DCTDecode') {
          jpeg = Buffer.from(obj.getContents());
          if (filters.length > 1) {
            const inner = dict.clone(ctx);
            inner.set(N('Filter'), ctx.obj(filters.slice(0, -1)));
            inner.delete(N('DecodeParms'));
            jpeg = Buffer.from(decodePDFRawStream(PDFRawStream.of(inner, jpeg)).decode());
          }
          if (!(jpeg.length > 2 && jpeg[0] === 0xff && jpeg[1] === 0xd8)) jpeg = null;
        } else {
          bitmap = decodeBitmap(ctx, obj);
        }
        if (!jpeg && !bitmap) {
          skippedUnsupported += 1;
          continue;
        }

        const smask = dict.lookup(N('SMask'));
        let alpha: Bitmap | null = null;
        if (smask instanceof PDFRawStream) {
          try { alpha = decodeBitmap(ctx, smask, true); } catch { alpha = null; }
        }

        if (jpeg && !alpha) {
          // JPEG bytes are stored verbatim — hand them back untouched.
          add('jpg', jpeg);
          continue;
        }
        if (jpeg) {
          const { data, info } = await sharp(jpeg).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
          bitmap = { data, width: info.width, height: info.height, channels: 3 };
        }
        if (!bitmap) continue;
        const { width, height } = bitmap;
        let out: Buffer;
        if (alpha) {
          const rgb = bitmap.channels === 3 ? bitmap.data : toRgb(bitmap.data, 1);
          const mask = alpha.width === width && alpha.height === height
            ? alpha.data
            : await sharp(alpha.data, { raw: { width: alpha.width, height: alpha.height, channels: 1 } }).resize(width, height, { fit: 'fill' }).extractChannel(0).raw().toBuffer();
          const rgba = Buffer.alloc(width * height * 4);
          for (let i = 0; i < width * height; i++) {
            rgba[i * 4] = rgb[i * 3];
            rgba[i * 4 + 1] = rgb[i * 3 + 1];
            rgba[i * 4 + 2] = rgb[i * 3 + 2];
            rgba[i * 4 + 3] = mask[i];
          }
          out = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
        } else {
          out = await sharp(bitmap.data, { raw: { width, height, channels: bitmap.channels } }).png().toBuffer();
        }
        add('png', out);
      } catch {
        skippedUnsupported += 1;
      }
    }

    if (extracted.length === 0) {
      return apiError(
        skippedUnsupported > 0
          ? 'This PDF stores images in a format the extractor cannot decode (e.g. JPEG2000) or draws content as vectors. Try PDF to JPG to render the pages instead.'
          : 'No embedded images were found in this PDF. The pages may be pure text or vector graphics — try PDF to JPG to render the pages instead.',
        422,
        'NO_IMAGES',
      );
    }

    const AdmZip = (await import('adm-zip')).default;
    const zip = new AdmZip();
    let total = 0;
    let zippedCount = 0;
    for (const image of extracted) {
      if (total + image.data.length > MAX_ZIP_BYTES && zippedCount > 0) break;
      zip.addFile(image.name, image.data);
      total += image.data.length;
      zippedCount += 1;
      if (total > MAX_ZIP_BYTES) break;
    }
    const zipBuffer = zip.toBuffer();

    return new NextResponse(zipBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${sanitizeDownloadFileName(`images-${Date.now()}.zip`)}"`,
        'Cache-Control': 'no-store, max-age=0',
        'X-Images-Extracted': String(zippedCount),
        'X-Images-Skipped': String(skippedUnsupported + (extracted.length - zippedCount)),
      },
    });
  } catch (error) {
    return apiInternalError(error, 'Failed to extract images from PDF', 'PDF extract-images error');
  }
}
