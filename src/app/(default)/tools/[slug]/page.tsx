import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowRight, BookOpen, ChevronRight, GitCompareArrows, Layers3, LayoutTemplate, type LucideIcon } from 'lucide-react';
import { ToolContentSection } from '@/components/layout/tool-content-section';
import { ToolGeoSection } from '@/components/seo/tool-geo-section';
import { ToolPageClient } from '@/components/layout/tool-page-client';
import { getToolMeta } from '@/lib/tools-data';
import { AdUnit } from '@/components/ads/ad-unit';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { comparisonPages } from '@/lib/comparisons';
import { normalizeDisplayText } from '@/lib/display-text';
import { siteConfig } from '@/lib/seo-config';
import { absoluteUrl, buildSerpTitle, dedupeKeywords, organizationId, websiteId, SITE_CONTENT_UPDATED, ADSENSE_REVIEW_MODE } from '@/lib/seo';
import { toolLanguageAlternates } from '@/lib/localized-tools';
import { toolContentMap } from '@/lib/tool-content-data';
import { buildToolSeoMetadata } from '@/lib/tool-seo';
import { buildToolGeoData, resolveToolContent } from '@/lib/tool-geo';
import { getPostsForTool } from '@/config/blog';
import { allTools, getToolBySlug, getToolById, toolCategories, type Tool } from '@/lib/tools-data';
import { resolveEmbedToolSpec } from '@/lib/embed-tools';
import { ToolEmbedSnippet } from '@/components/embed/tool-embed-snippet';
import { getToolRatingSummary, MIN_RATINGS_FOR_SCHEMA, type ToolRatingSummary } from '@/lib/tool-ratings';
import { useCasePages } from '@/lib/use-cases';
import { getInternalLinks, getPdfHandoff } from '@/lib/internal-links';
import { NOINDEX_PAGES } from '@/lib/consolidated-pages';

const TOOL_SLUG_ALIASES: Record<string, string> = {
  'jpg-to-pdf': 'image-to-pdf',
  'jpeg-to-pdf': 'image-to-pdf',
  'png-to-pdf': 'image-to-pdf',
  'webp-to-pdf': 'image-to-pdf',
  'png-to-jpg': 'png-to-jpeg',
  'jpg-to-png': 'jpeg-to-png',
  'pdf-to-doc': 'pdf-to-word',
  'pdf-to-docx': 'pdf-to-word',
  'docx-to-pdf': 'word-to-pdf',
  'pdf-to-xlsx': 'pdf-to-excel',
  'watermark-pdf': 'add-watermark-pdf',
  'bank-statement-pdf-to-excel': 'bank-statement-to-excel',
  'redact-pdf-online': 'redact-pdf',
  'pdf-redact-online': 'redact-pdf',
  'bates-numbering': 'bates-numbering-pdf',
  'legal-bates-numbering': 'bates-numbering-pdf',
  'ecommerce-shipping-label-cropper': 'shipping-label-cropper',
  'flipkart-label-cropper': 'shipping-label-cropper',
  'meesho-label-cropper': 'shipping-label-cropper',
  'combine-pdf': 'merge-pdf',
  'combine-pdf-files': 'merge-pdf',
  'merge-pdf-files': 'merge-pdf',
  'reduce-pdf-size': 'compress-pdf',
  'shrink-pdf': 'compress-pdf',
  'pdf-compressor': 'compress-pdf',
  'compress-pdf-online': 'compress-pdf',
  'compress-pdf-to-1mb': 'compress-pdf-under-1mb',
  'compress-pdf-under-2mb': 'compress-pdf-to-2mb',
  'compress-pdf-under-5mb': 'compress-pdf-to-5mb',
  'pdf-merger': 'merge-pdf',
  'pdf-splitter': 'split-pdf',
  'remove-pdf-pages': 'delete-pdf-pages',
  'clean-scanned-pdf': 'deskew-pdf',
  'pdf-upscaler': 'upscale-pdf',
  'upscale-pdf-online': 'upscale-pdf',
  'add-header-footer-pdf': 'header-footer-pdf',
  'pdf-to-powerpoint': 'pdf-to-pptx',
  'ppt-to-pdf': 'powerpoint-to-pdf',
  'pptx-to-pdf': 'powerpoint-to-pdf',
  'doc-to-pdf': 'word-to-pdf',
  'xls-to-pdf': 'excel-to-pdf',
  'xlsx-to-pdf': 'excel-to-pdf',
  'remove-background': 'remove-image-background',
  'background-remover': 'remove-image-background',
  'passport-photo-maker': 'passport-size-photo',
  'md-to-pdf': 'markdown-to-pdf',
  'pdf-to-md': 'pdf-to-markdown',
  'pdf-to-htm': 'pdf-to-html',
  'convert-pdf-to-html': 'pdf-to-html',
  'pdf-summarizer': 'summarize-pdf',
  'url-to-pdf': 'html-to-pdf',
  'webpage-to-pdf': 'html-to-pdf',
  'pdf-form-creator': 'create-pdf-form',
  'id-card-merger': 'id-card-front-back-merger',
  'combine-id-card-front-and-back': 'id-card-front-back-merger',
  'png-to-svg': 'image-to-svg',
  'jpg-to-svg': 'image-to-svg',
  'qr-generator': 'qr-code-generator',
};

