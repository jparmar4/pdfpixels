import { apiError, apiInternalError, friendlyImageError } from '@/lib/api-response';
import { decodeHeicIfNeeded, isImageUpload } from '@/lib/heic';
import { encodeToTarget, type RawImage } from '@/lib/image-target-size';
import { NextRequest, NextResponse } from 'next/server';

// Cache control for API responses
const CACHE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
};

// Formats that CANNOT carry an alpha (transparency) channel
const LOSSY_FORMATS = new Set(['jpg', 'jpeg']);

// Maximum file sizes
const MAX_IMAGE_SIZE = 25 * 1024 * 1024; // 25 MB (keeps base64 JSON responses manageable)
const MAX_DIMENSION = 20_000;
const MAX_OUTPUT_DIMENSION = 12_000;
const MAX_OUTPUT_PIXELS = 50_000_000;

export const runtime = 'nodejs';
export const maxDuration = 60;

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const startTime = performance.now();

  try {
    const formData = await request.formData();
    const file = (formData.get('image') || formData.get('file')) as File | null;

    if (!file || typeof file.arrayBuffer !== 'function') {
      return apiError('No image provided', 400);
    }

    if (file.size === 0) {
      return apiError('This image is empty (0 bytes). Please choose a valid file.', 400);
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return apiError('File too large. Maximum size is 25 MB', 400);
    }

    if (!isImageUpload(file)) {
      return apiError('Only image files are supported', 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    let buffer: Buffer = Buffer.from(arrayBuffer);
    try {
      buffer = (await decodeHeicIfNeeded(buffer, file.name, file.type)).buffer;
    } catch (error) {
      return apiError(error instanceof Error ? error.message : 'Could not decode this HEIC photo', 400);
    }

    const sharpModule = await import('sharp');
    const sharp = sharpModule.default;
    const params = parseParams(formData);
    const svgDensity = await resolveSvgDensity(sharp, buffer, file);

    // Get metadata ONCE before any transformation, accounting for EXIF orientation
    const rawMetadata = await sharp(buffer, {
      failOn: 'none',
      density: svgDensity,
      limitInputPixels: 500_000_000,
    }).metadata();
    const swapsAxes = rawMetadata.orientation !== undefined && rawMetadata.orientation >= 5 && rawMetadata.orientation <= 8;
    const metadata = {
      ...rawMetadata,
      width: swapsAxes ? rawMetadata.height : rawMetadata.width,
      height: swapsAxes ? rawMetadata.width : rawMetadata.height,
    };

    if (formData.get('framing') === 'face' && params.fit === 'cover' && params.width && params.height && metadata.width && metadata.height && !params.cropWidth) {
      try {
        const { detectFaceRegionsONNX } = await import('@/lib/ai/pipelines/face-detection-onnx');
        const { data, info } = await sharp(buffer, { failOn: 'none' }).rotate().resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const faces = (await detectFaceRegionsONNX(sharp, { data, width: info.width, height: info.height }, 'high', null, true))?.regions ?? [];
        const face = faces.sort((a, b) => b.width * b.height - a.width * a.height)[0];
        if (face) {
          // US passport photos keep the head between 50% and 69% of the frame.
          const k = metadata.width / info.width;
          const aspect = params.width / params.height;
          const head = face.height * k * 1.35;
          let h = Math.min(metadata.height, head / 0.58);
          let w = h * aspect;
          if (w > metadata.width) { w = metadata.width; h = w / aspect; }
          const cx = (face.left + face.width / 2) * k;
          const cy = (face.top + face.height / 2) * k;
          params.cropWidth = Math.floor(w);
          params.cropHeight = Math.floor(h);
          params.cropLeft = Math.round(Math.max(0, Math.min(metadata.width - params.cropWidth, cx - w / 2)));
          params.cropTop = Math.round(Math.max(0, Math.min(metadata.height - params.cropHeight, cy - h * 0.55)));
        }
      } catch {
        // Fall back to a centered crop.
      }
    }

    // Respect requested output format; only fallback when missing/invalid
    const validFormats = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'tiff']);
    if (!params.format || !validFormats.has(params.format)) {
      // sharp names AVIF "heif"; formats without an encoder here become JPG or PNG.
      const source = metadata.format === 'heif' ? 'avif' : metadata.format || 'jpg';
      params.format = validFormats.has(source) ? source : metadata.hasAlpha ? 'png' : 'jpg';
    }

    if (
      (metadata.width && metadata.width > MAX_DIMENSION) ||
      (metadata.height && metadata.height > MAX_DIMENSION)
    ) {
      return apiError('Image dimensions too large. Maximum is 20,000 px per side.', 400);
    }

    const totalPixels = (metadata.width || 0) * (metadata.height || 0);
    if (totalPixels > MAX_OUTPUT_PIXELS) {
      return apiError('Image has too many pixels (50MP max). Resize it to a smaller resolution first.', 413);
    }

    if (svgDensity && !params.width && !params.height) {
      const longSide = Math.max(metadata.width || 0, metadata.height || 0);
      if (longSide > 0 && longSide < 1600) {
        params.width = Math.round(((metadata.width || longSide) / longSide) * 1600);
        params.height = Math.round(((metadata.height || longSide) / longSide) * 1600);
        params.withoutEnlargement = false;
      }
    }

    // Cap requested output dimensions to prevent OOM DoS via extreme upscaling
    if (
      (params.width && params.width > MAX_OUTPUT_DIMENSION) ||
      (params.height && params.height > MAX_OUTPUT_DIMENSION)
    ) {
      return apiError(`Requested output dimensions exceed maximum (${MAX_OUTPUT_DIMENSION.toLocaleString()} px per side).`, 400);
    }
    if (params.width || params.height) {
      const inW = metadata.width || params.width || 1;
      const inH = metadata.height || params.height || 1;
      const estW = params.width ?? Math.round((params.height! * inW) / Math.max(1, inH));
      const estH = params.height ?? Math.round((params.width! * inH) / Math.max(1, inW));
      const effectiveW = params.withoutEnlargement ? Math.min(estW, inW) : estW;
      const effectiveH = params.withoutEnlargement ? Math.min(estH, inH) : estH;
      if (effectiveW * effectiveH > MAX_OUTPUT_PIXELS) {
        return apiError('Requested output resolution exceeds 50MP limit.', 400);
      }
    }

    const image = prepareSharpPipeline(sharp, buffer, params, metadata, params.format, 1, svgDensity);
    const sameFormat = ['jpeg', 'png', 'webp'].includes(metadata.format) && mimeFor(params.format) === `image/${metadata.format}`;
    const plain = sameFormat && isPlainCompression(formData);

    // Target size: compress down OR pad/increase depending on sizeMode
    let finalBuffer: Buffer;
    let mimeType: string;
    if (params.targetSize && params.sizeMode === 'compress') {
      mimeType = mimeFor(params.format);
      finalBuffer = await optimizeForTargetSize(sharp, buffer, params, metadata, params.targetSize * 1024, params.format, svgDensity);
      // Plain compression must never grow the file.
      if (finalBuffer.length > buffer.length && plain) finalBuffer = buffer;
    } else if (params.targetSize && plain) {
      // Pad the untouched original so the result lands on the target.
      mimeType = mimeFor(params.format);
      finalBuffer = await increaseToTargetSize(buffer, mimeType, params.targetSize * 1024);
    } else {
      ({ outputBuffer: finalBuffer, mimeType } = await processOutput(image, params, metadata));
      if (params.targetSize) finalBuffer = await increaseToTargetSize(finalBuffer, mimeType, params.targetSize * 1024);
    }

    const savedBytes = Math.max(0, buffer.length - finalBuffer.length);
    const savedPercent = buffer.length > 0
      ? Math.max(0, Math.round(((buffer.length - finalBuffer.length) / buffer.length) * 100))
      : 0;
    const processingTime = Math.round(performance.now() - startTime);

    const responseType = String(formData.get('responseType') || '').trim().toLowerCase();
    const acceptHeader = (request.headers.get('accept') || '').toLowerCase();
    const wantsBinary =
      responseType === 'binary' ||
      acceptHeader.includes('application/octet-stream') ||
      acceptHeader.includes('image/*') ||
      /(?:^|[,\s;])image\/(?:png|jpe?g|webp|avif|gif|tiff)\b/.test(acceptHeader);

    if (wantsBinary) {
      return new NextResponse(new Uint8Array(finalBuffer), {
        status: 200,
        headers: {
          ...CACHE_HEADERS,
          'Content-Type': mimeType,
          'Content-Length': String(finalBuffer.length),
          'X-Original-Size': String(buffer.length),
          'X-Processed-Size': String(finalBuffer.length),
          'X-Saved-Bytes': String(savedBytes),
          'X-Saved-Percent': String(savedPercent),
          'X-Image-Format': String(params.format),
          'X-Original-Width': String(metadata.width ?? 0),
          'X-Original-Height': String(metadata.height ?? 0),
          'X-Processing-Time': String(processingTime),
        },
      });
    }

    const base64 = finalBuffer.toString('base64');
    const dataUrl = `data:${mimeType};base64,${base64}`;

    return NextResponse.json({
      success: true,
      imageUrl: dataUrl,
      originalSize: buffer.length,
      processedSize: finalBuffer.length,
      savedBytes,
      savedPercent,
      originalDimensions: { width: metadata.width, height: metadata.height },
      format: params.format,
      mimeType,
      quality: params.quality,
      processingTime,
    }, { headers: CACHE_HEADERS });

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (/corrupt|unsupported|invalid|too large|too many pixels|empty|unable to|decode|bad header|unrecognised|unrecognized|vips|premature end/i.test(message)) {
      console.error('Image processing error:', error);
      return NextResponse.json(
        { error: friendlyImageError(message), success: false },
        { status: 400, headers: CACHE_HEADERS }
      );
    }
    return apiInternalError(error, 'Failed to process image', 'Image processing error');
  }
}

