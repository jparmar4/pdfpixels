import type { PDFPage } from 'pdf-lib';

export type NormalizedRotation = 0 | 90 | 180 | 270;

export interface PdfPageBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function normalizePageRotation(angle: number): NormalizedRotation {
  const normalized = ((Math.round(angle / 90) * 90) % 360 + 360) % 360;
  if (normalized === 90 || normalized === 180 || normalized === 270) {
    return normalized;
  }
  return 0;
}

export function getPageBox(page: PDFPage): PdfPageBox {
  const fallback = page.getSize();
  try {
    const crop = page.getCropBox();
    if (crop && crop.width > 0 && crop.height > 0) {
      return {
        x: crop.x,
        y: crop.y,
        width: crop.width,
        height: crop.height,
      };
    }
  } catch {
    // Fall back to MediaBox size
  }
  return { x: 0, y: 0, width: fallback.width, height: fallback.height };
}

/**
 * Returns the page's visible (post-/Rotate) width and height, matching
 * pdf.js `page.getViewport({ scale: 1 })`.
 */
export function getVisualPageSize(page: PDFPage): {
  width: number;
  height: number;
  rotation: NormalizedRotation;
  box: PdfPageBox;
} {
  const box = getPageBox(page);
  const rotation = normalizePageRotation(page.getRotation().angle);
  const swapped = rotation === 90 || rotation === 270;
  return {
    width: swapped ? box.height : box.width,
    height: swapped ? box.width : box.height,
    rotation,
    box,
  };
}

/**
 * Maps a point `(vx, vy)` in top-left visual viewer coordinates (where `vx`
 * grows rightwards in `[0, visualWidth]` and `vy` grows downwards in
 * `[0, visualHeight]`) to raw PDF user-space coordinates `(x, y)` plus the
 * counter-clockwise `baseAngle` needed for upright `drawText` / `drawImage`.
 */
export function visualPointToPdf(
  page: PDFPage,
  vx: number,
  vy: number,
): { x: number; y: number; baseAngle: NormalizedRotation } {
  const { rotation, box } = getVisualPageSize(page);
  switch (rotation) {
    case 90:
      return { x: box.x + vy, y: box.y + vx, baseAngle: 90 };
    case 180:
      return { x: box.x + box.width - vx, y: box.y + vy, baseAngle: 180 };
    case 270:
      return { x: box.x + box.width - vy, y: box.y + box.height - vx, baseAngle: 270 };
    default:
      return { x: box.x + vx, y: box.y + box.height - vy, baseAngle: 0 };
  }
}

/**
 * Maps a visual top-left box `(vx, vy, width, height)` to the raw PDF anchor
 * `(x, y)` (visual bottom-left corner) and `baseAngle` for `page.drawImage`
 * or `page.drawText`.
 */
export function visualBoxToPdf(
  page: PDFPage,
  vx: number,
  vy: number,
  _width: number,
  height: number,
): { x: number; y: number; baseAngle: NormalizedRotation } {
  return visualPointToPdf(page, vx, vy + height);
}
