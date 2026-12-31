/** Limits and sizing shared by the Upscale PDF workspace and its engine. */
export type PageKind = 'scan' | 'searchable-scan' | 'digital';

export interface PageAnalysis {
  kind: PageKind;
  /** Share of the page covered by images, 0-1. */
  coverage: number;
  /** Long edge of the page in source image pixels, or 0 when unknown. */
  nativeLongEdge: number;
  hasText: boolean;
}

export interface EnhanceLimits {
  maxPages: number;
  maxPixels: number;
  maxEdge: number;
  maxOutputBytes: number;
  previewPixels: number;
}

export const ENHANCE_MAX_FILE_MB = 40;

export const DESKTOP_LIMITS: EnhanceLimits = {
  maxPages: 50,
  maxPixels: 9_000_000,
  maxEdge: 4096,
  maxOutputBytes: 150 * 1024 * 1024,
  previewPixels: 3_200_000,
};

export const MOBILE_LIMITS: EnhanceLimits = {
  maxPages: 20,
  maxPixels: 4_000_000,
  maxEdge: 2600,
  maxOutputBytes: 60 * 1024 * 1024,
  previewPixels: 1_600_000,
};

/** Default JPEG encoding. Pages over the byte budget are re-encoded at lower quality. */
export const JPEG_QUALITY = 0.8;
export const JPEG_BUDGET = 700 * 1024;
export const JPEG_FALLBACK = [0.68, 0.55];

export type OutputResolution = 'auto' | 'compact' | 'high';

/**
 * Picks the output bitmap size. Sizes are in pixels on the long edge because
 * phone scans often store arbitrary page dimensions, which makes DPI meaningless.
 * 3508 px is the long edge of A4 at 300 DPI.
 */
export function planOutputSize(
  width: number,
  height: number,
  nativeLongEdge: number,
  resolution: OutputResolution,
  limits: Pick<EnhanceLimits, 'maxPixels' | 'maxEdge'>,
) {
  const long = Math.max(width, height, 1);
  const native = nativeLongEdge > 0 ? nativeLongEdge : 2340;
  let target: number;
  if (resolution === 'compact') target = Math.min(1754, Math.max(native * 2, 1200));
  else if (resolution === 'high') target = Math.min(4096, Math.max(3508, native));
  else target = native >= 2600 ? Math.min(native, 3000) : Math.min(2600, Math.max(native * 2, 1754));

  const aspect = Math.min(width, height) / long;
  target = Math.min(target, limits.maxEdge, Math.sqrt(limits.maxPixels / Math.max(aspect, 0.01)));
  const scale = target / long;
  return {
    scale,
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    detailScale: Math.max(1, target / native),
  };
}

export function detectLimits(): { limits: EnhanceLimits; constrained: boolean } {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const constrained =
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(nav.userAgent)) ||
    window.matchMedia('(max-width: 767px)').matches;
  return { limits: constrained ? MOBILE_LIMITS : DESKTOP_LIMITS, constrained };
}
