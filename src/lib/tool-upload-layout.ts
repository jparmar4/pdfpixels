/**
 * Pure, server-safe lookup separating tools that mount the shared `<FileUpload />`
 * component (which renders the middle `300x250` `tool-rectangle` ad inline beneath
 * Upload / Paste / Sample) from custom multi-file or form-based workspaces (which
 * display that single `300x250` slot inside the Studio Dock below the workspace).
 *
 * Kept intentionally free of client-only Zustand/DOM imports so Server Components
 * (`tools/[slug]/page.tsx`, `localized-tool-page.tsx`) never pull client store
 * modules across the RSC/webpack boundary.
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