function isPlainCompression(formData: FormData): boolean {
  const allowed = new Set(['image', 'file', 'targetSize', 'sizeMode', 'responseType', 'keepDimensions']);
  return Array.from(formData.keys()).every((key) => allowed.has(key));
}

// ─── Parameters ───────────────────────────────────────────────────────────────

function parseParams(formData: FormData) {
  const requestedFormat = ((formData.get('format') as string) || '').toLowerCase().replace('jpeg', 'jpg');

  return {
    // Default quality raised to 92 — more faithful color reproduction than 85
    quality: Math.min(100, Math.max(1, parseInt(formData.get('quality') as string) || 92)),
    format: requestedFormat || undefined,
    width: parsePositiveInt(formData.get('width')),
    height: parsePositiveInt(formData.get('height')),
    fit: (formData.get('fit') as string) || 'inside',
    withoutEnlargement: formData.get('withoutEnlargement') !== 'false',
    targetSize: (() => {
      const n = parsePositiveInt(formData.get('targetSize'));
      if (n === undefined) return undefined;
      return Math.min(n, 10 * 1024); // 10 MB cap (value is KB)
    })(),
    compressionLevel: Math.min(9, Math.max(0, parseInt(formData.get('compressionLevel') as string) || 6)),
    rotate: parseInt(formData.get('rotate') as string) || 0,
    flip: formData.get('flip') === 'true',
    flop: formData.get('flop') === 'true',
    cropLeft: parseNonNegativeInt(formData.get('cropLeft')),
    cropTop: parseNonNegativeInt(formData.get('cropTop')),
    cropWidth: parsePositiveInt(formData.get('cropWidth')),
    cropHeight: parsePositiveInt(formData.get('cropHeight')),
    keepDimensions: formData.get('keepDimensions') === 'true',
    brightness: parseOptionalFloat(formData.get('brightness')),
    contrast: parseOptionalFloat(formData.get('contrast')),
    saturation: parseOptionalFloat(formData.get('saturation')),
    hue: parseOptionalInt(formData.get('hue')),
    blur: parseOptionalFloat(formData.get('blur')),
    sharpen: parseOptionalFloat(formData.get('sharpen')),
    grayscale: formData.get('grayscale') === 'true',
    negate: formData.get('negate') === 'true',
    sepia: formData.get('sepia') === 'true',
    normalise: formData.get('normalise') === 'true',
    density: parsePositiveInt(formData.get('density')),
    background: /^#[0-9a-f]{6}$/i.test(String(formData.get('background') ?? '')) ? String(formData.get('background')) : '#ffffff',
    sizeMode: ((formData.get('sizeMode') as string) || 'compress').toLowerCase() === 'increase'
      ? 'increase' as const
      : 'compress' as const,
  };
}

