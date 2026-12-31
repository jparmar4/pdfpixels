/**
 * Finds an encoding that fits a byte budget. When the budget is too tight for
 * the full resolution, pixels are traded away before quality collapses into
 * visible blocks.
 */

type Sharp = typeof import('sharp').default;

export interface RawImage {
  data: Buffer;
  width: number;
  height: number;
  channels: 1 | 2 | 3 | 4;
  density?: number;
}

type Encode = (img: RawImage, q: number) => Promise<Buffer>;

/** Below this the encoder output looks blocky; shrinking is preferred. */
const FLOOR: Record<string, number> = { jpeg: 40, jpg: 40, webp: 40, avif: 32, png: 60 };
/** Quality aimed for after shrinking. */
const AIM: Record<string, number> = { jpeg: 52, jpg: 52, webp: 52, avif: 42, png: 75 };
/** Photos are not shrunk past this edge just to keep quality comfortable. */
const COMFORT_EDGE = 640;

function pipeline(sharp: Sharp, img: RawImage) {
  const p = sharp(img.data, { raw: { width: img.width, height: img.height, channels: img.channels }, limitInputPixels: false });
  return img.density ? p.withMetadata({ density: img.density }) : p;
}

async function shrink(sharp: Sharp, img: RawImage, scale: number): Promise<RawImage> {
  if (scale >= 1) return img;
  const { data, info } = await sharp(img.data, { raw: { width: img.width, height: img.height, channels: img.channels }, limitInputPixels: false })
    .resize(Math.max(8, Math.round(img.width * scale)), Math.max(8, Math.round(img.height * scale)), { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { ...img, data, width: info.width, height: info.height, channels: info.channels as RawImage['channels'] };
}

function encoder(sharp: Sharp, format: string): Encode {
  return (img, q) => {
    const p = pipeline(sharp, img);
    switch (format) {
      case 'png':
        return q >= 100
          ? p.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer()
          : p.png({ compressionLevel: 9, palette: true, quality: q, effort: 5 }).toBuffer();
      case 'webp':
        return p.webp({ quality: q, smartSubsample: true }).toBuffer();
      case 'avif':
        return p.avif({ quality: q, effort: 3 }).toBuffer();
      case 'gif':
        return p.gif({ effort: 7, dither: 1.0 }).toBuffer();
      case 'tiff':
        return p.tiff({ quality: q, compression: 'lzw' }).toBuffer();
      default:
        // Full chroma only when there is budget to spare.
        return p.jpeg({ quality: q, chromaSubsampling: q >= 90 ? '4:4:4' : '4:2:0', mozjpeg: false, optimizeCoding: true }).toBuffer();
    }
  };
}

/** Highest quality in (lo, hi] that fits. `known` is an encoding at `lo` that already fits. */
async function search(encode: Encode, img: RawImage, target: number, lo: number, hi: number, known: Buffer, rounds: number) {
  let best = known;
  let a = lo + 1;
  let b = hi;
  for (let i = 0; i < rounds && a <= b && best.length < target * 0.95; i++) {
    const q = Math.round((a + b) / 2);
    const buf = await encode(img, q);
    if (buf.length <= target) { if (buf.length >= best.length) best = buf; a = q + 1; } else b = q - 1;
  }
  return best;
}

export async function encodeToTarget(
  sharp: Sharp,
  source: RawImage,
  format: string,
  target: number,
  opts: { keepDimensions?: boolean } = {},
): Promise<Buffer> {
  const encode = encoder(sharp, format);
  const floor = FLOOR[format] ?? 40;
  const aim = AIM[format] ?? 60;
  const top = format === 'png' ? 95 : 96;
  const rounds = format === 'png' || format === 'avif' ? 4 : 7;
  const edge = Math.max(source.width, source.height);

  if (format === 'png') {
    // Cheap check: graphics often fit without any loss.
    const quick = await pipeline(sharp, source).png({ compressionLevel: 3 }).toBuffer();
    if (quick.length <= target) return quick;
    if (quick.length <= target * 1.3) {
      const lossless = await encode(source, 100);
      if (lossless.length <= target) return lossless;
    }
  }

  const atFloor = await encode(source, floor);
  if (atFloor.length <= target) {
    if (format === 'png') {
      const high = await encode(source, top);
      return high.length <= target ? high : search(encode, source, target, floor, top - 1, atFloor, 3);
    }
    return search(encode, source, target, floor, top, atFloor, rounds);
  }

  let smallest = atFloor;
  const track = (buf: Buffer) => { if (buf.length < smallest.length) smallest = buf; return buf; };

  let scale = 1;
  if (!opts.keepDimensions && edge > COMFORT_EDGE) {
    const minScale = COMFORT_EDGE / edge;
    const probe = track(await encode(source, aim));
    // Bytes grow roughly with pixel count; the exponent allows for fixed overhead.
    scale = Math.max(minScale, Math.min(0.95, Math.pow(target / probe.length, 0.55)));
    for (let i = 0; i < 4; i++) {
      const img = await shrink(sharp, source, scale);
      const buf = track(await encode(img, floor));
      if (buf.length <= target) return search(encode, img, target, floor, top, buf, rounds);
      if (scale <= minScale) break;
      scale = Math.max(minScale, scale * Math.min(0.92, Math.pow(target / buf.length, 0.55)));
    }
  }

  // Tight budget: give up quality at the current size first.
  let img = await shrink(sharp, source, scale);
  const low = format === 'png' ? 20 : 10;
  let buf = track(await encode(img, low));
  if (buf.length <= target) return search(encode, img, target, low, floor - 1, buf, rounds);

  // Keeping the original pixels means a missed target is better than a silent shrink.
  if (opts.keepDimensions) return smallest;

  // Last resort: keep shrinking until it fits.
  const fallbackQ = format === 'png' ? 50 : 35;
  for (let i = 0; i < 8; i++) {
    scale *= Math.min(0.85, Math.max(0.3, Math.pow(target / buf.length, 0.55) * 0.9));
    img = await shrink(sharp, source, scale);
    buf = track(await encode(img, fallbackQ));
    if (buf.length <= target) return search(encode, img, target, fallbackQ, top, buf, Math.min(rounds, 5));
    const lower = track(await encode(img, low));
    if (lower.length <= target) return search(encode, img, target, low, fallbackQ - 1, lower, 4);
    buf = lower;
    if (Math.max(img.width, img.height) <= 16) break;
  }
  return smallest;
}
