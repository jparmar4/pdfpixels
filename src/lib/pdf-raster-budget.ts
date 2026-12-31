import type { PDFDocument } from 'pdf-lib';

/** Visible page size in PDF points (1/72 inch), after rotation. */
export type PageSizePt = { width: number; height: number };

export const DEFAULT_RASTER_DPI = 300;

export function getPageSizesPt(pdf: PDFDocument): PageSizePt[] {
  return pdf.getPages().map((page) => {
    try {
      const media = page.getMediaBox();
      const crop = page.getCropBox();
      const width = Math.abs(Math.min(crop.width, media.width)) || 612;
      const height = Math.abs(Math.min(crop.height, media.height)) || 792;
      const quarterTurn = Math.abs(page.getRotation().angle) % 180 === 90;
      return quarterTurn ? { width: height, height: width } : { width, height };
    } catch {
      return { width: 612, height: 792 };
    }
  });
}

export function pagePixels(size: PageSizePt, dpi: number): number {
  return (size.width * size.height * dpi * dpi) / (72 * 72);
}

/**
 * Highest DPI up to `requested` that keeps one page inside the pixel budget.
 * A4 and Letter pages are about 8.5 megapixels at 300 DPI, so ordinary
 * documents keep the requested resolution.
 */
export function capPageDpi(
  size: PageSizePt,
  requested: number,
  { maxPixels = 20_000_000, maxEdge = 8000 }: { maxPixels?: number; maxEdge?: number } = {},
): number {
  const area = Math.max(1, size.width * size.height);
  const edge = Math.max(1, size.width, size.height);
  const limit = Math.min(72 * Math.sqrt(maxPixels / area), (72 * maxEdge) / edge);
  return limit >= requested ? requested : Math.max(10, Math.floor(limit));
}

/**
 * One DPI for a whole-document render. Small documents keep `requested`;
 * long or oversized ones step down to fit the total pixel budget, but never
 * below `floor` unless a single page is itself oversized.
 */
export function chooseDocumentDpi(
  sizes: PageSizePt[],
  {
    requested = DEFAULT_RASTER_DPI,
    floor = 120,
    totalPixels,
    maxPixels = 20_000_000,
    maxEdge = 8000,
  }: { totalPixels: number; requested?: number; floor?: number; maxPixels?: number; maxEdge?: number },
): number {
  const area = sizes.reduce((sum, size) => sum + size.width * size.height, 0);
  const budgetDpi = area > 0 ? Math.floor(72 * Math.sqrt(totalPixels / area)) : requested;
  const dpi = Math.max(Math.min(floor, requested), Math.min(requested, budgetDpi));
  return sizes.reduce((lowest, size) => Math.min(lowest, capPageDpi(size, dpi, { maxPixels, maxEdge })), dpi);
}