function WorkspaceLoading({ tool, containerClass = 'container mx-auto px-4 lg:px-8' }: { tool: Tool; containerClass?: string }) {
  const cleanName = normalizeDisplayText(tool.name);
  const cleanDescription = normalizeDisplayText(tool.description);
  const Icon = tool.icon;
  const processingMeta = tool.slug === 'image-to-text'
    ? { label: 'Browser OCR', tone: 'text-emerald-600 dark:text-emerald-300' }
    : tool.slug === 'html-to-pdf'
      ? { label: 'Browser + URL fetch', tone: 'text-emerald-600 dark:text-emerald-300' }
      : tool.processing === 'client'
    ? { label: 'Browser-native', tone: 'text-emerald-600 dark:text-emerald-300' }
    : tool.processing === 'ai' || tool.isAI
      ? { label: 'AI-enhanced', tone: 'text-violet-600 dark:text-violet-300' }
      : { label: 'Server-optimized', tone: 'text-sky-600 dark:text-sky-300' };

  return (
    <div className={`${containerClass} py-8`}>
      <div className="relative mb-8 overflow-hidden rounded-[2rem] border border-border/50 bg-card/75 p-5 shadow-premium backdrop-blur-sm md:p-7">
        <div className="relative z-10 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5">
                Workspace
              </span>
              {tool.badge && (
                <>
                  <span className="hidden h-1 w-1 rounded-full bg-border md:block" />
                  <span className="hidden md:block">{tool.badge}</span>
                </>
              )}
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.35rem] border border-primary/20 bg-gradient-to-br from-primary to-sky-500 shadow-lg shadow-primary/20">
                <Icon className="h-8 w-8 text-white" />
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="tool-hero-title text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                    {cleanName}
                  </p>
                  {tool.isAI && (
                    <span className="rounded-full border-0 bg-gradient-to-r from-violet-500 to-sky-500 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white">
                      AI powered
                    </span>
                  )}
                </div>

                <p className="tool-hero-description max-w-3xl text-sm font-medium leading-6 text-muted-foreground md:text-base">
                  {cleanDescription}
                </p>

                <div className="flex flex-wrap gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5">
                    Fast workflow
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5">
                    Private processing
                  </span>
                  <span className={`inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5 ${processingMeta.tone}`}>
                    {processingMeta.label}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border-2 border-dashed border-border/60 bg-card/40 p-12 text-center">
        <div className="mx-auto flex max-w-md flex-col items-center justify-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="h-8 w-8 animate-pulse" />
          </div>
          <p className="text-lg font-semibold text-foreground">Loading {cleanName} Workspace...</p>
          <p className="text-sm text-muted-foreground">Preparing fast, browser-accelerated processing engine</p>
        </div>
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return allTools.map((tool) => ({ slug: tool.slug }));
}

