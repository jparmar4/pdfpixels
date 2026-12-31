import fs from 'fs';
import path from 'path';
import type { FaceMode } from './face-detection';
import { detectFaceRegions } from './face-detection';
import { detectFaceRegionsONNX } from './face-detection-onnx';
import { runBiRefNet } from './birefnet-runner';
import { ortSessionOptions } from './ort-options';
import type { RGBAImage, SegmentationResult, SharpLib } from './types';
import { closing, opening, pIndex, rgbaIndex, toSoftMaskFromBinary } from '../utils/image';
import { cleanMatte, flatGraphicMatte, refineMatte } from '../utils/matte';

const ONNX_SESSION_TIMEOUT_MS = 25_000;
const ONNX_RUN_TIMEOUT_MS = 20_000;
/** Longest edge kept for the output. */
const MAX_EDGE = 4096;
/** Longest edge used for matte cleanup and guided filtering. */
const WORK_EDGE = 768;
const U2NETP_SIZE = 320;

type CachedSession = { session: any; inputName: string; outputName: string };
const segSessionCache = new Map<string, CachedSession>();
const segSessionInflight = new Map<string, Promise<CachedSession>>();
let cachedOrtModule: any = null;

async function loadOrtModule(): Promise<any> {
  if (cachedOrtModule) return cachedOrtModule;
  cachedOrtModule = await import('onnxruntime-node');
  return cachedOrtModule;
}

function withTimeout<T>(work: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs);
  });
  return Promise.race([work, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  }) as Promise<T>;
}

async function getSegmentationSession(modelPath: string): Promise<CachedSession | null> {
  if (!modelPath || !fs.existsSync(modelPath)) return null;
  const cached = segSessionCache.get(modelPath);
  if (cached) return cached;
  const pending = segSessionInflight.get(modelPath);
  if (pending) return pending;

  const ort = await loadOrtModule();
  const created = (async () => {
    try {
      const session = await withTimeout<any>(
        ort.InferenceSession.create(modelPath, ortSessionOptions(2)) as Promise<any>,
        ONNX_SESSION_TIMEOUT_MS,
        'Segmentation model loading timed out.',
      );
      const entry: CachedSession = { session, inputName: session.inputNames[0], outputName: session.outputNames[0] };
      segSessionCache.set(modelPath, entry);
      return entry;
    } catch (err) {
      console.warn(`Failed to initialize segmentation session for ${modelPath}:`, err);
      return null as any;
    } finally {
      segSessionInflight.delete(modelPath);
    }
  })();

  segSessionInflight.set(modelPath, created);
  return created;
}

/** Decodes once, upright (EXIF applied), in sRGB and within MAX_EDGE. */
async function decodeUpright(sharp: SharpLib, input: Buffer, maxEdge = MAX_EDGE): Promise<RGBAImage> {
  const { data, info } = await sharp(input, { failOn: 'none' })
    .rotate()
    .resize(maxEdge, maxEdge, { fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw({ depth: 'uchar' })
    .toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data.buffer, data.byteOffset, data.length), width: info.width, height: info.height };
}

const rawOf = (img: RGBAImage) => ({ raw: { width: img.width, height: img.height, channels: 4 as const } });

/** RGB bytes for the model; transparent input is shown on neutral gray. */
async function toRgb(sharp: SharpLib, img: RGBAImage, w: number, h: number, hasAlpha: boolean): Promise<Uint8Array> {
  let p = sharp(img.data, rawOf(img)).resize(w, h, { fit: 'fill' });
  p = hasAlpha ? p.flatten({ background: '#808080' }) : p.removeAlpha();
  return p.raw().toBuffer();
}

function hasTransparency(img: RGBAImage): boolean {
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] < 250) return true;
  return false;
}

