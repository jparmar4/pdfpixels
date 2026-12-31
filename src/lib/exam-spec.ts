import type { ExamSpecBase, IndianExamPreset } from '@/lib/indian-exams-data';

export const EXAM_SPECS_CHECKED = 'December 31, 2026';

const cm = (mm: number) => (mm / 10).toFixed(1);

export function examPixels(spec: ExamSpecBase, dpi: number) {
  return {
    width: spec.widthPx || Math.round((spec.widthMm / 25.4) * dpi),
    height: spec.heightPx || Math.round((spec.heightMm / 25.4) * dpi),
  };
}

export function examKb(spec: ExamSpecBase): string {
  return spec.minKb ? `${spec.minKb}-${spec.maxKb} KB` : `under ${spec.maxKb} KB`;
}

/** Short size label. Pixel-based and tool-chosen sizes never show a made-up cm figure. */
export function examSize(spec: ExamSpecBase, dpi: number): string {
  if (spec.sizeBasis) {
    const { width, height } = examPixels(spec, dpi);
    return `${width}x${height} px`;
  }
  return `${cm(spec.widthMm)}x${cm(spec.heightMm)} cm`;
}

/** Full dimensions line for the spec list. */
export function examSizeDetail(spec: ExamSpecBase, dpi: number): string {
  const { width, height } = examPixels(spec, dpi);
  const output = `${width}x${height} px`;
  if (spec.sizeNote) return `${spec.sizeNote}. This tool outputs ${output}`;
  if (spec.sizeBasis === 'preset') return `Not fixed in the official notice. This tool outputs ${output}`;
  if (spec.sizeBasis === 'px') return output;
  return `${cm(spec.widthMm)} cm width x ${cm(spec.heightMm)} cm height (${output} at ${dpi} DPI)`;
}

/** One-line summary used in listings. */
export function examSummary(exam: IndianExamPreset): { size: string; kb: string } {
  const { photoSpec: photo, signatureSpec: signature } = exam;
  if (photo.noUpload === 'live' && signature) {
    return { size: `Signature ${examSize(signature, photo.dpi)}`, kb: examKb(signature) };
  }
  if (photo.noUpload === 'print') return { size: examSize(photo, photo.dpi), kb: 'Print only' };
  return { size: examSize(photo, photo.dpi), kb: examKb(photo) };
}
