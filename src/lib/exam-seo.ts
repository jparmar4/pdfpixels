import type { ExamSpecBase, IndianExamPreset } from '@/lib/indian-exams-data';
import { examKb as kb, examPixels } from '@/lib/exam-spec';
import { META_DESCRIPTION_MAX, ensureMetaDescription } from '@/lib/seo';

const cm = (w: number, h: number) => `${(w / 10).toFixed(1)}x${(h / 10).toFixed(1)} cm`;

/** The resizer outputs the pixel size when one is set, so lead with it if the two shapes disagree. */
function size(spec: ExamSpecBase, dpi: number, detailed: boolean): string {
  const metric = cm(spec.widthMm, spec.heightMm);
  if (spec.sizeBasis === 'preset') return '';
  // When the notice gives a range, the chosen pixel size is ours, so leave it out.
  if (spec.sizeNote && /between|350-500|at least/i.test(spec.sizeNote)) return '';
  if (spec.sizeNote && !spec.sizeBasis) return metric;
  if (spec.sizeBasis === 'px') {
    const { width, height } = examPixels(spec, dpi);
    return `${width}x${height} px`;
  }
  if (!spec.widthPx || !spec.heightPx) return metric;
  const pixels = `${spec.widthPx}x${spec.heightPx} px`;
  const mismatch = Math.abs(spec.widthPx / spec.heightPx / (spec.widthMm / spec.heightMm) - 1) > 0.08;
  if (mismatch) return pixels;
  return detailed ? `${metric} / ${pixels}` : metric;
}

const spec = (s: ExamSpecBase, dpi: number, detailed: boolean) => [size(s, dpi, detailed), kb(s)].filter(Boolean).join(', ');

export function buildExamSeo(exam: IndianExamPreset): { title: string; description: string } {
  const { photoSpec: photo, signatureSpec: signature, shortName } = exam;
  const named = /\b(photo|signature)\b/i.test(shortName);
  const fit = (options: string[]) =>
    ensureMetaDescription(
      options.find((option) => option.length <= META_DESCRIPTION_MAX - 15) ?? options[options.length - 1],
      'Free JPG resizer, no signup.',
    );

  if (photo.noUpload === 'live' && signature) {
    return {
      title: `${shortName} Signature Size Resizer & Photo Rules`,
      description: fit([
        `Resize your ${shortName} signature to ${spec(signature, photo.dpi, true)}. The photo is captured live in the application form.`,
        `${shortName} signature: ${spec(signature, photo.dpi, false)}. The photo is captured live in the form.`,
      ]),
    };
  }
  if (photo.noUpload === 'print' && signature) {
    return {
      title: `${shortName} Photo Size Maker`,
      description: fit([
        `Crop a 4x6 inch ${shortName} photo for printing. The online form takes a passport photo; signature ${kb(signature)}.`,
      ]),
    };
  }

  const title = signature
    ? `${shortName} Photo & Signature Size Resizer`
    : `${named ? shortName : `${shortName} Photo`} Size Resizer`;

  const nameDate = photo.requiresNameAndDate ? ' with name and date' : '';
  const sig = signature ? ` Signature: ${spec(signature, photo.dpi, false)}.` : '';
  const label = named ? shortName : `${shortName} photo`;
  const short = spec(photo, photo.dpi, false);

  // Most detailed wording first; fall back to shorter ones that still fit whole.
  return {
    title,
    description: fit([
      `Resize your ${label} to ${spec(photo, photo.dpi, true)}${nameDate}.${sig}`,
      `Resize ${label} to ${short}${nameDate}.${sig}`,
      `${label}: ${short}${nameDate}.${sig}`,
      `Resize ${label} to ${short}.${sig}`,
    ]),
  };
}