async function runU2NetP(rgb: Uint8Array): Promise<Float32Array | null> {
  const configured = process.env.SEGMENTATION_ONNX_MODEL_PATH;
  const modelPath = configured && fs.existsSync(configured)
    ? configured
    : path.resolve(process.cwd(), 'models', 'segmentation', 'u2netp.onnx');
  const candidate = await getSegmentationSession(modelPath);
  if (!candidate) return null;
  const ort = await loadOrtModule();
  const { session, inputName, outputName } = candidate;

  const n = U2NETP_SIZE * U2NETP_SIZE;
  const x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    x[i] = (rgb[i * 3] / 255 - 0.485) / 0.229;
    x[n + i] = (rgb[i * 3 + 1] / 255 - 0.456) / 0.224;
    x[2 * n + i] = (rgb[i * 3 + 2] / 255 - 0.406) / 0.225;
  }
  const results = await withTimeout<Record<string, any>>(
    session.run({ [inputName]: new ort.Tensor('float32', x, [1, 3, U2NETP_SIZE, U2NETP_SIZE]) }, [outputName]),
    ONNX_RUN_TIMEOUT_MS,
    'Segmentation model inference timed out.',
  );
  const out = results[outputName].data as Float32Array;
  if (!out || out.length !== n) throw new Error(`Unexpected output size from segmentation model: ${out?.length}`);

  let min = Infinity, max = -Infinity;
  for (let i = 0; i < n; i++) {
    if (out[i] < min) min = out[i];
    if (out[i] > max) max = out[i];
  }
  // Don't stretch pure noise into a full-strength mask.
  const range = Math.max(max - min, 0.25);
  const prob = new Float32Array(n);
  for (let i = 0; i < n; i++) prob[i] = (out[i] - min) / range;
  return prob;
}

/** Bilinear resize of a square probability map. */
function resizeProb(src: ArrayLike<number>, size: number, scale: number, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(size - 1, Math.max(0, ((y + 0.5) * size) / h - 0.5));
    const y0 = Math.floor(sy), y1 = Math.min(size - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(size - 1, Math.max(0, ((x + 0.5) * size) / w - 0.5));
      const x0 = Math.floor(sx), x1 = Math.min(size - 1, x0 + 1), fx = sx - x0;
      const top = src[y0 * size + x0] * (1 - fx) + src[y0 * size + x1] * fx;
      const bot = src[y1 * size + x0] * (1 - fx) + src[y1 * size + x1] * fx;
      out[y * w + x] = (top * (1 - fy) + bot * fy) * scale;
    }
  }
  return out;
}

function coverage(prob: Float32Array): number {
  let c = 0;
  for (let i = 0; i < prob.length; i++) if (prob[i] > 0.5) c++;
  return c / prob.length;
}

function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

type BorderBackground = { r: number; g: number; b: number; spread: number; studio: boolean };

function estimateBorderBackground(rgba: Uint8Array, width: number, height: number): BorderBackground {
  const patch = Math.max(4, Math.min(18, Math.floor(Math.min(width, height) * 0.04)));
  const samples: Array<[number, number, number]> = [];
  const take = (sx: number, sy: number) => {
    for (let y = sy; y < sy + patch; y++) {
      for (let x = sx; x < sx + patch; x++) {
        const i = rgbaIndex(Math.min(width - 1, x), Math.min(height - 1, y), width);
        samples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
      }
    }
  };
  take(0, 0);
  take(Math.max(0, width - patch), 0);
  take(0, Math.max(0, height - patch));
  take(Math.max(0, width - patch), Math.max(0, height - patch));

  let rs = 0, gs = 0, bs = 0;
  for (const [r, g, b] of samples) {
    rs += r; gs += g; bs += b;
  }
  const n = Math.max(1, samples.length);
  const r = rs / n, g = gs / n, b = bs / n;
  let spread = 0;
  for (const sample of samples) spread += colorDistance(sample[0], sample[1], sample[2], r, g, b);
  spread /= n;
  return { r, g, b, spread, studio: spread <= 18 };
}