function parsePositiveInt(value: FormDataEntryValue | null): number | undefined {
  if (!value) return undefined;
  const n = parseInt(value as string, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parseNonNegativeInt(value: FormDataEntryValue | null): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = parseInt(value as string, 10);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

function parseOptionalFloat(value: FormDataEntryValue | null): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = parseFloat(value as string);
  return Number.isFinite(n) ? n : undefined;
}

function parseOptionalInt(value: FormDataEntryValue | null): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = parseInt(value as string, 10);
  return Number.isFinite(n) ? n : undefined;
}

// ─── Transformations ───────────────────────────────────────────────────────────

type SharpInstance = any;
type Metadata = any;
type Params = ReturnType<typeof parseParams>;

async function resolveSvgDensity(sharp: any, buffer: Buffer, file: File): Promise<number | undefined> {
  const looksLikeSvg =
    file.type === 'image/svg+xml' ||
    /\.svg$/i.test(file.name) ||
    buffer.subarray(0, 256).toString('utf8').toLowerCase().includes('<svg');
  if (!looksLikeSvg) return undefined;

  try {
    const probe = await sharp(buffer, { density: 72, failOn: 'none', limitInputPixels: 500_000_000 }).metadata();
    const longSide = Math.max(probe.width || 0, probe.height || 0, 1);
    return Math.min(300, Math.max(72, Math.round((2048 / longSide) * 72)));
  } catch {
    return 144;
  }
}

