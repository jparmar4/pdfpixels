import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Code2, Globe, ShieldCheck, Zap } from 'lucide-react';
import { Navigation } from '@/components/layout/navigation';
import { NavCounts } from '@/components/layout/nav-counts';
import { Footer } from '@/components/layout/footer';
import { ScrollToTop } from '@/components/home/scroll-to-top';
import { JsonLdSchemas } from '@/components/seo/json-ld';
import { Analytics } from '@/components/ads/analytics';
import { CookieConsentBanner } from '@/components/ads/cookie-consent';
import { EmbedBuilderClient } from '@/components/embed/embed-builder-client';
import { EMBED_TOOLS } from '@/lib/embed-tools';
import {
  absoluteUrl,
  DEFAULT_OG_IMAGE_URL,
  ensureMetaDescription,
  getRobotsMetadata,
  SITE_CONTENT_UPDATED,
} from '@/lib/seo';
import { siteConfig } from '@/lib/seo-config';

const EMBED_PAGE_URL = absoluteUrl('/embed');

export const metadata: Metadata = {
  title: 'Embed Free PDF & Image Tools on Your Website | PdfPixels',
  description: ensureMetaDescription(
    `Add ${EMBED_TOOLS.length} ad-free PDF & image widgets (Compress PDF, Organize PDF, Deskew PDF, ID Card Merger, QR Code Generator & more) to your blog or portal with one HTML snippet.`,
  ),
  keywords: [
    'embed pdf tools on website',
    'free pdf widget iframe',
    'embed compress pdf widget',
    'embed merge pdf tool',
    'client side pdf widget html snippet',
  ],
  alternates: {
    canonical: EMBED_PAGE_URL,
    languages: {
      en: EMBED_PAGE_URL,
      'x-default': EMBED_PAGE_URL,
    },
  },
  robots: getRobotsMetadata(true),
  openGraph: {
    title: 'Embed Free PDF & Image Tools on Your Website | PdfPixels',
    description:
      'Copy a clean, ad-free iframe snippet with Light/Dark theme support for Compress PDF, Merge PDF, Image to PDF, Resize Image, and Remove Background.',
    url: EMBED_PAGE_URL,
    type: 'website',
    siteName: siteConfig.name,
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'Embed Free PDF and Image Tools by PdfPixels',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Embed Free PDF & Image Tools on Your Website | PdfPixels',
    description:
      'Free, ad-free iframe widgets for blogs, accounting portals, and HR upload forms.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
};

export default function EmbedToolsLandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${EMBED_PAGE_URL}#app`,
        name: 'PdfPixels Embeddable PDF & Image Tool Widgets',
        url: EMBED_PAGE_URL,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description:
          'Generate ad-free, privacy-first embeddable iframe widgets for Compress PDF, Merge PDF, Image to PDF, Resize Image, and Remove Background.',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        dateModified: SITE_CONTENT_UPDATED.toISOString(),
        publisher: {
          '@id': `${siteConfig.url}/#organization`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteConfig.url },
          { '@type': 'ListItem', position: 2, name: 'Embed Tools', item: EMBED_PAGE_URL },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLdSchemas lang="en" />
      <script
        id="embed-landing-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <NavCounts>
        <Navigation />
      </NavCounts>
      <div className="flex-1 flex flex-col bg-background">
        <main id="main-content" className="flex-1">
          <section className="relative border-b border-border/60 bg-gradient-to-b from-accent/45 via-background to-background py-14 md:py-20">
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/85 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary shadow-xs">
                <Code2 className="h-3.5 w-3.5" />
                <span>Free Iframe Widgets · Zero Ads</span>
              </div>
              <h1 className="mt-5 text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Embed Free PDF &amp; Image Tools on Your Website
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
                Give your blog readers, accounting clients, students, or applicants {EMBED_TOOLS.length} ad-free PDF &amp; image widgets — including Compress PDF, Organize PDF, Deskew PDF, ID Card Merger, and permanent QR Code Generator — directly inside your site.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3.5 py-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Client-side browser privacy
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3.5 py-1.5">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Ad-free &amp; watermark-free
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3.5 py-1.5">
                  <Globe className="h-4 w-4 text-sky-500" />
                  Light &amp; Dark theme URL params
                </span>
              </div>
            </div>
          </section>

          <section className="container mx-auto max-w-6xl px-4 py-10 lg:px-8">
            <Suspense fallback={<div className="rounded-3xl border border-border/60 bg-card/85 p-8 text-center text-sm text-muted-foreground">Loading embed configurator...</div>}>
              <EmbedBuilderClient />
            </Suspense>
          </section>

          {/* Included Embed Endpoints + SEO Benefits */}
          <section className="border-t border-border/50 bg-muted/20 py-14">
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 space-y-8">
              <div className="max-w-3xl">
                <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                  Supported embed widgets &amp; canonical tools
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Every embed widget is flagged <code className="rounded bg-muted px-1.5 py-0.5 text-xs">noindex, follow</code> so it never competes with your own pages or canonical tool listings, while keeping <code className="rounded bg-muted px-1.5 py-0.5 text-xs">frame-ancestors *</code> active exclusively on widget embed routes.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {EMBED_TOOLS.map((tool) => (
                  <div
                    key={tool.embedSlug}
                    className="rounded-2xl border border-border/60 bg-card/85 p-5 shadow-xs space-y-2.5"
                  >
                    <h3 className="text-base font-bold text-foreground">{tool.title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{tool.shortDescription}</p>
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-xs font-semibold">
                      <Link
                        href={`/tools/${tool.canonicalSlug}`}
                        className="text-primary hover:underline underline-offset-4"
                      >
                        Full tool page →
                      </Link>
                      <span className="text-border">|</span>
                      <a
                        href={`/embed/${tool.embedSlug}`}
                        target="_blank"
                        rel="noopener"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Widget URL
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
      <Footer />
      <ScrollToTop />
      <Analytics />
      <CookieConsentBanner />
    </>
  );
}