function keepSignificantComponents(fgMask: Uint8Array, width: number, height: number): Uint8Array {
  const visited = new Uint8Array(fgMask.length);
  const components: number[][] = [];
  for (let i = 0; i < fgMask.length; i++) {
    if (!fgMask[i] || visited[i]) continue;
    const queue = [i];
    visited[i] = 1;
    const component: number[] = [];
    while (queue.length) {
      const p = queue.pop()!;
      component.push(p);
      const x = p % width;
      const y = Math.floor(p / width);
      const neighbors = [
        x > 0 ? p - 1 : -1,
        x < width - 1 ? p + 1 : -1,
        y > 0 ? p - width : -1,
        y < height - 1 ? p + width : -1,
      ];
      for (const np of neighbors) {
        if (np >= 0 && !visited[np] && fgMask[np]) {
          visited[np] = 1;
          queue.push(np);
        }
      }
    }
    components.push(component);
  }

  const largest = components.reduce((max, component) => Math.max(max, component.length), 0);
  const minKeep = Math.max(48, Math.round(largest * 0.02));
  const out = new Uint8Array(fgMask.length);
  for (const component of components) {
    if (component.length >= minKeep) {
      for (const p of component) out[p] = 1;
    }
  }
  return out;
}

/**
 * Studio/product photos often leave pale backdrop lobes around the subject.
 * If the border is a uniform backdrop, drop leftover foreground whose color
 * still matches that backdrop, then remove tiny disconnected islands.
 */
function refineStudioCutout(
  softFgMask: Uint8Array,
  rgba: Uint8Array,
  width: number,
  height: number,
): boolean {
  const bg = estimateBorderBackground(rgba, width, height);
  if (!bg.studio) return false;

  const pxCount = width * height;
  const fgMask = new Uint8Array(pxCount);
  for (let p = 0; p < pxCount; p++) fgMask[p] = softFgMask[p] >= 128 ? 1 : 0;

  const isBackdrop = (p: number) => colorDistance(rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2], bg.r, bg.g, bg.b) <= 16;
  // Flood in from the background only, so enclosed areas that share the
  // backdrop color (a white shirt, teeth, eyes) are kept.
  const seen = new Uint8Array(pxCount);
  const queue = new Int32Array(pxCount);
  let head = 0, tail = 0;
  for (let p = 0; p < pxCount; p++) {
    if (softFgMask[p] < 8) { seen[p] = 1; queue[tail++] = p; }
  }
  let removed = 0;
  const visit = (q: number) => {
    if (seen[q]) return;
    seen[q] = 1;
    if (!isBackdrop(q)) return;
    fgMask[q] = 0;
    softFgMask[q] = 0;
    removed += 1;
    queue[tail++] = q;
  };
  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    if (x > 0) visit(p - 1);
    if (x < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p < pxCount - width) visit(p + width);
  }

  const kept = keepSignificantComponents(fgMask, width, height);
  for (let p = 0; p < pxCount; p++) {
    if (fgMask[p] && !kept[p]) {
      fgMask[p] = 0;
      softFgMask[p] = 0;
      removed += 1;
    } else if (kept[p] && softFgMask[p] < 128) {
      softFgMask[p] = 255;
    }
  }

  return removed > 0;
}

function rebuildBinaryMasks(softFgMask: Uint8Array) {
  const fgMask = new Uint8Array(softFgMask.length);
  const bgMask = new Uint8Array(softFgMask.length);
  let bgPixels = 0;
  for (let p = 0; p < softFgMask.length; p++) {
    if (softFgMask[p] >= 128) fgMask[p] = 1;
    else {
      bgMask[p] = 1;
      bgPixels += 1;
    }
  }
  return { fgMask, bgMask, bgPixels };
}

/**
 * Ensures any detected faces/heads are preserved in the mask,
 * protecting against accidental face cutouts or under-segmentation.
 */
