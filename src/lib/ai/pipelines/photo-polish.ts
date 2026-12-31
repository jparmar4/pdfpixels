/**
 * Adaptive one-click photo polish for the enhance, beautify and retouch tools.
 * Tone is corrected from the photo's own histogram with bounded adjustments,
 * so already good photos are only touched lightly.
 */

type Sharp = typeof import('sharp').default;
export type PolishKind = 'enhance-image' | 'beautify' | 'retouch';

interface Recipe { levels: number; lift: number; curve: number; vibrance: number; smooth: number; sharpen: number; warmth: number }

const RECIPES: Record<PolishKind, Recipe> = {
  'enhance-image': { levels: 0.75, lift: 0.6, curve: 0.1, vibrance: 0.2, smooth: 0.25, sharpen: 0.9, warmth: 0 },
  beautify: { levels: 0.4, lift: 0.7, curve: 0.04, vibrance: 0.1, smooth: 0.75, sharpen: 0.35, warmth: 0.025 },
  retouch: { levels: 0.6, lift: 0.5, curve: 0.08, vibrance: 0.14, smooth: 0.5, sharpen: 0.55, warmth: 0.01 },
};

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export async function polishPhoto(sharp: Sharp, input: Buffer, kind: PolishKind, strong: boolean): Promise<Buffer> {
  const r = RECIPES[kind];
  const k = strong ? 1 : 0.65;
  const meta = await sharp(input, { failOn: 'none' }).metadata();
  const { data, info } = await sharp(input, { failOn: 'none' }).rotate().toColorspace('srgb').ensureAlpha().raw({ depth: 'uchar' }).toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const raw = { raw: { width, height, channels: 4 as const } };
  const N = width * height;

  const hist = new Float64Array(256);
  let total = 0, sum = 0;
  const stride = Math.max(1, Math.floor(N / 250000));
  for (let p = 0; p < N; p += stride) {
    const i = p * 4;
    if (data[i + 3] < 128) continue;
    const y = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    hist[y]++; total++; sum += y;
  }
  const pct = (q: number) => { let a = 0; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= total * q) return v; } return 255; };
  const lv = r.levels * k;
  const black = total ? Math.min(40, pct(0.005)) * lv : 0;
  const white = total ? 255 - Math.min(90, 255 - pct(0.995)) * lv : 255;
  const span = Math.max(60, white - black);
  const mean = total ? clamp((sum / total - black) / span, 0.05, 0.95) : 0.5;
  // Lift dim midtones toward the middle; never darken a photo.
  const gamma = mean < 0.46 ? clamp(1 + (Math.log(0.46) / Math.log(mean) - 1) * r.lift * k, 0.6, 1) : 1;
  const bias = kind === 'beautify' ? 0.94 : 1;
  const curve = r.curve * k;
  const lut = new Float32Array(256);
  for (let v = 0; v < 256; v++) {
    let x = Math.pow(clamp((v - black) / span), gamma * (1 - (1 - bias) * k));
    x += curve * (x * x * (3 - 2 * x) - x) * 2;
    lut[v] = clamp(x) * 255;
  }

  // Edge-aware smoothing: blend toward a blurred copy only where detail is faint.
  const scale = clamp(Math.max(width, height) / 1000, 0.6, 3);
  const soft = await sharp(data, raw).blur(Math.max(0.6, 1.6 * scale)).raw().toBuffer();
  const out = Buffer.alloc(data.length);
  const smooth = r.smooth * k;
  const vib = r.vibrance * k;
  const warm = r.warmth * k;
  for (let i = 0; i < data.length; i += 4) {
    const diff = Math.abs(data[i] - soft[i]) + Math.abs(data[i + 1] - soft[i + 1]) + Math.abs(data[i + 2] - soft[i + 2]);
    const m = smooth * clamp(1 - diff / 60);
    let R = data[i] + (soft[i] - data[i]) * m;
    let G = data[i + 1] + (soft[i + 1] - data[i + 1]) * m;
    let B = data[i + 2] + (soft[i + 2] - data[i + 2]) * m;
    // Tone follows brightness so existing color casts aren't amplified.
    const y0 = 0.299 * R + 0.587 * G + 0.114 * B;
    const y = lut[Math.round(y0)];
    const gain = clamp((y + 16) / (y0 + 16), 0.8, 1.6);
    R = y + (R - y0) * gain; G = y + (G - y0) * gain; B = y + (B - y0) * gain;
    const sat = Math.min(1, (Math.max(R, G, B) - Math.min(R, G, B)) / 255);
    // Vibrance boosts muted colors more than vivid ones and spares skin.
    const skin = R > G && G > B && R - B > 20 ? 0.5 : 1;
    const s = 1 + vib * (1 - sat) * skin * 1.5;
    R = y + (R - y) * s + 255 * warm;
    G = y + (G - y) * s;
    B = y + (B - y) * s - 255 * warm;
    out[i] = clamp(R, 0, 255); out[i + 1] = clamp(G, 0, 255); out[i + 2] = clamp(B, 0, 255); out[i + 3] = data[i + 3];
  }

  let p = sharp(out, raw).sharpen({ sigma: clamp(0.9 * scale, 0.6, 2), m1: 0.2, m2: 2.4 * r.sharpen * k, x1: 2.5, y2: 8, y3: 14 });
  if (!meta.hasAlpha) p = p.removeAlpha();
  return p.png({ compressionLevel: 4 }).toBuffer();
}