function prepareSharpPipeline(
  sharp: any,
  inputBuffer: Buffer,
  params: Params,
  metadata: Metadata,
  targetFormat: string,
  downscaleFactor = 1,
  density?: number,
): SharpInstance {
  // Bake EXIF orientation first so subsequent crops/rotates match displayed pixels
  let image = sharp(inputBuffer, {
    failOn: 'none',
    density,
    limitInputPixels: 500_000_000,
  }).rotate();

  if (metadata.space && !['srgb', 'rgb'].includes(metadata.space)) {
    image = image.toColorspace('srgb');
  }

  if (params.density) {
    image = image.withMetadata({ density: params.density });
  } else {
    image = image.withMetadata();
  }

  image = applyTransformations(image, params, metadata, downscaleFactor);

  if (LOSSY_FORMATS.has(targetFormat) && metadata.hasAlpha) {
    image = image.flatten({ background: params.background });
  }

  return image;
}

function applyTransformations(
  image: SharpInstance,
  params: Params,
  metadata: Metadata,
  downscaleFactor = 1,
): SharpInstance {
  // Rotation — fill exposed areas with white, not black
  if (params.rotate !== 0) {
    image = image.rotate(params.rotate, { background: { r: 255, g: 255, b: 255, alpha: 1 } });
  }

  if (params.flip) image = image.flip();
  if (params.flop) image = image.flop();

  // Crop (clamped against visual dimensions after EXIF auto-orient)
  if (params.cropWidth && params.cropHeight &&
    params.cropLeft !== undefined && params.cropTop !== undefined) {
    const baseW = metadata.width ?? params.cropLeft + params.cropWidth;
    const baseH = metadata.height ?? params.cropTop + params.cropHeight;
    image = image.extract({
      left: Math.max(0, Math.min(params.cropLeft, baseW - 1)),
      top: Math.max(0, Math.min(params.cropTop, baseH - 1)),
      width: Math.max(1, Math.min(params.cropWidth, baseW - params.cropLeft)),
      height: Math.max(1, Math.min(params.cropHeight, baseH - params.cropTop)),
    });
  }

  // Resize — Lanczos3 for highest quality (plus optional downscale fallback for strict KB targets)
  if (params.width || params.height) {
    const scaledW = params.width ? Math.max(8, Math.round(params.width * downscaleFactor)) : undefined;
    const scaledH = params.height ? Math.max(8, Math.round(params.height * downscaleFactor)) : undefined;
    image = image.resize(scaledW, scaledH, {
      fit: params.fit as 'cover' | 'contain' | 'fill' | 'inside' | 'outside',
      withoutEnlargement: params.withoutEnlargement,
      kernel: 'lanczos3',
      // sharp pads with black by default.
      background: metadata.hasAlpha && !LOSSY_FORMATS.has(params.format ?? '') ? { r: 0, g: 0, b: 0, alpha: 0 } : params.background,
      fastShrinkOnLoad: false,
    });
  } else if (downscaleFactor < 1 && metadata.width) {
    const baseW = params.cropWidth || metadata.width;
    image = image.resize(Math.max(16, Math.round(baseW * downscaleFactor)), undefined, {
      withoutEnlargement: true,
      kernel: 'lanczos3',
    });
  }

  // Color adjustments — modulate handles brightness, saturation, hue via HSL
  if (params.brightness !== undefined || params.saturation !== undefined || params.hue !== undefined) {
    image = image.modulate({
      brightness: params.brightness,
      saturation: params.saturation,
      hue: params.hue,
    });
  }

  // Contrast — apply via linear transform: output = contrast * input + shift
  if (params.contrast !== undefined) {
    const c = Math.max(0.1, params.contrast); // prevent divide by zero
    image = image.linear(c, -(128 * c) + 128);
  }

  // Effects
  if (params.blur && params.blur > 0.3) image = image.blur(Math.min(params.blur, 100));
  if (params.sharpen && params.sharpen > 0) {
    image = image.sharpen({ sigma: Math.max(0.5, params.sharpen), m1: 1.5, m2: 0.7, x1: 2, y2: 10, y3: 20 });
  }

  // Filters
  if (params.grayscale) image = image.grayscale();
  if (params.negate) image = image.negate({ alpha: false });
  if (params.normalise) image = image.normalise();

  // True sepia via colour recombination matrix (better than tint)
  if (params.sepia) {
    image = image.recomb([
      [0.3588, 0.7044, 0.1368],
      [0.2990, 0.5870, 0.1140],
      [0.2392, 0.4696, 0.0912],
    ]);
  }

  return image;
}