function protectFaceRegions(
  softMask: Uint8Array,
  width: number,
  height: number,
  faces: Array<{ left: number; top: number; width: number; height: number }>,
) {
  for (const face of faces) {
    // Only rescue a face the model dropped, and stay inside the face itself
    // so no background halo is kept around the head.
    const cx = face.left + face.width / 2;
    const cy = face.top + face.height * 0.55;
    const rx = Math.max(1, face.width * 0.3);
    const ry = Math.max(1, face.height * 0.3);
    const x1 = Math.max(0, Math.floor(cx - rx));
    const x2 = Math.min(width - 1, Math.ceil(cx + rx));
    const y1 = Math.max(0, Math.floor(cy - ry));
    const y2 = Math.min(height - 1, Math.ceil(cy + ry));
    let sum = 0;
    let count = 0;
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) {
          sum += softMask[y * width + x];
          count++;
        }
      }
    }
    // Mostly kept already, or a background bystander the model excluded on purpose.
    const coverage = count ? sum / count / 255 : 1;
    if (coverage > 0.9 || (coverage < 0.2 && face.width < width * 0.12)) continue;
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const d = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
        if (d > 1) continue;
        const p = y * width + x;
        softMask[p] = Math.max(softMask[p], Math.round(255 * Math.min(1, (1 - d) / 0.25)));
      }
    }
  }
}

/**
 * Neural segmentation: BiRefNet_lite when available, U2NetP otherwise.
 */
async function segmentForegroundONNX(
  sharp: SharpLib,
  input: Buffer,
  mode: FaceMode = 'balanced',
): Promise<SegmentationResult | null> {
  const image = await decodeUpright(sharp, input);
  const { width: W, height: H } = image;
  const alphaIn = hasTransparency(image);

  const k = Math.min(1, WORK_EDGE / Math.max(W, H));
  const w = Math.max(2, Math.round(W * k));
  const h = Math.max(2, Math.round(H * k));
  const work = await toRgb(sharp, image, w, h, alphaIn);

  let prob: Float32Array | null = null;
  let engine = '';
  let strong = false;

  const graphic = alphaIn ? null : flatGraphicMatte(work, w, h);

  const best = await runBiRefNet((side) => toRgb(sharp, image, side, side, alphaIn));
  if (best) {
    const candidate = resizeProb(best.mask, best.side, 1 / 255, w, h);
    // An empty matte usually means the model found no salient object.
    if (coverage(candidate) > 0.002 || graphic) {
      prob = candidate;
      engine = `onnx-birefnet-lite-${best.side}`;
      strong = true;
    }
  }
  if (!prob) {
    const light = await runU2NetP(await toRgb(sharp, image, U2NETP_SIZE, U2NETP_SIZE, alphaIn));
    if (light) {
      prob = resizeProb(light, U2NETP_SIZE, 1, w, h);
      engine = `onnx-u2netp-${U2NETP_SIZE}`;
    } else if (graphic) {
      prob = new Float32Array(w * h);
      engine = 'flat-key';
    } else {
      return null;
    }
  }

  if (strong) cleanMatte(prob, w, h, { floor: 0.08, ceil: 0.92, minIsland: 0.01, keepConfident: 0.85 });
  else cleanMatte(prob, w, h, { floor: 0.25, ceil: 0.75, minIsland: 0.04, keepConfident: 0.9 });

  let tag = '';
  if (graphic) {
    for (let i = 0; i < prob.length; i++) prob[i] = Math.max(prob[i], graphic[i]);
    tag = ':flat-key';
  }

  // Model pixels per working pixel; coarser mattes get a wider, stronger filter.
  const upscale = Math.max(w, h) / (strong ? 512 : U2NETP_SIZE);
  const softFgMask = refineMatte(prob, work, w, h, image.data, W, H, {
    radius: Math.max(2, Math.round((strong ? 3 : 5) * Math.max(0.6, upscale))),
    eps: strong ? 4e-4 : 1e-3,
    strength: graphic ? 0.5 : strong ? 0.8 : 1,
  });

  if (!strong && !graphic) {
    // The light model sometimes drops faces; rescue them. Full-frame passes only.
    try {
      const faces = (await detectFaceRegionsONNX(sharp, image, 'balanced', null, false, true))?.regions ?? [];
      if (faces.length > 0) protectFaceRegions(softFgMask, W, H, faces);
    } catch (faceErr) {
      console.warn('Face protection check error:', faceErr);
    }
    if (refineStudioCutout(softFgMask, image.data, W, H)) tag = ':studio-clean';
  }

  const { fgMask, bgMask, bgPixels } = rebuildBinaryMasks(softFgMask);
  return {
    image,
    bgMask,
    fgMask,
    softFgMask,
    bgRatio: bgPixels / (W * H),
    engine: `${engine}:${mode}${tag}`,
  };
}