// Matches the loading skeleton's width to the real workspace container so the
// skeleton→workspace swap doesn't shift layout on desktop (CLS). Keep in sync
// with the root `container …` class of each workspace component and the
// tool→workspace dispatch in `components/layout/tool-page-client.tsx`.
// Tools not listed here use full-width workspaces (the skeleton default).
const WORKSPACE_CONTAINER_CLASS: Record<string, string> = {
  // max-w-6xl workspaces
  'pdf-sign': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-redact': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-crop': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-extract': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-fill': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-reader': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'fill-sign-irs-w9-pdf': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'uscis-pdf-packet-merger': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-accessibility-checker': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'local-folder-batch-processor': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'ecommerce-product-photo-pack': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'invoice-generator': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'pdf-editor': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'scan-to-pdf': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'resume-builder': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'csv-to-pdf': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  'c2pa-ai-content-credentials-checker': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'private-ai-pdf-contract-auditor': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  // max-w-5xl workspaces
  'amazon-fba-thermal-label-converter': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'qbo-ofx-qfx-to-excel-csv': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-compress': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-100kb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-200kb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-300kb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-500kb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-under-1mb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-2mb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-5mb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-flatten': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-grayscale': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-to-text': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-to-pdfa': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'word-to-pdf': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-to-word': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-to-excel': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'bank-statement-to-excel': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'bates-numbering-pdf': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'shipping-label-cropper': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compare-pdf': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-ocr': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'extract-pdf-images': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'text-to-pdf': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'png-to-ico': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'image-to-base64': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'compress-pdf-to-50kb': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-to-csv': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-to-png': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'pdf-word-counter': 'container mx-auto px-4 lg:px-8 max-w-5xl',
  'photo-collage': 'container mx-auto px-4 lg:px-8 max-w-6xl',
  // max-w-4xl workspaces
  'sanitize-pdf': 'container mx-auto px-4 lg:px-8 max-w-4xl',
  'cmyk-pdf-converter': 'container mx-auto px-4 lg:px-8 max-w-4xl',
  'heic-to-pdf': 'container mx-auto px-4 lg:px-8 max-w-4xl',
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  let tool = getToolBySlug(slug);

  if (!tool) {
    const aliasSlug = TOOL_SLUG_ALIASES[slug] || getToolById(slug)?.slug;
    if (aliasSlug) {
      tool = getToolBySlug(aliasSlug);
    }
  }

  if (!tool) {
    return { title: 'Tool Not Found | PdfPixels' };
  }

  const cleanName = normalizeDisplayText(tool.name);
  const isAI = tool.isAI;
  const content = toolContentMap[tool.slug];
  const { title, description } = buildToolSeoMetadata(tool, content?.supportedFormats);
  const canonicalUrl = absoluteUrl(`/tools/${tool.slug}`);
  const languageAlternates = NOINDEX_PAGES.has(`/tools/${tool.slug}`) ? undefined : toolLanguageAlternates(tool.slug);
  const keywords = dedupeKeywords([
    ...tool.keywords.map((keyword) => normalizeDisplayText(keyword)),
    cleanName,
    `${cleanName} online`,
    `${cleanName} free`,
    `${cleanName} tool`,
    'pdfpixels',
    ...(isAI ? ['AI tool', 'AI image tool'] : []),
  ]);

  return {
    title: buildSerpTitle(title),
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
      ...(languageAlternates ? { languages: languageAlternates } : {}),
      // Advertise the LLM-friendly Markdown twin of this page (answer engines
      // prefer structured text over rendered HTML).
      types: { 'text/markdown': `/tools/${tool.slug}/markdown` },
    },
    openGraph: {
      title: `${title} | ${siteConfig.name}`,
      description,
      url: canonicalUrl,
      siteName: siteConfig.name,
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: absoluteUrl(`/tools/${tool.slug}/opengraph-image`),
          width: 1200,
          height: 630,
          alt: cleanName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${siteConfig.name}`,
      description,
      images: [absoluteUrl(`/tools/${tool.slug}/opengraph-image`)],
    },
    robots: {
      index: !NOINDEX_PAGES.has(`/tools/${tool.slug}`),
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
      googleBot: {
        index: !NOINDEX_PAGES.has(`/tools/${tool.slug}`),
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  };
}

function getToolJsonLd(tool: ReturnType<typeof getToolBySlug>, ratingSummary?: ToolRatingSummary) {
  if (!tool) return null;

  const cleanName = normalizeDisplayText(tool.name);
  const cleanDescription = normalizeDisplayText(tool.description);
  const url = absoluteUrl(`/tools/${tool.slug}`);
  const isAI = tool.isAI;
  const updatedIso = SITE_CONTENT_UPDATED.toISOString();
  const contentData = resolveToolContent(tool, toolContentMap);
  const geoData = buildToolGeoData(tool, contentData);
  const features = contentData?.features ?? [];
  const howToSteps = contentData?.steps?.length
    ? contentData.steps.map((step, index) => ({
        '@type': 'HowToStep' as const,
        position: index + 1,
        name: normalizeDisplayText(step.title),
        text: normalizeDisplayText(step.description),
      }))
    : [
        {
          '@type': 'HowToStep' as const,
          position: 1,
          name: 'Open the tool page',
          text: `Go to ${url} and review the accepted file types and workflow notes.`,
        },
        {
          '@type': 'HowToStep' as const,
          position: 2,
          name: 'Upload your file',
          text: 'Add the image or PDF file required for this workflow.',
        },
        {
          '@type': 'HowToStep' as const,
          position: 3,
          name: 'Adjust the settings',
          text: `Configure the ${cleanName.toLowerCase()} options based on your output requirements.`,
        },
        {
          '@type': 'HowToStep' as const,
          position: 4,
          name: 'Process and download',
          text: 'Run the workflow and download the finished file once processing completes.',
        },
      ];

  const faqEntities = geoData.faqs.map((faq) => ({
    '@type': 'Question' as const,
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer' as const,
      text: faq.answer,
    },
  }));

  const category = toolCategories.find((c) => c.id === tool.category);
  const breadcrumbEntries = [
    { name: 'Home', item: absoluteUrl('/') },
    { name: 'Tools', item: absoluteUrl('/tools') },
    ...(category ? [{ name: normalizeDisplayText(category.name), item: absoluteUrl(`/tools/category/${category.id}`) }] : []),
    { name: cleanName, item: url },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: cleanName,
        description: geoData.answerSummary || cleanDescription,
        inLanguage: 'en-US',
        isPartOf: { '@id': websiteId() },
        publisher: { '@id': organizationId() },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '#direct-answer'],
        },
        mainEntity: { '@id': `${url}#software` },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${url}#software`,
        name: cleanName,
        description: geoData.answerSummary || cleanDescription,
        url,
        image: absoluteUrl(`/tools/${tool.slug}/opengraph-image`),
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: 'en-US',
        dateModified: updatedIso,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
        },
        provider: {
          '@id': organizationId(),
        },
        featureList: features.length > 0 ? features : tool.keywords,
        ...(isAI ? { additionalType: 'https://schema.org/AIApplication' } : {}),
        ...(ratingSummary && ratingSummary.ratingCount >= MIN_RATINGS_FOR_SCHEMA
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: ratingSummary.ratingValue.toFixed(1),
                ratingCount: String(ratingSummary.ratingCount),
                bestRating: '5',
                worstRating: '1',
              },
            }
          : {}),
      },
      {
        '@type': 'HowTo',
        '@id': `${url}#howto`,
        name: `How to use ${cleanName}`,
        description: `Step-by-step guide for using the ${cleanName} workflow on PdfPixels.`,
        datePublished: updatedIso,
        dateModified: updatedIso,
        totalTime: isAI ? 'PT30S' : 'PT2M',
        step: howToSteps,
        tool: {
          '@type': 'HowToTool',
          name: 'PdfPixels',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqEntities,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: breadcrumbEntries.map((entry, idx) => ({
          '@type': 'ListItem' as const,
          position: idx + 1,
          name: entry.name,
          item: entry.item,
        })),
      },
    ],
  };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    const aliasSlug = TOOL_SLUG_ALIASES[slug] || getToolById(slug)?.slug;
    if (aliasSlug && aliasSlug !== slug) {
      permanentRedirect(`/tools/${aliasSlug}`);
    }
    notFound();
  }

  const cleanToolName = normalizeDisplayText(tool.name);
  const content = resolveToolContent(tool, toolContentMap);
  const ratingSummary = await getToolRatingSummary(tool.slug);
  const schemaGraph = getToolJsonLd(tool, ratingSummary);
  const curatedRelated = (content?.relatedTools ?? [])
    .map((ref) => getToolBySlug(ref) ?? getToolById(ref))
    .filter((candidate): candidate is Tool => Boolean(candidate && candidate.slug !== tool.slug));
  const seenRelatedSlugs = new Set(curatedRelated.map((item) => item.slug));
  const categoryPadding = allTools.filter(
    (candidate) =>
      candidate.category === tool.category &&
      candidate.slug !== tool.slug &&
      !seenRelatedSlugs.has(candidate.slug),
  );
  const relatedTools = [...curatedRelated, ...categoryPadding].slice(0, 6);
  const relatedUseCases = useCasePages.filter((useCase) => useCase.targetToolSlug === tool.slug).slice(0, 4);
  const relatedComparisons = ADSENSE_REVIEW_MODE
    ? []
    : comparisonPages.filter((comparison) => comparison.primaryToolSlug === tool.slug).slice(0, 3);
  const relatedPosts = getPostsForTool(tool.slug).slice(0, 3);
  const helpfulLinks = getInternalLinks(tool.slug);
  const pdfHandoff = getPdfHandoff(tool.slug);
  const answerSummary = buildToolGeoData(tool, content).answerSummary;

  return (
    <>
      <main id="main-content">
        {schemaGraph && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph).replace(/</g, '\\u003c') }} />
        )}

        {/* Server-rendered breadcrumb. Mirrors the BreadcrumbList JSON-LD. */}
        <nav aria-label="Breadcrumb" className="container mx-auto px-4 pt-6 lg:px-8">
          <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
            <li>
              <Link href="/" className="transition-colors hover:text-foreground">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            </li>
            <li>
              <Link href="/tools" className="transition-colors hover:text-foreground">
                Tools
              </Link>
            </li>
            {(() => {
              const category = toolCategories.find((c) => c.id === tool.category);
              if (!category) return null;
              return (
                <>
                  <li aria-hidden="true">
                    <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                  </li>
                  <li>
                    <Link href={`/tools/category/${category.id}`} className="transition-colors hover:text-foreground">
                      {normalizeDisplayText(category.name)}
                    </Link>
                  </li>
                </>
              );
            })()}
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            </li>
            <li>
              <span className="font-medium text-foreground" aria-current="page">{cleanToolName}</span>
            </li>
          </ol>
        </nav>

        {/* Above-the-fold in-flow companion 160x600 rail on 1280px+ laptops/desktops (zero overlap) */}
        <div className="mx-auto w-full max-w-[1440px] xl:grid xl:grid-cols-[minmax(0,1fr)_188px] xl:gap-5 xl:items-start xl:px-4">
          <div className="min-w-0">
            {pdfHandoff && (
              <div className="container mx-auto px-4 pt-4 lg:px-8">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2 text-sm text-muted-foreground">
                  {pdfHandoff.note}
                  <Link href={pdfHandoff.href} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                    {pdfHandoff.anchor}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </p>
              </div>
            )}
            <ErrorBoundary>
              <Suspense fallback={<WorkspaceLoading tool={tool} containerClass={WORKSPACE_CONTAINER_CLASS[tool.id] || (tool.id.includes('statement-to-excel') ? 'container mx-auto px-4 lg:px-8 max-w-5xl' : undefined)} />}>
                <ToolPageClient key={tool.id} toolId={tool.id} toolMeta={getToolMeta(tool.id)} toolName={cleanToolName} toolDescription={normalizeDisplayText(tool.description)} />
              </Suspense>
            </ErrorBoundary>

            <section aria-labelledby="tool-answer-heading" className="container mx-auto max-w-5xl px-4 pt-2 lg:px-8">
              <h2 id="tool-answer-heading" className="text-base font-bold tracking-tight text-foreground">
                What is {cleanToolName}?
              </h2>
              <p id="direct-answer" className="mt-1.5 max-w-3xl text-sm leading-6 text-muted-foreground">
                {answerSummary}
              </p>
            </section>

            {/* One 300x250 below the finished workspace, separated from upload and download controls. */}
            <div className="container mx-auto px-4 lg:px-8 max-w-5xl my-6">
              <div className="uhd-surface grid gap-5 rounded-3xl border border-border/55 bg-card/80 p-4 sm:p-5 shadow-soft backdrop-blur-sm md:grid-cols-[minmax(0,1fr)_324px] md:items-center">
                <div className="min-w-0 space-y-3.5">
                  <div>
                    <p className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                      100% Free · No Signup · Zero Watermarks
                    </p>
                    <h2 className="mt-2 text-lg font-extrabold tracking-tight text-foreground">
                      Continue your workflow after {cleanToolName}
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {tool.slug === 'image-to-text'
                        ? 'Recognition runs in the browser. HEIC conversion uploads the photo for that step.'
                        : tool.slug === 'html-to-pdf'
                          ? 'Local HTML files and pasted markup render in your browser. Fetching a public webpage URL uses our server.'
                          : tool.processing === 'client'
                            ? 'Runs directly inside your browser — files never leave your device.'
                            : 'Encrypted TLS processing with automatic ephemeral cleanup after download.'}
                    </p>
                  </div>
                  {relatedTools.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {relatedTools.slice(0, 4).map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <Link
                            key={`quick-${item.id}`}
                            href={`/tools/${item.slug}`}
                            className="group flex items-center gap-2.5 rounded-2xl border border-border/55 bg-background/80 px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                              <ItemIcon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-foreground group-hover:text-primary">
                                {normalizeDisplayText(item.name)}
                              </p>
                              <p className="text-[10px] font-medium text-muted-foreground">
                                {item.slug === 'image-to-text' ? 'Browser OCR' : item.slug === 'html-to-pdf' ? 'Browser + URL fetch' : item.processing === 'client' ? 'Local · Instant' : item.isAI ? 'AI-powered' : 'Server-optimized'}
                              </p>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
                <AdUnit placement="tool-rectangle" />
              </div>
            </div>

            <div className="container mx-auto px-4 lg:px-8 max-w-5xl my-6">
              <AdUnit placement="below-tool" className="my-2" />
            </div>

            {(() => {
              const embedSpec = resolveEmbedToolSpec(tool.slug);
              if (!embedSpec) return null;
              return (
                <ToolEmbedSnippet
                  embedSlug={embedSpec.spec.embedSlug}
                  canonicalSlug={embedSpec.spec.canonicalSlug}
                  toolName={cleanToolName}
                  recommendedHeight={embedSpec.spec.recommendedHeight}
                />
              );
            })()}
          </div>

          <aside
            aria-label="Workspace side advertisement"
            className="hidden xl:block xl:sticky xl:top-20 xl:pt-2"
          >
            <AdUnit placement="sidebar" slotVariant="workspace" eager minViewportWidth={1280} />
          </aside>
        </div>

        {/* GEO / AEO overview, native slot & editorial guides paired with desktop sticky sidebar */}
        <div className="container mx-auto max-w-6xl px-0 lg:px-8">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_324px] lg:gap-8 lg:items-start">
            <div className="min-w-0 lg:[&>section]:px-0">
              <ToolGeoSection tool={tool} content={content} />

              {/* Editorial content (indexable) */}
              <ToolContentSection
                toolSlug={tool.slug}
                toolName={cleanToolName}
                isAI={tool.isAI}
                processing={tool.processing}
                hideDirectAnswer
                hideFaqs
              />

              {helpfulLinks.length > 0 && (
                <section aria-labelledby="helpful-links-heading" className="px-4 pb-10 lg:px-0">
                  <h2 id="helpful-links-heading" className="text-lg font-extrabold tracking-tight text-foreground">
                    Helpful tools and guides
                  </h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {helpfulLinks.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="group block h-full rounded-2xl border border-border/50 bg-card/60 px-4 py-3 transition-colors hover:border-primary/30"
                        >
                          <span className="text-sm font-semibold text-primary group-hover:underline">{link.anchor}</span>
                          <span className="mt-1 block text-xs leading-5 text-muted-foreground">{link.note}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <aside
              className="hidden lg:block lg:sticky lg:top-24 py-10 space-y-5"
              aria-label="Related workflows and sponsorship"
            >
              <AdUnit placement="sidebar" slotVariant="editorial" minViewportWidth={1024} />
              {relatedTools.length > 0 && (
                <div className="rounded-2xl border border-border/60 bg-card/85 p-5 shadow-soft backdrop-blur-sm space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                    Popular next steps
                  </p>
                  <h3 className="text-base font-extrabold text-foreground leading-snug">
                    Continue after {cleanToolName}
                  </h3>
                  <ul className="space-y-2">
                    {relatedTools.slice(0, 4).map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/tools/${item.slug}`}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-border/40 bg-background/60 px-3 py-2 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary transition-colors"
                        >
                          <span className="truncate">{normalizeDisplayText(item.name)}</span>
                          <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground group-hover:text-primary" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </div>

        {(relatedTools.length > 0 || relatedUseCases.length > 0 || relatedComparisons.length > 0 || relatedPosts.length > 0) ? (
          <section className="container mx-auto px-4 pb-12 lg:px-8">
            <div className="overflow-hidden rounded-[2rem] border border-border/50 bg-card/75 p-6 shadow-premium backdrop-blur-sm md:p-8">
              <div className="mb-8 flex flex-col gap-3 border-b border-border/40 pb-6 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">What to do next</p>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                    Next steps after {cleanToolName}
                  </h2>
                </div>
                <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                  Keep working on your file with a related tool, follow a guide for a specific task, or compare your options.
                </p>
              </div>

              <div className="grid gap-4 xl:grid-cols-3">
                <ResourcePanel
                  title="Related tools"
                  description="Tools that pair well with this one."
                  icon={Layers3}
                  items={relatedTools.map((relatedTool) => ({
                    label: normalizeDisplayText(relatedTool.name),
                    meta: normalizeDisplayText(relatedTool.description),
                    href: `/tools/${relatedTool.slug}`,
                  }))}
                />
                <ResourcePanel
                  title="Popular use cases"
                  description="Step-by-step help for common tasks."
                  icon={LayoutTemplate}
                  items={relatedUseCases.map((useCase) => ({
                    label: normalizeDisplayText(useCase.title),
                    meta: normalizeDisplayText(useCase.description),
                    href: `/use-cases/${useCase.slug}`,
                  }))}
                />
                <ResourcePanel
                  title="Comparison guides"
                  description="See how PdfPixels compares with other tools."
                  icon={GitCompareArrows}
                  items={relatedComparisons.map((comparison) => ({
                    label: normalizeDisplayText(comparison.title),
                    meta: normalizeDisplayText(comparison.description),
                    href: `/compare/${comparison.slug}`,
                  }))}
                />
              </div>

              {relatedPosts.length > 0 && (
                <div className="mt-4 rounded-[1.5rem] border border-border/50 bg-background/75 p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground">Further reading</h3>
                      <p className="text-sm text-muted-foreground">Step-by-step guides that go deeper on this workflow.</p>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {relatedPosts.map((post) => (
                      <Link
                        key={post.slug}
                        href={`/blog/${post.slug}`}
                        className="group rounded-2xl border border-border/50 bg-card/75 px-4 py-3 transition-colors hover:border-primary/30 hover:bg-card"
                      >
                        <p className="text-sm font-semibold text-foreground group-hover:text-primary">{normalizeDisplayText(post.title)}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{normalizeDisplayText(post.category)} · {post.readTime}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : null}

      </main>
    </>
  );
}

function ResourcePanel({
  title,
  description,
  icon: Icon,
  items,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  items: Array<{ label: string; meta: string; href: string }>;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="rounded-[1.5rem] border border-border/50 bg-background/75 p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-start justify-between gap-3 rounded-2xl border border-border/50 bg-card/75 px-4 py-3 transition-colors hover:border-primary/30 hover:bg-card"
          >
            <div>
              <p className="text-sm font-semibold text-foreground group-hover:text-primary">{item.label}</p>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">{item.meta}</p>
            </div>
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>
    </div>
  );
}
