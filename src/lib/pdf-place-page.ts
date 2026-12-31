import * as lib from 'pdf-lib';
import type { PDFDocument, PDFEmbeddedPage, PDFPage } from 'pdf-lib';
import { flattenAnnotations } from '@/lib/pdf-flatten';
import { getVisualPageSize } from '@/lib/pdf-page-rotation';

/** Rectangle with a bottom-left origin. */
export interface Rect { x: number; y: number; width: number; height: number }

export interface PlaceablePage {
  width: number;
  height: number;
  /** Draws a region of the visible page, centered and fitted inside `target`. */
  place: (onto: PDFPage, target: Rect, region?: Rect) => void;
}

/** Bakes form fields and annotations into page content so they survive embedding. */
export async function flattenFormsForEmbedding(pdf: PDFDocument) {
  try {
    await flattenAnnotations(pdf);
  } catch {
    // Keep going with the page content.
  }
}

/**
 * Embeds a page once and places clipped regions of it upright, honoring the
 * source crop box and /Rotate. Blank pages are allowed.
 */
export async function embedPlaceablePage(out: PDFDocument, page: PDFPage): Promise<PlaceablePage> {
  const { width, height, rotation, box } = getVisualPageSize(page);
  let embedded: PDFEmbeddedPage | null = null;
  if (page.node.Contents()) {
    embedded = await out.embedPage(page, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height });
  }
  return {
    width,
    height,
    place(onto, target, region = { x: 0, y: 0, width, height }) {
      if (!embedded || region.width <= 0 || region.height <= 0) return;
      const scale = Math.min(target.width / region.width, target.height / region.height);
      const w = region.width * scale;
      const h = region.height * scale;
      const left = target.x + (target.width - w) / 2;
      const bottom = target.y + (target.height - h) / 2;
      // Origin of the whole visible page in target space.
      const ox = left - region.x * scale;
      const oy = bottom - region.y * scale;
      const anchor = {
        0: [ox, oy],
        90: [ox, oy + height * scale],
        180: [ox + width * scale, oy + height * scale],
        270: [ox + width * scale, oy],
      }[rotation];
      onto.pushOperators(lib.pushGraphicsState(), lib.rectangle(left, bottom, w, h), lib.clip(), lib.endPath());
      onto.drawPage(embedded, { x: anchor[0], y: anchor[1], xScale: scale, yScale: scale, rotate: lib.degrees(-rotation) });
      onto.pushOperators(lib.popGraphicsState());
    },
  };
}