/**
 * Intelligent heuristic segmentation fallback with face preservation.
 * Used when ONNX models are unavailable or uninitialized.
 */
async function segmentForegroundHeuristic(
  sharp: SharpLib,
  input: Buffer,
  mode: FaceMode = 'balanced',
): Promise<SegmentationResult> {
  // This path is slow per pixel, so it works at a reduced size.
  const { data, width, height } = await decodeUpright(sharp, input, 1600);
  const pxCount = width * height;

  // Face detection pass for protection
  let detectedFaces: Array<{ left: number; top: number; width: number; height: number }> = [];
  try {
    const rawImage = { data: new Uint8Array(data), width, height };
    const onnxFaces = await detectFaceRegionsONNX(sharp, rawImage, mode);
    detectedFaces = onnxFaces && onnxFaces.regions.length > 0
      ? onnxFaces.regions
      : (await detectFaceRegions(sharp, rawImage, mode)).regions;
  } catch {
    detectedFaces = [];
  }

  // Create protected mask for all face and head regions
  const isProtected = new Uint8Array(pxCount);
  for (const f of detectedFaces) {
    const padTop = Math.round(f.height * 0.4);
    const padSide = Math.round(f.width * 0.2);
    const padBottom = Math.round(f.height * 0.35);

    const x1 = Math.max(0, f.left - padSide);
    const y1 = Math.max(0, f.top - padTop);
    const x2 = Math.min(width - 1, f.left + f.width + padSide);
    const y2 = Math.min(height - 1, f.top + f.height + padBottom);

    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        isProtected[y * width + x] = 1;
      }
    }
  }

  // Estimate background from top corners and top border only
  // (Avoid sampling bottom corners where shirt, hands, or subject torso sit)
  const corner = Math.max(3, Math.min(24, Math.floor(Math.min(width, height) * 0.05)));
  let rs = 0, gs = 0, bs = 0, n = 0;
  const samplePatch = (sx: number, sy: number) => {
    for (let y = sy; y < sy + corner; y++) {
      for (let x = sx; x < sx + corner; x++) {
        const i = rgbaIndex(Math.min(width - 1, x), Math.min(height - 1, y), width);
        rs += data[i]; gs += data[i + 1]; bs += data[i + 2]; n++;
      }
    }
  };
  samplePatch(0, 0);
  samplePatch(Math.max(0, width - corner), 0);
  // Sample along the top-middle border if not in face region
  const midX = Math.floor(width / 2);
  if (!isProtected[midX]) {
    samplePatch(Math.max(0, midX - Math.floor(corner / 2)), 0);
  }

  const br = n > 0 ? rs / n : 240;
  const bg = n > 0 ? gs / n : 240;
  const bb = n > 0 ? bs / n : 240;

  const visited = new Uint8Array(pxCount);
  let bgMask = new Uint8Array(pxCount);
  const q: number[] = [];
  const seedT = 45;
  const growT = 60;

  const trySeed = (x: number, y: number) => {
    const p = pIndex(x, y, width);
    if (visited[p] || isProtected[p]) return;
    const i = p * 4;
    const d = colorDistance(data[i], data[i + 1], data[i + 2], br, bg, bb);
    if (d <= seedT) {
      visited[p] = 1;
      bgMask[p] = 1;
      q.push(p);
    }
  };

  // Seed top and side borders (skip bottom border to avoid seeding subject body)
  for (let x = 0; x < width; x++) trySeed(x, 0);
  for (let y = 0; y < Math.floor(height * 0.7); y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (q.length) {
    const p = q.pop()!;
    const x = p % width;
    const y = Math.floor(p / width);
    const neighbors = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const np = pIndex(nx, ny, width);
      if (visited[np] || isProtected[np]) continue;
      visited[np] = 1;
      const i = np * 4;
      const d = colorDistance(data[i], data[i + 1], data[i + 2], br, bg, bb);
      if (d <= growT) {
        bgMask[np] = 1;
        q.push(np);
      }
    }
  }

  // Morphology cleanup
  bgMask = new Uint8Array(closing(bgMask, width, height, 1));
  bgMask = new Uint8Array(opening(bgMask, width, height, 1));

  const fgRaw = new Uint8Array(pxCount);
  for (let p = 0; p < pxCount; p++) {
    if (!(bgMask[p] && !isProtected[p])) {
      fgRaw[p] = 1;
    }
  }

  // Retain all connected components that have significant size (>0.8% of pixels)
  // or contain protected face regions, rather than dropping the head or body.
  const visitedComp = new Uint8Array(pxCount);
  const fgMask = new Uint8Array(pxCount);
  const minCompSize = Math.max(20, Math.floor(pxCount * 0.008));

  for (let i = 0; i < pxCount; i++) {
    if (!fgRaw[i] || visitedComp[i]) continue;
    const compQ = [i];
    visitedComp[i] = 1;
    const comp: number[] = [];
    let hasProtected = false;

    while (compQ.length) {
      const p = compQ.pop()!;
      comp.push(p);
      if (isProtected[p]) hasProtected = true;
      const x = p % width;
      const y = Math.floor(p / width);
      const n2 = [
        x > 0 ? p - 1 : -1,
        x < width - 1 ? p + 1 : -1,
        y > 0 ? p - width : -1,
        y < height - 1 ? p + width : -1,
      ];
      for (const np of n2) {
        if (np >= 0 && !visitedComp[np] && fgRaw[np]) {
          visitedComp[np] = 1;
          compQ.push(np);
        }
      }
    }

    if (comp.length >= minCompSize || hasProtected) {
      for (const p of comp) {
        fgMask[p] = 1;
      }
    }
  }

  // Ensure all protected pixels are unconditionally active in fgMask
  for (let p = 0; p < pxCount; p++) {
    if (isProtected[p]) fgMask[p] = 1;
  }

  // Feather edges (~5px) for smooth cutout transitions
  const softFgMask = toSoftMaskFromBinary(fgMask, width, height, 5);
  const refined = refineStudioCutout(softFgMask, data, width, height);
  const rebuilt = rebuildBinaryMasks(softFgMask);

  return {
    image: { data: new Uint8Array(data), width, height },
    bgMask: rebuilt.bgMask,
    fgMask: rebuilt.fgMask,
    softFgMask: new Uint8Array(softFgMask),
    bgRatio: rebuilt.bgPixels / pxCount,
    engine: `face-safe-heuristic:${mode}${refined ? ':studio-clean' : ''}`,
  };
}

export async function segmentForeground(
  sharp: SharpLib,
  input: Buffer,
  mode: FaceMode = 'balanced',
): Promise<SegmentationResult> {
  try {
    const onnxResult = await segmentForegroundONNX(sharp, input, mode);
    if (onnxResult) {
      return onnxResult;
    }
  } catch (err) {
    console.warn('ONNX foreground segmentation error, falling back to heuristic:', err);
  }

  return segmentForegroundHeuristic(sharp, input, mode);
}
