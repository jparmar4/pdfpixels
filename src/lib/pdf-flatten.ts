import {
  PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, PDFTextField, PDFDropdown, PDFOptionList,
  concatTransformationMatrix, drawObject, popGraphicsState, pushGraphicsState,
  type PDFDocument, type PDFFont, type PDFObject,
} from 'pdf-lib';

const N = (s: string) => PDFName.of(s);
const KEEP = new Set(['Link', 'Popup', 'FileAttachment', 'Screen', 'RichMedia', 'Movie', 'Sound', '3D']);

function numbers(o: PDFObject | undefined, len: number): number[] | null {
  if (!(o instanceof PDFArray) || o.size() < len) return null;
  const out: number[] = [];
  for (let i = 0; i < len; i++) {
    const v = o.lookup(i);
    if (!(v instanceof PDFNumber)) return null;
    out.push(v.asNumber());
  }
  return out;
}

/**
 * Burns form widgets and markup annotations into page content following the
 * PDF appearance algorithm (ISO 32000 12.5.5). Links stay interactive.
 */
export async function flattenAnnotations(pdf: PDFDocument, fontFor?: (values: string[]) => Promise<PDFFont | null>) {
  const ctx = pdf.context;
  let fields = 0;
  let annotations = 0;

  const acro = pdf.catalog.lookup(N('AcroForm'));
  if (acro instanceof PDFDict) {
    const form = pdf.getForm();
    const all = form.getFields();
    fields = all.length;
    const needsAll = acro.lookup(N('NeedAppearances'))?.toString() === 'true';
    for (const f of all) {
      try {
        if (!needsAll && !f.needsAppearancesUpdate()) continue;
        const values = f instanceof PDFTextField ? [f.getText() ?? ''] : f instanceof PDFDropdown || f instanceof PDFOptionList ? f.getSelected() : [];
        f.defaultUpdateAppearances((values.length ? await fontFor?.(values) : null) ?? form.getDefaultFont());
      } catch { /* keep the stored appearance */ }
    }
  }

  for (const page of pdf.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    const kept: PDFObject[] = [];
    for (let i = 0; i < annots.size(); i++) {
      const entry = annots.get(i);
      const annot = ctx.lookup(entry);
      if (!(annot instanceof PDFDict)) continue;
      const sub = annot.lookup(N('Subtype'));
      const subtype = sub instanceof PDFName ? sub.decodeText() : '';
      if (KEEP.has(subtype)) { kept.push(entry); continue; }
      const isWidget = subtype === 'Widget';
      const flagsObj = annot.lookup(N('F'));
      const flags = flagsObj instanceof PDFNumber ? flagsObj.asNumber() : 0;
      const hidden = (flags & 2) !== 0 || (flags & 32) !== 0;

      const ap = annot.lookup(N('AP'));
      let ref: PDFObject | undefined = ap instanceof PDFDict ? ap.get(N('N')) : undefined;
      let stream = ref ? ctx.lookup(ref) : undefined;
      if (stream instanceof PDFDict) {
        const state = annot.lookup(N('AS'));
        ref = state instanceof PDFName ? stream.get(state) : undefined;
        stream = ref ? ctx.lookup(ref) : undefined;
      }

      if (!hidden && stream instanceof PDFStream) {
        const rect = numbers(annot.lookup(N('Rect')), 4);
        const bbox = numbers(stream.dict.lookup(N('BBox')), 4);
        if (rect && bbox) {
          const [a, b, c, d, e, f] = numbers(stream.dict.lookup(N('Matrix')), 6) ?? [1, 0, 0, 1, 0, 0];
          const xs: number[] = [];
          const ys: number[] = [];
          for (const [x, y] of [[bbox[0], bbox[1]], [bbox[2], bbox[1]], [bbox[0], bbox[3]], [bbox[2], bbox[3]]]) {
            xs.push(a * x + c * y + e);
            ys.push(b * x + d * y + f);
          }
          const minX = Math.min(...xs), minY = Math.min(...ys);
          const bw = Math.max(...xs) - minX, bh = Math.max(...ys) - minY;
          const rx = Math.min(rect[0], rect[2]), ry = Math.min(rect[1], rect[3]);
          const rw = Math.abs(rect[2] - rect[0]), rh = Math.abs(rect[3] - rect[1]);
          if (bw > 0 && bh > 0 && rw > 0 && rh > 0) {
            stream.dict.set(N('Type'), N('XObject'));
            stream.dict.set(N('Subtype'), N('Form'));
            const xRef = ref instanceof PDFRef ? ref : ctx.register(stream as PDFRawStream);
            const key = page.node.newXObject('Flat', xRef);
            const sx = rw / bw, sy = rh / bh;
            page.pushOperators(pushGraphicsState(), concatTransformationMatrix(sx, 0, 0, sy, rx - minX * sx, ry - minY * sy), drawObject(key), popGraphicsState());
            if (!isWidget) annotations++;
          }
        }
      } else if (!isWidget && !hidden) {
        // No drawable appearance: leave the annotation in place.
        kept.push(entry);
      }
    }
    // Drop popups whose parent was flattened.
    const remaining = new Set(kept.map((k) => k.toString()));
    const final = kept.filter((k) => {
      const d = ctx.lookup(k);
      if (!(d instanceof PDFDict) || d.lookup(N('Subtype'))?.toString() !== '/Popup') return true;
      const parent = d.get(N('Parent'));
      return !parent || remaining.has(parent.toString());
    });
    page.node.set(N('Annots'), ctx.obj(final));
  }
  if (acro) pdf.catalog.delete(N('AcroForm'));
  return { fields, annotations };
}
