export {
  IMAGE_FILE_EXTENSIONS,
  isHeicBuffer,
  isHeicFileName,
  isHeicMime,
  isImageFileName,
  isImageUpload,
  isLikelyHeic,
} from '@/lib/heic-detect';

import { isLikelyHeic } from '@/lib/heic-detect';

export async function decodeHeicToJpeg(buffer: Buffer, quality = 0.95): Promise<Buffer> {
  const convertModule = await import('heic-convert');
  const convert = (convertModule.default || convertModule) as (options: {
    buffer: Buffer;
    format: 'JPEG' | 'PNG';
    quality?: number;
  }) => Promise<ArrayBuffer>;

  const output = await convert({
    buffer,
    format: 'JPEG',
    quality,
  });

  const jpeg = Buffer.from(new Uint8Array(output));
  const exif = extractHeicExif(buffer);
  return exif ? embedJpegExif(jpeg, exif) : jpeg;
}

/** HEIF stores camera data as a TIFF block next to an Exif marker. */
function extractHeicExif(buffer: Buffer): Buffer | null {
  const marker = buffer.indexOf(Buffer.from('Exif'));
  if (marker < 0) return null;
  const window = buffer.subarray(marker, Math.min(buffer.length, marker + 64));
  for (let i = 0; i < window.length - 4; i++) {
    const le = window[i] === 0x49 && window[i + 1] === 0x49 && window[i + 2] === 0x2a && window[i + 3] === 0x00;
    const be = window[i] === 0x4d && window[i + 1] === 0x4d && window[i + 2] === 0x00 && window[i + 3] === 0x2a;
    if (!le && !be) continue;
    const start = marker + i;
    return Buffer.from(buffer.subarray(start, Math.min(buffer.length, start + 60_000)));
  }
  return null;
}

function embedJpegExif(jpeg: Buffer, tiff: Buffer): Buffer {
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || tiff.length < 8) return jpeg;
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  if (payload.length + 2 > 65535) return jpeg;
  const app1 = Buffer.alloc(4 + payload.length);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  app1.writeUInt16BE(payload.length + 2, 2);
  payload.copy(app1, 4);
  return Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
}

export async function decodeHeicIfNeeded(
  buffer: Buffer,
  fileName?: string,
  mimeType?: string,
): Promise<{ buffer: Buffer; converted: boolean }> {
  if (!isLikelyHeic({ name: fileName, type: mimeType }, buffer)) {
    return { buffer, converted: false };
  }

  try {
    const jpeg = await decodeHeicToJpeg(buffer);
    return { buffer: jpeg, converted: true };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown decode error';
    throw new Error(`Could not decode this HEIC/HEIF photo. ${detail}`);
  }
}