// ─── Output format encoding ────────────────────────────────────────────────────

async function processOutput(
  image: SharpInstance,
  params: Params,
  metadata: Metadata
): Promise<{ outputBuffer: Buffer; mimeType: string }> {
  let outputBuffer: Buffer;
  let mimeType: string;

  switch (params.format) {
    case 'png':
      outputBuffer = await image
        .png({
          compressionLevel: params.compressionLevel,
          adaptiveFiltering: true,
          // Use palette (lossy compression) if quality < 100, otherwise 24-bit full colour (lossless)
          palette: params.quality < 100,
          quality: params.quality < 100 ? params.quality : undefined,
          colors: params.quality < 100 ? Math.max(2, Math.round(256 * (params.quality / 100))) : 256,
        })
        .toBuffer();
      mimeType = 'image/png';
      break;

    case 'webp':
      outputBuffer = await image
        .webp({
          quality: params.quality,
          lossless: params.quality >= 100,
          nearLossless: params.quality >= 95,
          smartSubsample: true,
          effort: 5,
          preset: 'photo',
        })
        .toBuffer();
      mimeType = 'image/webp';
      break;

    case 'avif':
      outputBuffer = await image
        .avif({
          quality: params.quality,
          lossless: params.quality >= 100,
          effort: 5,
          // 4:4:4 = full chroma — no colour bleed at high quality
          chromaSubsampling: params.quality >= 80 ? '4:4:4' : '4:2:0',
        })
        .toBuffer();
      mimeType = 'image/avif';
      break;

    case 'gif':
      outputBuffer = await image
        .gif({ effort: 7, dither: 1.0 })
        .toBuffer();
      mimeType = 'image/gif';
      break;

    case 'tiff':
      outputBuffer = await image
        .tiff({
          quality: params.quality,
          compression: 'lzw',
          predictor: 'horizontal',
          xres: (metadata.density ?? 300) / 25.4,
          yres: (metadata.density ?? 300) / 25.4,
          bitdepth: 8,
        })
        .toBuffer();
      mimeType = 'image/tiff';
      break;

    default: // jpg / jpeg
      outputBuffer = await image
        .jpeg({
          quality: params.quality,
          // ── KEY FIX — these three settings eliminate the white→yellow shift ──
          mozjpeg: false,              // mozjpeg's aggressive DCT shifts hue on near-whites
          chromaSubsampling: '4:4:4', // full chroma preserves every colour exactly
          trellisQuantisation: false, // avoids quantisation that yellows near-white regions
          // ── Other quality options ────────────────────────────────────────────
          optimizeCoding: true,
          overshootDeringing: true,
          optimizeScans: false,
          force: true,
        })
        .toBuffer();
      mimeType = 'image/jpeg';
  }

  return { outputBuffer, mimeType };
}

