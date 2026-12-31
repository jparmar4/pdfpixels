/**
 * Pure, server-safe lookup of tools that use a custom upload workspace instead of
 * the shared `<FileUpload />`. Display ads stay below the finished workspace so
 * they are separated from Upload, Paste, Sample, and Download controls.
 *
 * Kept intentionally free of client-only Zustand/DOM imports so Server Components
 * never pull client store modules across the RSC/webpack boundary.
 */
const CUSTOM_UPLOAD_TOOL_IDS = new Set([
  'pdf-merge',
  'pdf-split',
  'split-pdf-by-size',
  'image-to-pdf',
  'tiff-to-pdf',
  'invoice-generator',
  'scan-to-pdf',
  'resume-builder',
  'qbo-ofx-qfx-to-excel-csv',
  'uscis-pdf-packet-merger',
  'fill-sign-irs-w9-pdf',
  'local-folder-batch-processor',
  'compare-pdf',
  'heic-to-pdf',
  'organize-pdf',
  'pdf-reorder',
  'pdf-reader',
  'text-to-pdf',
  'markdown-to-pdf',
  'html-to-pdf',
  'id-card-merger',
  'png-to-ico',
  'image-to-base64',
  'qr-code-generator',
  'photo-collage',
  'indian-exam-bundle',
]);

/** Returns true when a tool workspace mounts `<FileUpload />` with its inline `300x250` slot. */
export function hasInlineFileUploadAd(toolId: string): boolean {
  return !CUSTOM_UPLOAD_TOOL_IDS.has(toolId);
}
