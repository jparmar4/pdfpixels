import type { Metadata } from 'next';

import { DEFAULT_OG_IMAGE_URL, ensureMetaDescription } from '@/lib/seo';
import { seoConfig, siteConfig } from '@/lib/seo-config';
import { TOOL_COUNTS } from '@/lib/tools-data';

export const metadata: Metadata = {
  title: {
    default: `Free Online PDF & Image Tools - ${TOOL_COUNTS.totalPlus} Tools`,
    template: `%s | ${siteConfig.name}`,
  },
  description: ensureMetaDescription(
    `Browse ${TOOL_COUNTS.totalPlus} free online PDF and image tools: compress, merge, split, convert, resize, remove backgrounds, and OCR with zero signup.`,
  ),
  keywords: [
    ...seoConfig.primaryKeywords,
    ...seoConfig.secondaryKeywords,
    'all pdf tools',
    'online image tools list',
    'free file converter tools',
    'document preparation tools',
    'browser based pdf tools',
  ],
  alternates: {
    canonical: '/tools',
  },
  openGraph: {
    type: 'website',
    url: `${siteConfig.url}/tools`,
    siteName: siteConfig.name,
    title: `Free Online PDF & Image Tools - ${TOOL_COUNTS.totalPlus} Tools | ${siteConfig.name}`,
    description:
      'Find free tools for PDFs, images, AI enhancement, OCR, compression, conversion, and everyday upload preparation.',
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'PdfPixels free online PDF and image tools directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Free Online PDF & Image Tools - ${TOOL_COUNTS.totalPlus} Tools | ${siteConfig.name}`,
    description: 'Browse free PDF, image, AI, OCR, compression, and conversion tools on PdfPixels.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
  other: {
    'tool-count': String(TOOL_COUNTS.total),
    'tool-categories': String(TOOL_COUNTS.categories),
    'ai-tool-count': String(TOOL_COUNTS.ai),
  },
};

export default function ToolsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
