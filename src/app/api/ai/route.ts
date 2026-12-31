import { apiError } from '@/lib/api-response';
import { decodeHeicIfNeeded } from '@/lib/heic';
import { NextRequest, NextResponse } from 'next/server';
import { segmentForeground } from '@/lib/ai/pipelines/segmentation';
import { applyBackgroundBlur, applyRegionBlur, applyTransparentBackground } from '@/lib/ai/pipelines/compositor';
import { detectFaceRegions, type FaceMode } from '@/lib/ai/pipelines/face-detection';
import { detectFaceRegionsONNX } from '@/lib/ai/pipelines/face-detection-onnx';

const CACHE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_EDGE = 4096;
const MAX_OUTPUT_EDGE = 4096;

type QualityMode = FaceMode; // balanced | high | privacy-max

function clampDimension(width: number, height: number, maxEdge: number) {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

const MAX_PAYLOAD_BYTES = 12 * 1024 * 1024;

async function toOutputDataUrl(
  buffer: Buffer,
  options: { keepAlpha?: boolean; maxEdge?: number } = {},
) {
  const sharpModule = await import('sharp');
  const sharp = sharpModule.default;
  const maxEdge = options.maxEdge ?? MAX_OUTPUT_EDGE;
  const meta = await sharp(buffer, { failOn: 'none' }).metadata();
  const w = meta.width || 1;
  const h = meta.height || 1;
  const dims = clampDimension(w, h, maxEdge);

  let pipeline = sharp(buffer, { failOn: 'none' });
  if (dims.width !== w || dims.height !== h) {
    pipeline = pipeline.resize(dims.width, dims.height, {
      fit: 'inside',
      withoutEnlargement: true,
      kernel: 'lanczos3',
    });
  }

  const png = await pipeline.png({ compressionLevel: 6, adaptiveFiltering: true }).toBuffer();
  if (png.length <= MAX_PAYLOAD_BYTES || options.keepAlpha) {
    if (png.length <= MAX_PAYLOAD_BYTES) {
      return {
        imageUrl: `data:image/png;base64,${png.toString('base64')}`,
        bytes: png.length,
        mimeType: 'image/png' as const,
        width: dims.width,
        height: dims.height,
      };
    }
    const smaller = await sharp(png)
      .resize({ width: Math.min(dims.width, 3200), height: Math.min(dims.height, 3200), fit: 'inside' })
      .png({ compressionLevel: 8 })
      .toBuffer();
    const smallerMeta = await sharp(smaller).metadata();
    return {
      imageUrl: `data:image/png;base64,${smaller.toString('base64')}`,
      bytes: smaller.length,
      mimeType: 'image/png' as const,
      width: smallerMeta.width || dims.width,
      height: smallerMeta.height || dims.height,
    };
  }

  const jpeg = await sharp(png)
    .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();
  if (jpeg.length <= MAX_PAYLOAD_BYTES) {
    return {
      imageUrl: `data:image/jpeg;base64,${jpeg.toString('base64')}`,
      bytes: jpeg.length,
      mimeType: 'image/jpeg' as const,
      width: dims.width,
      height: dims.height,
    };
  }

  const smallerJpeg = await sharp(png)
    .resize({ width: Math.min(dims.width, 3200), height: Math.min(dims.height, 3200), fit: 'inside' })
    .jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();
  const smallerJpegMeta = await sharp(smallerJpeg).metadata();
  return {
    imageUrl: `data:image/jpeg;base64,${smallerJpeg.toString('base64')}`,
    bytes: smallerJpeg.length,
    mimeType: 'image/jpeg' as const,
    width: smallerJpegMeta.width || dims.width,
    height: smallerJpegMeta.height || dims.height,
  };
}

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = (formData.get('image') || formData.get('file')) as File | null;
    const tool = (formData.get('tool') as string) || 'enhance-image';
    const modeRaw = (formData.get('mode') as string) || 'balanced';
    const mode: QualityMode =
      modeRaw === 'privacy-max' ? 'privacy-max' : modeRaw === 'high' ? 'high' : 'balanced';
    const expectedFacesRaw = parseInt((formData.get('expectedFaces') as string) || '', 10);
    const expectedFaces =
      Number.isFinite(expectedFacesRaw) && expectedFacesRaw > 0 ? Math.min(8, expectedFacesRaw) : null;

    if (!file) {
      return apiError('No image provided', 400);
    }

    if (file.size > MAX_BYTES) {
      return apiError('File too large. Maximum size for AI processing is 20MB.', 400);
    }

    if (file.type && !file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|heic|avif|bmp|tiff?)$/i.test(file.name)) {
      return apiError('Only image files are supported for AI tools.', 400);
    }

    const sharpModule = await import('sharp');
    const sharp = sharpModule.default;
    let input: Buffer = Buffer.from(await file.arrayBuffer());
    try {
      input = (await decodeHeicIfNeeded(input, file.name, file.type)).buffer;
    } catch (error) {
      return apiError(error instanceof Error ? error.message : 'Could not decode this HEIC photo', 400);
    }

    // Normalize orientation + cap working resolution for speed/stability
    const meta = await sharp(input, { failOn: 'none' }).metadata();
    const srcW = meta.width || 1;
    const srcH = meta.height || 1;
    const work = clampDimension(srcW, srcH, MAX_EDGE);

    let base = sharp(input, { failOn: 'none' }).rotate(); // honor EXIF orientation
    const needsResize = work.width !== srcW || work.height !== srcH;
    // Segmentation reads `input` directly, so bake the orientation in.
    if (needsResize || (meta.orientation ?? 1) > 1) {
      if (needsResize) {
        base = base.resize(MAX_EDGE, MAX_EDGE, {
          fit: 'inside',
          withoutEnlargement: true,
          kernel: 'lanczos3',
        });
      }
      input = Buffer.from(await base.png({ compressionLevel: 1 }).toBuffer());
      base = sharp(input, { failOn: 'none' });
    }

    let out: Buffer;
    let engine = 'sharp-basic-v1';
    let faceCount: number | undefined;

    switch (tool) {
      case 'remove-background': {
        const seg = await segmentForeground(sharp, input, mode);
        out = await applyTransparentBackground(sharp, seg.image, seg.softFgMask);
        engine = seg.engine;
        break;
      }

      case 'blur-background': {
        const seg = await segmentForeground(sharp, input, mode);
        // Optional client-provided blur strength 1–100 (preferred over coarse mode)
        const strengthRaw = parseInt((formData.get('blurStrength') as string) || '', 10);
        let sigma: number;
        if (Number.isFinite(strengthRaw) && strengthRaw > 0) {
          const t = Math.max(1, Math.min(100, strengthRaw)) / 100;
          sigma = 2 + t * 16;
        } else {
          // Mode fallbacks for older clients
          sigma = mode === 'privacy-max' ? 16 : mode === 'high' ? 11 : 7;
        }
        out = await applyBackgroundBlur(sharp, seg.image, seg.softFgMask, sigma);
        engine = `${seg.engine}:blur-bg:s${Math.round(sigma)}:${mode}`;
        break;
      }

      case 'blur-face': {
        const { data, info } = await base.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const image = { data, width: info.width, height: info.height };

        // Trust the model when it ran; the color heuristic is only a fallback.
        const faces = (await detectFaceRegionsONNX(sharp, image, mode, expectedFaces)) ?? await detectFaceRegions(sharp, image, mode);
        const regions = faces.regions;

        if (regions.length === 0) {
          return NextResponse.json(
            {
              error: 'No faces detected. Try a clearer, front-facing photo or the Max privacy preset.',
              success: false,
              engine: faces.engine,
              faceCount: 0,
            },
            { status: 422, headers: CACHE_HEADERS },
          );
        }

        const strengthRaw = parseInt((formData.get('blurStrength') as string) || '', 10);
        const style = ((formData.get('faceStyle') as string) || 'blur').toLowerCase() === 'pixelate' ? 'pixelate' : 'blur';
        const strength = Number.isFinite(strengthRaw) && strengthRaw > 0
          ? Math.min(100, strengthRaw) / 100
          : mode === 'privacy-max' ? 0.95 : mode === 'high' ? 0.7 : 0.4;
        out = await applyRegionBlur(sharp, image, regions, strength, style);
        engine = `${faces.engine}+${style}:n${regions.length}`;

        faceCount = regions.length;
        break;
      }

      case 'enhance-image': {
        // Mode-aware enhance: balanced = gentle, high = punchier, privacy-max unused → treat as high
        const strength = mode === 'balanced' ? 0.85 : 1.15;
        // Natural = mild polish; Vivid/high = stronger contrast + color
        out = await base
          .clone()
          // Sharp rejects blur sigma below 0.3 — floor the soften pass there.
          .blur(0.3)
          .sharpen({
            sigma: 0.9 * strength,
            m1: 0.5,
            m2: 2.8,
            x1: 2,
            y2: 10,
            y3: 20,
          })
          .normalize()
          .modulate({
            brightness: mode === 'balanced' ? 1.02 : 1.05,
            saturation: mode === 'balanced' ? 1.12 : 1.22,
          })
          .sharpen({ sigma: 0.45 * strength, m1: 0.7, m2: 1.2, x1: 2, y2: 10, y3: 20 })
          .png({ compressionLevel: 6 })
          .toBuffer();
        engine = `sharp-enhanced-v3:${mode}`;
        break;
      }

      case 'beautify': {
        const blurAmt = mode === 'balanced' ? 0.55 : 0.9;
        out = await base
          .clone()
          .blur(blurAmt)
          .sharpen({ sigma: mode === 'balanced' ? 0.5 : 0.7, m1: 0.25, m2: 1.1, x1: 3, y2: 15, y3: 25 })
          .modulate({
            brightness: mode === 'balanced' ? 1.05 : 1.09,
            saturation: mode === 'balanced' ? 1.06 : 1.12,
          })
          .normalize()
          .png({ compressionLevel: 6 })
          .toBuffer();
        engine = `sharp-beautify-v3:${mode}`;
        break;
      }

      case 'retouch': {
        out = await base
          .clone()
          .blur(mode === 'balanced' ? 0.35 : 0.55)
          .sharpen({ sigma: mode === 'balanced' ? 0.55 : 0.75, m1: 0.3, m2: 1.2, x1: 2, y2: 12, y3: 22 })
          .normalize()
          .modulate({
            brightness: 1.04,
            saturation: mode === 'balanced' ? 1.08 : 1.14,
          })
          .sharpen({ sigma: 0.35, m1: 0.45, m2: 0.8 })
          .png({ compressionLevel: 6 })
          .toBuffer();
        engine = `sharp-retouch-v3:${mode}`;
        break;
      }

      case 'upscale': {
        const m = await base.metadata();
        const scale = mode === 'balanced' ? 2 : mode === 'high' ? 2 : 2;
        // Cap upscaled edge so we don't OOM
        const targetW = Math.min((m.width || 800) * scale, MAX_OUTPUT_EDGE);
        const targetH = Math.min((m.height || 600) * scale, MAX_OUTPUT_EDGE);
        out = await base
          .clone()
          .resize({
            width: targetW,
            height: targetH,
            fit: 'inside',
            kernel: sharp.kernel.lanczos3,
            fastShrinkOnLoad: false,
          })
          .sharpen({
            sigma: mode === 'balanced' ? 0.8 : 1.1,
            m1: 0.9,
            m2: 2.2,
            x1: 2,
            y2: 10,
            y3: 20,
          })
          .modulate({ brightness: 1.01, saturation: 1.05 })
          .png({ compressionLevel: 6 })
          .toBuffer();
        engine = `sharp-upscale-v3-${scale}x:${mode}`;
        break;
      }

      default: {
        out = await base.png({ compressionLevel: 6 }).toBuffer();
        engine = 'sharp-passthrough';
      }
    }

    const payload = await toOutputDataUrl(out, { keepAlpha: tool === 'remove-background' });

    return NextResponse.json(
      {
        success: true,
        imageUrl: payload.imageUrl,
        tool,
        engine,
        mode,
        outputBytes: payload.bytes,
        mimeType: payload.mimeType,
        width: payload.width,
        height: payload.height,
        ...(faceCount !== undefined ? { faceCount } : {}),
        ...(tool === 'blur-face' && expectedFaces
          ? {
              expectedFaces,
              faceCountMismatch: faceCount !== undefined && faceCount < expectedFaces,
            }
          : {}),
      },
      { headers: CACHE_HEADERS },
    );
  } catch (error) {
    console.error('AI route error:', error);
    const message = error instanceof Error ? error.message : '';
    if (message.toLowerCase().includes('unsupported image') || message.toLowerCase().includes('input buffer')) {
      return apiError('Could not read this image. Try JPG or PNG.', 400);
    }
    return apiError('Image processing failed. Please try a different image or quality mode.', 500);
  }
}
