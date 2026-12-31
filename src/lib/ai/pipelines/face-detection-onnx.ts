import fs from 'fs';
import path from 'path';
import type { FaceDetectionResult, RGBAImage, SharpLib } from './types';
import { ortSessionOptions } from './ort-options';

export type FaceOnnxMode = 'balanced' | 'high' | 'privacy-max';
type OrthoBox = { x1: number; y1: number; x2: number; y2: number; score: number };

type OrtTensorLike = { data?: Float32Array; dims?: number[] };

/** Bound model load + single inference so a stalled runtime fails fast. */
const ONNX_SESSION_TIMEOUT_MS = 20_000;
const ONNX_RUN_TIMEOUT_MS = 15_000;

type CachedFaceSession = { session: any; inputName: string };
const faceSessionCache = new Map<string, CachedFaceSession>();
const faceSessionInflight = new Map<string, Promise<CachedFaceSession>>();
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

async function getFaceSession(ort: any, modelPath: string, modelType: string): Promise<CachedFaceSession> {
  const cacheKey = `${modelPath}::${modelType}`;
  const cached = faceSessionCache.get(cacheKey);
  if (cached) return cached;
  const pending = faceSessionInflight.get(cacheKey);
  if (pending) return pending;

  const created = (async () => {
    try {
      const session = await withTimeout<any>(
        ort.InferenceSession.create(modelPath, ortSessionOptions(1)) as Promise<any>,
        ONNX_SESSION_TIMEOUT_MS,
        'Face-detection model loading timed out.',
      );
      const entry = { session, inputName: session.inputNames[0] };
      faceSessionCache.set(cacheKey, entry);
      return entry;
    } finally {
      faceSessionInflight.delete(cacheKey);
    }
  })();
  faceSessionInflight.set(cacheKey, created);
  return created;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function iou(a: OrthoBox, b: OrthoBox): number {
  const xA = Math.max(a.x1, b.x1);
  const yA = Math.max(a.y1, b.y1);
  const xB = Math.min(a.x2, b.x2);
  const yB = Math.min(a.y2, b.y2);
  const inter = Math.max(0, xB - xA + 1) * Math.max(0, yB - yA + 1);
  const areaA = (a.x2 - a.x1 + 1) * (a.y2 - a.y1 + 1);
  const areaB = (b.x2 - b.x1 + 1) * (b.y2 - b.y1 + 1);
  return inter / Math.max(1, areaA + areaB - inter);
}

type View = { left: number; top: number; width: number; height: number; zoom?: number };

/**
 * ONNX face detection with the bundled UltraFace model.
 * Returns null only when the model is unavailable; an empty region list means
 * the model ran and found no faces.
 *
 * Optional env: FACE_ONNX_MODEL_PATH, FACE_ONNX_MODEL_TYPE=ultraface|generic
 */
export async function detectFaceRegionsONNX(
  sharp: SharpLib,
  image: RGBAImage,
  mode: FaceOnnxMode = 'balanced',
  expectedFaces?: number | null,
  tight = false,
  /** Full-frame passes only; skips the tiles that find small faces. */
  quick = false,
): Promise<FaceDetectionResult | null> {
  const configuredPath = process.env.FACE_ONNX_MODEL_PATH;
  const useConfigured = Boolean(configuredPath && fs.existsSync(configuredPath));
  const bundledPath = path.resolve(process.cwd(), 'models', 'face', 'ultraface-rfb-320.onnx');
  const modelPath = useConfigured ? configuredPath : fs.existsSync(bundledPath) ? bundledPath : undefined;
  if (!modelPath) return null;

  try {
    const ort = await loadOrtModule();
    const modelType = useConfigured ? (process.env.FACE_ONNX_MODEL_TYPE || 'ultraface').toLowerCase() : 'ultraface';
    const inputW = modelType === 'ultraface' ? 320 : (mode === 'privacy-max' ? 640 : 512);
    const inputH = modelType === 'ultraface' ? 240 : (mode === 'privacy-max' ? 640 : 512);
    const { session, inputName } = await getFaceSession(ort, modelPath, modelType);
    const raw = { raw: { width: image.width, height: image.height, channels: 4 as const } };

    const detect = async (view: View, threshold: number): Promise<OrthoBox[]> => {
      // Letterbox so faces keep their proportions.
      const scale = Math.min(inputW / view.width, inputH / view.height) * (view.zoom ?? 1);
      const w = Math.max(1, Math.round(view.width * scale));
      const h = Math.max(1, Math.round(view.height * scale));
      const ox = Math.floor((inputW - w) / 2);
      const oy = Math.floor((inputH - h) / 2);
      const pixels = await sharp(image.data, raw)
        .extract({ left: view.left, top: view.top, width: view.width, height: view.height })
        .resize(w, h, { fit: 'fill' })
        .removeAlpha()
        .raw()
        .toBuffer();
      const size = inputW * inputH;
      const chw = new Float32Array(3 * size);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const si = (y * w + x) * 3;
          const di = (y + oy) * inputW + x + ox;
          for (let c = 0; c < 3; c++) {
            const v = pixels[si + c];
            chw[c * size + di] = modelType === 'ultraface' ? (v - 127) / 128 : v / 255;
          }
        }
      }
      const out = await withTimeout<Record<string, unknown>>(
        session.run({ [inputName]: new ort.Tensor('float32', chw, [1, 3, inputH, inputW]) }) as Promise<Record<string, unknown>>,
        ONNX_RUN_TIMEOUT_MS,
        'Face detection timed out.',
      );
      const boxes: OrthoBox[] = [];
      for (const b of decodeFaceOutputs(out, inputW, inputH, threshold)) {
        // Drop faces cut by an inner tile edge; a neighbouring view has them whole.
        const edge = 3;
        if ((view.left > 0 && b.x1 - ox < edge) || (view.top > 0 && b.y1 - oy < edge)
          || (view.left + view.width < image.width && ox + w - b.x2 < edge)
          || (view.top + view.height < image.height && oy + h - b.y2 < edge)) continue;
        boxes.push({
          x1: clamp(view.left + (b.x1 - ox) / scale, 0, image.width - 1),
          y1: clamp(view.top + (b.y1 - oy) / scale, 0, image.height - 1),
          x2: clamp(view.left + (b.x2 - ox) / scale, 0, image.width - 1),
          y2: clamp(view.top + (b.y2 - oy) / scale, 0, image.height - 1),
          score: b.score,
        });
      }
      return boxes;
    };

    const full: View = { left: 0, top: 0, width: image.width, height: image.height };
    const threshold = mode === 'privacy-max' ? 0.6 : mode === 'high' ? 0.7 : 0.8;
    const floor = expectedFaces ? 0.4 : threshold;
    const found = [...await detect(full, floor), ...await detect({ ...full, zoom: 0.6 }, floor)];

    // Overlapping tiles recover small faces in group photos.
    if (!quick && Math.max(image.width, image.height) > 480) {
      const tileH = Math.round(Math.min(image.height, image.width * 0.75) * 0.6);
      const tileW = Math.min(image.width, Math.round((tileH * 4) / 3));
      const cols = Math.min(4, Math.ceil((image.width - tileW) / (tileW * 0.7)) + 1);
      const rows = Math.min(4, Math.ceil((image.height - tileH) / (tileH * 0.7)) + 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          found.push(...await detect({
            left: cols > 1 ? Math.round(((image.width - tileW) * c) / (cols - 1)) : 0,
            top: rows > 1 ? Math.round(((image.height - tileH) * r) / (rows - 1)) : 0,
            width: tileW,
            height: tileH,
          }, Math.max(floor, expectedFaces ? floor : 0.85)));
        }
      }
    }

    let picked = nonMaxSuppression(found.filter((b) => b.x2 - b.x1 > 4 && b.y2 - b.y1 > 4), 0.35);
    if (expectedFaces) {
      const sure = picked.filter((b) => b.score >= threshold).length;
      picked = picked.slice(0, Math.max(sure, expectedFaces));
    }
    picked = picked.slice(0, 40);

    const pad = tight ? 0 : mode === 'privacy-max' ? 0.3 : mode === 'high' ? 0.2 : 0.12;
    const regions = picked.map((b) => {
      const w = b.x2 - b.x1;
      const h = b.y2 - b.y1;
      const left = Math.round(clamp(b.x1 - w * pad, 0, image.width - 1));
      const top = Math.round(clamp(b.y1 - h * (tight ? 0 : pad + 0.12), 0, image.height - 1));
      const right = Math.round(clamp(b.x2 + w * pad, 0, image.width));
      const bottom = Math.round(clamp(b.y2 + h * pad, 0, image.height));
      return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
    });
    return { regions, engine: `onnx-face-v3:${modelType}` };
  } catch (error) {
    console.warn('Face detection model failed:', error);
    return null;
  }
}

