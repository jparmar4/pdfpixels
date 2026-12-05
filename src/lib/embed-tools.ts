import { getToolById, getToolBySlug, type Tool } from '@/lib/tools-data';
import { absoluteUrl } from '@/lib/seo';

export interface EmbedToolSpec {
  /** Public embed route slug (`/embed/<embedSlug>`) */
  embedSlug: 'compress-pdf' | 'merge-pdf' | 'image-to-pdf' | 'resize-image' | 'remove-background';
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
];

const EMBED_ALIASES: Record<string, EmbedToolSpec['embedSlug']> = {
  'remove-image-background': 'remove-background',
  'compress-pdf': 'compress-pdf',
  'merge-pdf': 'merge-pdf',
  'image-to-pdf': 'image-to-pdf',
  'resize-image': 'resize-image',
  'remove-background': 'remove-background',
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
