import { getToolById, getToolBySlug, type Tool } from '@/lib/tools-data';
import { absoluteUrl } from '@/lib/seo';

export interface EmbedToolSpec {
  /** Public embed route slug (`/embed/<embedSlug>`) */
  embedSlug:
    | 'compress-pdf'
    | 'merge-pdf'
    | 'split-pdf'
    | 'pdf-to-word'
    | 'pdf-to-jpg'
    | 'sign-pdf'
    | 'word-to-pdf'
    | 'compress-image'
    | 'image-to-pdf'
    | 'resize-image'
    | 'remove-background'
    | 'heic-to-jpg';
  /** Underlying workspace ID consumed by ToolPageClient */
  toolId: string;
  /** Canonical web tool path slug under `/tools/<canonicalSlug>` */
  canonicalSlug: string;
  title: string;
  shortDescription: string;
  recommendedHeight: number;
  privacyNote: string;
}

export const EMBED_TOOLS: EmbedToolSpec[] = [
  {
    embedSlug: 'compress-pdf',
    toolId: 'pdf-compress',
    canonicalSlug: 'compress-pdf',
    title: 'Compress PDF',
    shortDescription: 'Shrink PDF file size cleanly with High Quality, Recommended, or Smallest Size presets.',
    recommendedHeight: 640,
    privacyNote: '100% Private Browser & Stateless TLS Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'merge-pdf',
    toolId: 'pdf-merge',
    canonicalSlug: 'merge-pdf',
    title: 'Merge PDF',
    shortDescription: 'Combine multiple PDF documents in order directly inside browser memory with zero upload.',
    recommendedHeight: 640,
    privacyNote: '100% Private Browser Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'split-pdf',
    toolId: 'pdf-split',
    canonicalSlug: 'split-pdf',
    title: 'Split PDF',
    shortDescription: 'Extract page ranges or split PDF documents into separate files.',
    recommendedHeight: 640,
    privacyNote: '100% Private Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'pdf-to-word',
    toolId: 'pdf-to-word',
    canonicalSlug: 'pdf-to-word',
    title: 'PDF to Word',
    shortDescription: 'Convert PDF documents into editable Microsoft Word (.docx) files with reconstructed tables.',
    recommendedHeight: 640,
    privacyNote: 'Encrypted TLS Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'pdf-to-jpg',
    toolId: 'pdf-to-jpg',
    canonicalSlug: 'pdf-to-jpg',
    title: 'PDF to JPG',
    shortDescription: 'Render PDF pages into high-resolution JPG images up to 300 DPI.',
    recommendedHeight: 640,
    privacyNote: 'Encrypted TLS Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'sign-pdf',
    toolId: 'pdf-sign',
    canonicalSlug: 'sign-pdf',
    title: 'Sign PDF',
    shortDescription: 'Draw, type, or upload an electronic signature onto any PDF page.',
    recommendedHeight: 680,
    privacyNote: 'Encrypted TLS Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'word-to-pdf',
    toolId: 'word-to-pdf',
    canonicalSlug: 'word-to-pdf',
    title: 'Word to PDF',
    shortDescription: 'Convert DOC and DOCX Word documents into layout-preserved PDFs.',
    recommendedHeight: 640,
    privacyNote: 'Encrypted TLS Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'compress-image',
    toolId: 'compress',
    canonicalSlug: 'compress-image',
    title: 'Compress Image',
    shortDescription: 'Shrink JPG, PNG, WebP, and AVIF images with exact target-KB or quality sliders.',
    recommendedHeight: 660,
    privacyNote: 'Fast Private Image Optimization · Powered by PdfPixels',
  },
  {
    embedSlug: 'image-to-pdf',
    toolId: 'image-to-pdf',
    canonicalSlug: 'image-to-pdf',
    title: 'Image to PDF',
    shortDescription: 'Turn JPG, PNG, WebP, or HEIC images into a single clean PDF document.',
    recommendedHeight: 650,
    privacyNote: '100% Private Browser Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'resize-image',
    toolId: 'resize',
    canonicalSlug: 'resize-image',
    title: 'Resize Image',
    shortDescription: 'Resize images by pixels, cm, inches, percentage, or social presets.',
    recommendedHeight: 680,
    privacyNote: '100% Private Browser Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'remove-background',
    toolId: 'remove-background',
    canonicalSlug: 'remove-image-background',
    title: 'Remove Background',
    shortDescription: 'Remove image backgrounds automatically to export crisp transparent PNGs.',
    recommendedHeight: 640,
    privacyNote: '100% Private Browser & Ephemeral Processing · Powered by PdfPixels',
  },
  {
    embedSlug: 'heic-to-jpg',
    toolId: 'heic-to-jpg',
    canonicalSlug: 'heic-to-jpg',
    title: 'HEIC to JPG',
    shortDescription: 'Convert Apple iPhone HEIC photos to universal JPEG files.',
    recommendedHeight: 620,
    privacyNote: '100% Private Processing · Powered by PdfPixels',
  },
];

const EMBED_ALIASES: Record<string, EmbedToolSpec['embedSlug']> = {
  'remove-image-background': 'remove-background',
  'compress-pdf': 'compress-pdf',
  'merge-pdf': 'merge-pdf',
  'split-pdf': 'split-pdf',
  'pdf-to-word': 'pdf-to-word',
  'pdf-to-jpg': 'pdf-to-jpg',
  'sign-pdf': 'sign-pdf',
  'word-to-pdf': 'word-to-pdf',
  'compress-image': 'compress-image',
  'image-to-pdf': 'image-to-pdf',
  'resize-image': 'resize-image',
  'remove-background': 'remove-background',
  'heic-to-jpg': 'heic-to-jpg',
};

export function resolveEmbedToolSpec(rawSlug: string): {
  spec: EmbedToolSpec;
  tool: Tool;
  canonicalToolUrl: string;
} | null {
  const normalized = rawSlug.trim().toLowerCase();
  const targetSlug = EMBED_ALIASES[normalized];
  if (!targetSlug) return null;

  const spec = EMBED_TOOLS.find((item) => item.embedSlug === targetSlug);
  if (!spec) return null;

  const tool = getToolBySlug(spec.canonicalSlug) ?? getToolById(spec.toolId);
  if (!tool) return null;

  return {
    spec,
    tool,
    canonicalToolUrl: absoluteUrl(`/tools/${spec.canonicalSlug}`),
  };
}
