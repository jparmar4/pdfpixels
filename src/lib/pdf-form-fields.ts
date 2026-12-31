import { PDFHexString, PDFName, PDFString, type PDFDocument, type PDFField } from 'pdf-lib';
import { getVisualPageSize } from '@/lib/pdf-page-rotation';

/** Where a form widget sits on the visible page, top-left origin, in points. */
export interface FieldBox { page: number; x: number; y: number; width: number; height: number }

/** Human label from the field tooltip, or a tidied version of its internal name. */
export function fieldLabel(field: PDFField): string {
  const tip = field.acroField.dict.lookup(PDFName.of('TU'));
  if (tip instanceof PDFString || tip instanceof PDFHexString) {
    const text = tip.decodeText().replace(/\s+/g, ' ').trim();
    if (text) return text.length > 140 ? `${text.slice(0, 137)}…` : text;
  }
  const name = field.getName();
  const leaf = name.split('.').pop() || name;
  const tidy = leaf.replace(/\[(\d+)\]$/, (_, n) => (n === '0' ? '' : ` ${Number(n) + 1}`)).replace(/_+/g, ' ').trim();
  return tidy || name;
}

export function createFieldLocator(pdf: PDFDocument) {
  const pages = pdf.getPages();
  const byRef = new Map<string, number>();
  pages.forEach((page, i) => {
    const annots = page.node.Annots();
    for (let k = 0; annots && k < annots.size(); k++) byRef.set(String(annots.get(k)), i);
  });
  const byPageRef = new Map(pages.map((page, i) => [String(page.ref), i]));

  return (field: PDFField): FieldBox[] => {
    const boxes: FieldBox[] = [];
    for (const widget of field.acroField.getWidgets()) {
      if (widget.hasFlag(2) || widget.hasFlag(32)) continue; // Hidden, NoView
      const ref = pdf.context.getObjectRef(widget.dict);
      const index = (ref && byRef.get(String(ref))) ?? byPageRef.get(String(widget.P()));
      if (index === undefined) continue;
      const { rotation, box } = getVisualPageSize(pages[index]);
      const r = widget.getRectangle();
      const x = Math.min(r.x, r.x + r.width) - box.x;
      const y = Math.min(r.y, r.y + r.height) - box.y;
      const w = Math.abs(r.width);
      const h = Math.abs(r.height);
      if (w < 2 || h < 2) continue;
      const [vx, vy, vw, vh] = {
        0: [x, box.height - y - h, w, h],
        90: [y, x, h, w],
        180: [box.width - x - w, y, w, h],
        270: [box.height - y - h, box.width - x - w, h, w],
      }[rotation];
      boxes.push({ page: index + 1, x: vx, y: vy, width: vw, height: vh });
    }
    return boxes;
  };
}