/**
 * Grow a buffer to at least targetBytes while keeping the image decodable.
 * Appends a trailing comment/COM marker for JPEG, or zero-padding after IEND for PNG.
 */
async function increaseToTargetSize(
  buffer: Buffer,
  mimeType: string,
  targetBytes: number,
): Promise<Buffer> {
  if (buffer.length >= targetBytes) {
    return buffer;
  }

  const needed = targetBytes - buffer.length;

  // JPEG: insert a COM marker before EOI (FF D9)
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) {
    const eoi = buffer.lastIndexOf(Buffer.from([0xff, 0xd9]));
    if (eoi > 0) {
      const payloadLen = needed + 2; // includes length bytes
      const comLen = Math.min(payloadLen, 0xffff);
      const comHeader = Buffer.alloc(4 + (comLen - 2));
      comHeader[0] = 0xff;
      comHeader[1] = 0xfe;
      comHeader.writeUInt16BE(comLen, 2);
      // Fill remainder with spaces
      comHeader.fill(0x20, 4);

      let result = Buffer.concat([buffer.subarray(0, eoi), comHeader, buffer.subarray(eoi)]);
      // If still short, append more COM markers
      while (result.length < targetBytes) {
        const stillNeeded = targetBytes - result.length;
        const chunkLen = Math.min(stillNeeded + 2, 0xffff);
        const chunk = Buffer.alloc(2 + chunkLen);
        chunk[0] = 0xff;
        chunk[1] = 0xfe;
        chunk.writeUInt16BE(chunkLen, 2);
        chunk.fill(0x20, 4);
        const insertAt = result.lastIndexOf(Buffer.from([0xff, 0xd9]));
        result = Buffer.concat([result.subarray(0, insertAt), chunk, result.subarray(insertAt)]);
      }
      return result.subarray(0, Math.max(targetBytes, result.length));
    }
  }

  if (mimeType === 'image/png') {
    // A private ancillary chunk keeps the padding inside a valid PNG.
    const iend = buffer.lastIndexOf('IEND');
    if (iend > 4) {
      const { crc32 } = await import('node:zlib');
      const len = Math.max(0, needed - 12);
      const chunk = Buffer.alloc(12 + len);
      chunk.writeUInt32BE(len, 0);
      chunk.write('paDd', 4, 'latin1');
      chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + len)) >>> 0, 8 + len);
      return Buffer.concat([buffer.subarray(0, iend - 4), chunk, buffer.subarray(iend - 4)]);
    }
  }

  // WebP / others: append trailing bytes (ignored by most decoders after EOF)
  const pad = Buffer.alloc(needed, 0);
  return Buffer.concat([buffer, pad]);
}

// ─── Target size optimisation ─────────────────────────────────────────────────

function mimeFor(format: string): string {
  return ['png', 'webp', 'avif', 'gif', 'tiff'].includes(format) ? `image/${format}` : 'image/jpeg';
}

async function optimizeForTargetSize(
  sharp: any,
  originalBuffer: Buffer,
  params: Params,
  metadata: Metadata,
  targetBytes: number,
  format: string,
  svgDensity?: number,
): Promise<Buffer> {
  // Decode once; every attempt encodes from these pixels.
  const { data, info } = await prepareSharpPipeline(sharp, originalBuffer, params, metadata, format, 1, svgDensity)
    .raw({ depth: 'uchar' })
    .toBuffer({ resolveWithObject: true });
  const raw: RawImage = { data, width: info.width, height: info.height, channels: info.channels, density: params.density };
  return encodeToTarget(sharp, raw, format, targetBytes, { keepDimensions: Boolean(params.width || params.height || params.keepDimensions) });
}
