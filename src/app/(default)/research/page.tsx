import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Code2, Database, Download, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { AdUnit } from '@/components/ads/ad-unit';
import { SitePageShell } from '@/components/layout/site-page-shell';
import {
  absoluteUrl,
  DEFAULT_OG_IMAGE_URL,
  ensureMetaDescription,
  getRobotsMetadata,
  organizationId,
  SITE_CONTENT_UPDATED,
} from '@/lib/seo';
import { siteConfig } from '@/lib/seo-config';

const RESEARCH_HUB_URL = absoluteUrl('/research');

export const metadata: Metadata = {
  title: 'Original Research, Benchmarks & Open Datasets',
  description: ensureMetaDescription(
    'Free CC BY 4.0 datasets and reproducible benchmarks on PDF speed, client-side privacy, JPEG/WebP compression curves, and 2026 portal file size limits.',
  ),
  alternates: { canonical: RESEARCH_HUB_URL },
  robots: getRobotsMetadata(true),
  openGraph: {
    title: 'PdfPixels Research — Benchmarks & Open Datasets (CC BY 4.0)',
    description:
      'Reproducible WebAssembly PDF latency benchmarks, 40-image JPEG/WebP compression data, and email/portal size-limit tables free to cite with attribution.',
    url: RESEARCH_HUB_URL,
    type: 'website',
    siteName: siteConfig.name,
    images: [{ url: DEFAULT_OG_IMAGE_URL, width: 1200, height: 630, alt: 'PdfPixels Research & Datasets' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PdfPixels Research — Benchmarks & Open Datasets',
    description:
      'Original PDF & image benchmarks with downloadable CSV/JSON datasets licensed under CC BY 4.0.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
};

const STUDIES = [
  {
    title: 'Client-Side Browser PDF Tools vs. Cloud PDF Platforms (2026)',
    href: '/benchmarks/client-side-vs-cloud-pdf-tools',
    badge: 'Latency & Privacy',
    headlineStat: '59.1 ms local vs. 24.49 s cloud @ 10 Mbps',
    summary:
      'Reproducible pdf-lib timings on 1.76–25.51 MB PDFs compared with cloud upload round-trips, GDPR/HIPAA exposure, and free-tier paywalls.',
    csv: '/data/client-side-vs-cloud-pdf-benchmark-2026.csv',
    json: '/data/client-side-vs-cloud-pdf-benchmark-2026.json',
    script: 'scripts/pdf-benchmark.mjs',
  },
  {
    title: 'JPEG & WebP Quality Benchmark 2026 (40 Real Web Images)',
    href: '/research/compression-benchmark-2026',
    badge: 'Image Compression',
    headlineStat: 'JPEG 85 cuts 41.5% · WebP 85 beats JPEG 80 by 16%',
    summary:
      'Exact byte counts and average RGB pixel deltas across JPEG qualities 95–50 and WebP 85/75/65 measured with sharp/mozjpeg.',
    csv: '/data/jpeg-webp-compression-benchmark-2026.csv',
    json: '/data/jpeg-webp-compression-benchmark-2026.json',
    script: 'scripts/compression-benchmark.mjs',
  },
  {
    title: 'Email & Portal File Size Limits 2026 Reference',
    href: '/research/pdf-size-limits-2026',
    badge: 'Upload Caps',
    headlineStat: '100 KB strict portals → 25 MB Gmail',
    summary:
      'Practical upload ceilings for Gmail, Outlook.com, corporate Microsoft 365, hiring portals, and strict government/visa forms with shrink-to-fit guides.',
    csv: '/data/email-portal-pdf-size-limits-2026.csv',
    json: '/data/email-portal-pdf-size-limits-2026.json',
    script: 'Reference dataset',
  },
];

export default function ResearchHubPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${RESEARCH_HUB_URL}#collection`,
        name: 'PdfPixels Research, Benchmarks & Open Datasets',
        description:
          'Original benchmarks and CC BY 4.0 datasets covering PDF processing latency, image compression quality curves, and document upload size limits.',
        url: RESEARCH_HUB_URL,
        dateModified: SITE_CONTENT_UPDATED.toISOString(),
        isAccessibleForFree: true,
        publisher: { '@id': organizationId() },
      },
      {
        '@type': 'ItemList',
        itemListElement: STUDIES.map((study, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: study.title,
          url: absoluteUrl(study.href),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteConfig.url },
          { '@type': 'ListItem', position: 2, name: 'Research & Datasets', item: RESEARCH_HUB_URL },
        ],
      },
    ],
  };

  return (
    <>
      <script
        id="research-hub-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <SitePageShell
        eyebrow="Original Research & Open Data"
        title="Benchmarks and datasets anyone can cite."
        description="Reproducible engineering measurements and practical upload-limit tables published under CC BY 4.0. Download CSV/JSON files, embed charts, or link straight to the primary dataset."
        iconName="terminal"
        align="center"
        stats={[
          { label: 'Published studies', value: '3' },
          { label: 'Data license', value: 'CC BY 4.0' },
          { label: 'Raw formats', value: 'CSV + JSON' },
        ]}
        actions={[
          { label: 'Brand & Press Kit', href: '/brand' },
          { label: 'Free Embed Widgets', href: '/embed', variant: 'outline' },
        ]}
        contentClassName="max-w-5xl"
      >
        <div className="space-y-8">
          <div className="grid gap-5">
            {STUDIES.map((study) => (
              <article
                key={study.href}
                className="rounded-[1.75rem] border border-border/60 bg-card/85 p-6 shadow-soft transition-colors hover:border-primary/35 md:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-primary">
                    <Database className="h-3 w-3" />
                    {study.badge}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{study.script}</span>
                </div>

                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
                  <Link href={study.href} className="hover:text-primary transition-colors">
                    {study.title}
                  </Link>
                </h2>
                <p className="mt-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Key finding: {study.headlineStat}
                </p>
                <p className="mt-2.5 text-sm leading-6 text-muted-foreground">{study.summary}</p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <Link
                    href={study.href}
                    className="btn-premium inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                  >
                    Read study &amp; charts <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={study.csv}
                    download
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3.5 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    CSV
                  </a>
                  <a
                    href={study.json}
                    download
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3.5 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                  >
                    <Download className="h-3.5 w-3.5" />
                    JSON
                  </a>
                </div>
              </article>
            ))}
          </div>

          <AdUnit placement="in-article" className="my-2" />

          <section className="grid gap-4 md:grid-cols-2">
            <Link
              href="/embed"
              className="group rounded-2xl border border-border/60 bg-card/75 p-5 transition-colors hover:border-primary/35"
            >
              <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-[0.15em]">
                <Code2 className="h-4 w-4" />
                <span>For Blogs, Schools &amp; Portals</span>
              </div>
              <p className="mt-2 text-base font-bold text-foreground group-hover:text-primary">
                Embed 17 ad-free PDF &amp; image widgets →
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Paste a responsive iframe or clean SVG badge with zero ads, zero watermarks, and Light/Dark themes.
              </p>
            </Link>

            <Link
              href="/privacy#processing-matrix"
              className="group rounded-2xl border border-border/60 bg-card/75 p-5 transition-colors hover:border-primary/35"
            >
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-[0.15em]">
                <ShieldCheck className="h-4 w-4" />
                <span>Transparency Audit</span>
              </div>
              <p className="mt-2 text-base font-bold text-foreground group-hover:text-primary">
                Browser vs. Server Processing Matrix →
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Live auto-generated table showing exactly which of our tools run 100% client-side versus ephemerally over TLS.
              </p>
            </Link>
          </section>
        </div>
      </SitePageShell>
    </>
  );
}
