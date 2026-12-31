/**
 * Tools that keep working offline once their page has loaded, with the lazy
 * code each one needs. Only tools listed here advertise offline use.
 */
export type OfflineDep =
  | 'pdfLib' | 'pdfOps' | 'pdfText' | 'pdfLayout' | 'pdfjs' | 'clientText' | 'redact'
  | 'audit' | 'zip' | 'enhance' | 'imageMeta' | 'sample';

const OPS: OfflineDep[] = ['pdfLib', 'pdfOps', 'sample'];
const WRITE: OfflineDep[] = ['pdfLib', 'pdfText'];
const VIEW: OfflineDep[] = ['pdfLib', 'pdfjs', 'sample'];

const OFFLINE_TOOLS: Record<string, OfflineDep[]> = {
  'pdf-merge': OPS,
  'pdf-rotate': OPS,
  'pdf-split': [...OPS, 'zip'],
  'split-pdf-by-size': [...OPS, 'zip'],
  'pdf-watermark': [...OPS, 'pdfText'],
  'pdf-sign': [...OPS, 'pdfText', 'audit', 'pdfLayout', 'pdfjs'],
  'pdf-redact': [...VIEW, 'pdfLayout', 'redact'],
  'pdf-editor': [...VIEW, 'pdfLayout', 'pdfText'],
  'create-pdf-form': [...VIEW, 'pdfLayout', 'pdfText'],
  'header-footer-pdf': [...WRITE, 'pdfLayout', 'sample'],
  'organize-pdf': VIEW,
  'pdf-reorder': VIEW,
  'deskew-pdf': VIEW,
  'pdf-accessibility-checker': VIEW,
  'private-ai-pdf-contract-auditor': VIEW,
  'amazon-fba-thermal-label-converter': [...VIEW, 'pdfLayout'],
  'fill-sign-irs-w9-pdf': [...VIEW, 'pdfOps', 'audit', 'pdfLayout', 'pdfText'],
  'uscis-pdf-packet-merger': [...WRITE, 'pdfLayout', 'zip'],
  'local-folder-batch-processor': [...WRITE, 'pdfLayout', 'zip'],
  'upscale-pdf': ['pdfLib', 'pdfjs', 'enhance'],
  'pdf-reader': ['pdfjs'],
  'pdf-word-counter': ['pdfjs', 'clientText', 'sample'],
  'qbo-ofx-qfx-to-excel-csv': ['pdfOps', 'zip'],
  'resume-builder': WRITE,
  'invoice-generator': WRITE,
  'csv-to-pdf': WRITE,
  'markdown-to-pdf': WRITE,
  'scan-to-pdf': ['pdfLib'],
  'id-card-merger': ['pdfLib'],
  'qr-code-generator': ['pdfLib'],
  'split-image': ['zip', 'sample'],
  'generate-signature': ['imageMeta'],
  'resize-signature': ['imageMeta', 'sample'],
  'merge-photo-signature': ['imageMeta', 'sample'],
};

for (const id of [
  'crop', 'circle-crop', 'square-crop', 'freehand-crop', 'rotate', 'flip', 'watermark', 'add-text',
  'add-logo', 'merge-images', 'color-picker', 'photo-collage', 'blur-image', 'pixelate', 'grayscale',
  'black-white', 'sepia', 'invert', 'motion-blur', 'censor-photo', 'pixel-art', 'dpi-converter',
  'image-to-svg', 'image-to-base64', 'view-metadata', 'edit-metadata', 'remove-metadata',
  'c2pa-ai-content-credentials-checker',
]) OFFLINE_TOOLS[id] = ['sample'];

/** Dependencies to prefetch, or null when the tool needs the network. */
export function getOfflineDeps(toolId: string | undefined): OfflineDep[] | null {
  return toolId && Object.prototype.hasOwnProperty.call(OFFLINE_TOOLS, toolId) ? OFFLINE_TOOLS[toolId] : null;
}

export const OFFLINE_TOOL_IDS = Object.keys(OFFLINE_TOOLS);