function nonMaxSuppression(boxes: OrthoBox[], iouThreshold: number): OrthoBox[] {
  const picked: OrthoBox[] = [];
  for (const b of [...boxes].sort((a, c) => c.score - a.score)) {
    const cx = (b.x1 + b.x2) / 2;
    const cy = (b.y1 + b.y2) / 2;
    const dup = picked.some((k) => iou(k, b) > iouThreshold || (cx > k.x1 && cx < k.x2 && cy > k.y1 && cy < k.y2));
    if (!dup) picked.push(b);
  }
  return picked;
}

/** Decodes boxes into model input pixels. */
function decodeFaceOutputs(outputs: Record<string, unknown>, inW: number, inH: number, threshold: number): OrthoBox[] {
  const vals = Object.values(outputs) as OrtTensorLike[];
  const last = (v: OrtTensorLike) => v.dims?.[v.dims.length - 1];
  const boxOut = vals.find((v) => v.data && last(v) === 4);
  const scoreOut = vals.find((v) => v.data && (last(v) === 1 || last(v) === 2));
  if (!boxOut?.data || !scoreOut?.data) return [];
  const stride = last(scoreOut)!;
  const n = Math.min(boxOut.data.length / 4, scoreOut.data.length / stride);
  const out: OrthoBox[] = [];
  for (let i = 0; i < n; i++) {
    const score = scoreOut.data[i * stride + stride - 1];
    if (score < threshold) continue;
    let [x1, y1, x2, y2] = [0, 1, 2, 3].map((k) => boxOut.data![i * 4 + k]);
    if (Math.max(x2, y2) <= 2) {
      x1 *= inW; x2 *= inW; y1 *= inH; y2 *= inH;
    }
    if (x2 > x1 && y2 > y1) out.push({ x1, y1, x2, y2, score });
  }
  return out;
}
