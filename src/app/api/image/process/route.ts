import { apiError, apiInternalError, friendlyImageError } from '@/lib/api-response';
import { decodeHeicIfNeeded, isImageUpload } from '@/lib/heic';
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
          // Head (chin to crown) fills about 70% of an ID photo.
          const k = metadata.width / info.width;
          const aspect = params.width / params.height;
          let h = Math.min(metadata.height, face.height * k * 2.2);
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
      params.format = metadata.format || 'jpg';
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

    // Process output
    const { outputBuffer, mimeType } = await processOutput(image, params, metadata);

    // Target size: compress down OR pad/increase depending on sizeMode
    let finalBuffer = outputBuffer;
    if (params.targetSize) {
      const targetBytes = params.targetSize * 1024;
      if (params.sizeMode === 'increase') {
        finalBuffer = await increaseToTargetSize(outputBuffer, mimeType, targetBytes);
      } else {
        finalBuffer = await optimizeForTargetSize(sharp, buffer, params, metadata, targetBytes, params.format);
        // Plain compression must never grow the file.
        const sameFormat = mimeType === `image/${metadata.format}` && ['jpeg', 'png', 'webp'].includes(metadata.format);
        if (finalBuffer.length > buffer.length && sameFormat && isPlainCompression(formData)) finalBuffer = buffer;
      }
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
  const allowed = new Set(['image', 'file', 'targetSize', 'sizeMode', 'responseType']);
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

  // PNG / WebP / others: append trailing bytes (ignored by most decoders after EOF)
  const pad = Buffer.alloc(needed, 0);
  return Buffer.concat([buffer, pad]);
}

// ─── Target size binary-search optimisation ───────────────────────────────────

async function encodeWithQuality(img: SharpInstance, format: string, q: number): Promise<Buffer> {
  switch (format) {
    case 'png':
      return img
        .png({
          compressionLevel: 9,
          adaptiveFiltering: true,
          palette: q < 95,
          quality: q < 95 ? q : undefined,
          colors: q < 95 ? Math.max(8, Math.round(256 * (q / 100))) : 256,
        })
        .toBuffer();
    case 'webp':
      return img.webp({ quality: q, smartSubsample: true }).toBuffer();
    case 'avif':
      return img.avif({ quality: q }).toBuffer();
    case 'gif':
      return img.gif({ effort: 7, dither: 1.0 }).toBuffer();
    case 'tiff':
      return img.tiff({ quality: q, compression: 'lzw' }).toBuffer();
    default:
      return img.jpeg({ quality: q, chromaSubsampling: '4:4:4', mozjpeg: false, optimizeCoding: true, force: true }).toBuffer();
  }
}

async function optimizeForTargetSize(
  sharp: any,
  originalBuffer: Buffer,
  params: Params,
  metadata: Metadata,
  targetBytes: number,
  format: string
): Promise<Buffer> {
  let minQ = 5;
  let maxQ = 99;
  let bestBuffer: Buffer | null = null;
  let smallestBuffer: Buffer | null = null;

  for (let i = 0; i < 8; i++) {
    const q = Math.round((minQ + maxQ) / 2);
    const img = prepareSharpPipeline(sharp, originalBuffer, params, metadata, format, 1);
    const buf = await encodeWithQuality(img, format, q);

    if (!smallestBuffer || buf.length < smallestBuffer.length) {
      smallestBuffer = buf;
    }
    if (buf.length <= targetBytes) {
      bestBuffer = buf;
      minQ = q + 1;
      if (Math.abs(buf.length - targetBytes) < targetBytes * 0.03) break;
    } else {
      maxQ = q - 1;
    }
  }

  if (!bestBuffer) {
    // Downscale progressively for huge high-res photos when lowest quality alone still exceeds targetBytes
    for (const scale of [0.85, 0.7, 0.55, 0.4, 0.25]) {
      for (const q of [35, 10]) {
        const img = prepareSharpPipeline(sharp, originalBuffer, params, metadata, format, scale);
        const buf = await encodeWithQuality(img, format, q);
        if (!smallestBuffer || buf.length < smallestBuffer.length) {
          smallestBuffer = buf;
        }
        if (buf.length <= targetBytes) {
          bestBuffer = buf;
          break;
        }
      }
      if (bestBuffer) break;
    }
  }

  return bestBuffer ?? smallestBuffer!;
}
