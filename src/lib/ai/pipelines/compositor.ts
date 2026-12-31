import type { BlurRegion, RGBAImage, SharpLib, SoftMask } from './types';
import { decontaminate } from '../utils/matte';

export async function applyTransparentBackground(sharp: SharpLib, image: RGBAImage, softFgMask: SoftMask) {
  const out = decontaminate(image.data, softFgMask, image.width, image.height);
  // Hidden pixels carry no information; clearing them shrinks the PNG a lot.
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) out[i] = out[i + 1] = out[i + 2] = 0;
  }
  return sharp(out, { raw: { width: image.width, height: image.height, channels: 4 } })
    .png({ compressionLevel: 6, adaptiveFiltering: true })
    .toBuffer();
}

const rawOf = (width: number, height: number) => ({ raw: { width, height, channels: 4 as const } });

/** Blurs through a downscaled copy. sharp keeps only one resize and one blur per pipeline. */
async function softBlur(sharp: SharpLib, data: Uint8Array, width: number, height: number, sigma: number): Promise<Buffer> {
  const scale = Math.min(1, Math.max(0.05, 8 / Math.max(sigma, 0.5)));
  const w = Math.max(2, Math.round(width * scale));
  const h = Math.max(2, Math.round(height * scale));
  const small = await sharp(data, rawOf(width, height)).resize(w, h, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
  const blurred = await sharp(small, rawOf(w, h)).blur(Math.max(0.3, sigma * scale)).ensureAlpha().raw().toBuffer();
  return sharp(blurred, rawOf(w, h)).resize(width, height, { fit: 'fill', kernel: 'cubic' }).ensureAlpha().raw().toBuffer();
}

/**
 * Portrait-style background blur. The subject is masked out before blurring
 * so its colors don't bleed into a halo around it.
 */
export async function applyBackgroundBlur(
  sharp: SharpLib,
  image: RGBAImage,
  softFgMask: SoftMask,
  sigma = 16,
) {
  const { width, height, data } = image;
  // Keep the look consistent across resolutions (sigma is tuned for ~1200px).
  const s = Math.max(0.5, Math.min(80, sigma)) * Math.max(0.5, Math.min(3, Math.max(width, height) / 1200));

  const weighted = new Uint8Array(data.length);
  for (let p = 0; p < softFgMask.length; p++) {
    const i = p * 4;
    weighted[i] = data[i];
    weighted[i + 1] = data[i + 1];
    weighted[i + 2] = data[i + 2];
    weighted[i + 3] = 255 - softFgMask[p];
  }
  // sharp premultiplies alpha, so transparent subject pixels carry no weight.
  const blurred = await softBlur(sharp, weighted, width, height, s);
  const fallback = await softBlur(sharp, data, width, height, s);

  const out = new Uint8Array(data.length);
  for (let p = 0; p < softFgMask.length; p++) {
    const i = p * 4;
    const t = softFgMask[p] / 255;
    const fg = t * t * (3 - 2 * t);
    const trust = Math.min(1, blurred[i + 3] / 24);
    for (let c = 0; c < 3; c++) {
      const bg = blurred[i + c] * trust + fallback[i + c] * (1 - trust);
      out[i + c] = Math.round(data[i + c] * fg + bg * (1 - fg));
    }
    out[i + 3] = data[i + 3];
  }
  return sharp(out, rawOf(width, height)).png({ compressionLevel: 6, adaptiveFiltering: true }).toBuffer();
}

/**
 * Obscures every region. `strength` is 0–1 and the effect scales with the
 * region size, so large faces are hidden as well as small ones.
 */
export async function applyRegionBlur(
  sharp: SharpLib,
  image: RGBAImage,
  regions: BlurRegion[],
  strength = 0.6,
  style: 'blur' | 'pixelate' = 'blur',
) {
  const out = Uint8Array.from(image.data);
  const k = Math.max(0, Math.min(1, strength));
  for (const r of regions) {
    const left = Math.max(0, Math.round(r.left));
    const top = Math.max(0, Math.round(r.top));
    const w = Math.min(image.width - left, Math.round(r.width));
    const h = Math.min(image.height - top, Math.round(r.height));
    if (w < 2 || h < 2) continue;
    const tile = await sharp(image.data, rawOf(image.width, image.height)).extract({ left, top, width: w, height: h }).ensureAlpha().raw().toBuffer();
    const side = Math.max(w, h);
    let covered: Buffer;
    if (style === 'pixelate') {
      const blocks = Math.round(16 - k * 10);
      const bw = Math.max(1, Math.round((blocks * w) / side));
      const bh = Math.max(1, Math.round((blocks * h) / side));
      const small = await sharp(tile, rawOf(w, h)).resize(bw, bh, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
      covered = await sharp(small, rawOf(bw, bh)).resize(w, h, { fit: 'fill', kernel: 'nearest' }).ensureAlpha().raw().toBuffer();
    } else {
      covered = await softBlur(sharp, tile, w, h, Math.max(3, side * (0.05 + k * 0.1)));
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let a = 1;
        if (style === 'blur') {
          // Feathered rounded rectangle; the core stays fully covered.
          const dx = Math.abs((x + 0.5) / w - 0.5) * 2;
          const dy = Math.abs((y + 0.5) / h - 0.5) * 2;
          const d = Math.pow(dx ** 4 + dy ** 4, 0.25);
          a = Math.max(0, Math.min(1, (1 - d) / 0.15));
        }
        const si = (y * w + x) * 4;
        const di = ((top + y) * image.width + left + x) * 4;
        for (let c = 0; c < 3; c++) out[di + c] = Math.round(covered[si + c] * a + out[di + c] * (1 - a));
      }
    }
  }
  return sharp(out, rawOf(image.width, image.height)).png().toBuffer();
}
