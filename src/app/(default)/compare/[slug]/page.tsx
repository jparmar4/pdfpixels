import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GitCompareArrows, ArrowRight, Check, Trophy, Sparkles, Zap, Shield } from 'lucide-react';
import { AnimatedMeshBg } from '@/components/ui/animated-mesh-bg';


import { AdUnit, ToolSkyscraperRail } from '@/components/ads/ad-unit';
import { Button } from '@/components/ui/button';
import { comparisonPages } from '@/lib/comparisons';
import { NOINDEX_PAGES } from '@/lib/consolidated-pages';
import { FACTS_CHECKED, getCompetitorSource } from '@/lib/verified-facts';
import { getToolBySlug, type Tool } from '@/lib/tools-data';
import { ADSENSE_REVIEW_MODE, DEFAULT_OG_IMAGE_URL, SITE_CONTENT_UPDATED, absoluteUrl, buildSerpTitle, ensureMetaDescription, getRobotsMetadata, organizationId } from '@/lib/seo';

export function generateStaticParams() {
  return comparisonPages.map((comparison) => ({ slug: comparison.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = comparisonPages.find((comparison) => comparison.slug === slug);
  if (!item) return { title: 'Comparison not found' };

  return {
    title: buildSerpTitle(item.title),
    description: ensureMetaDescription(
      item.description,
      'Compare privacy, daily limits, file size caps, and $0 pricing side by side on PdfPixels.',
    ),
    alternates: { canonical: `/compare/${item.slug}` },
    openGraph: {
      title: `${item.title} | PdfPixels`,
      description: item.description,
      url: absoluteUrl(`/compare/${item.slug}`),
      type: 'article',
      images: [
        {
          url: DEFAULT_OG_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: item.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${item.title} | PdfPixels`,
      description: item.description,
      images: [DEFAULT_OG_IMAGE_URL],
    },
    robots: getRobotsMetadata(!ADSENSE_REVIEW_MODE && !NOINDEX_PAGES.has(`/compare/${item.slug}`)),
  };
}

export default async function ComparisonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = comparisonPages.find((comparison) => comparison.slug === slug);
  if (!item) notFound();

  const tool = getToolBySlug(item.primaryToolSlug);
  if (!tool) notFound();

  const relatedTools = Array.from(
    new Map(
      [item.primaryToolSlug, ...(item.relatedToolSlugs ?? [])]
        .map((s) => getToolBySlug(s))
        .filter((t): t is Tool => Boolean(t))
        .map((t) => [t.slug, t]),
    ).values(),
  ).slice(0, 6);

  const ToolIcon = tool.icon;
  const altName = item.alternatives[0] || 'Competitor';
  const source = getCompetitorSource(item.slug);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: item.title,
    description: item.description,
    mainEntityOfPage: absoluteUrl(`/compare/${item.slug}`),
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    image: {
      '@type': 'ImageObject',
      url: DEFAULT_OG_IMAGE_URL,
      width: 1200,
      height: 630,
    },
    datePublished: SITE_CONTENT_UPDATED.toISOString(),
    dateModified: SITE_CONTENT_UPDATED.toISOString(),
    author: {
      '@id': organizationId(),
    },
    publisher: {
      '@id': organizationId(),
    },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '.compare-summary'],
    },
    about: [tool.name, ...item.alternatives],
    mentions: {
      '@type': 'SoftwareApplication',
      name: tool.name,
      url: `https://www.pdfpixels.com/tools/${tool.slug}`,
      isAccessibleForFree: true,
    },
  };

  const faqSchema =
    item.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: item.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        }
      : null;

  // Matches the visible breadcrumb trail rendered above the hero.
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.pdfpixels.com' },
      { '@type': 'ListItem', position: 2, name: 'Compare', item: 'https://www.pdfpixels.com/compare' },
      {
        '@type': 'ListItem',
        position: 3,
        name: item.title,
        item: `https://www.pdfpixels.com/compare/${item.slug}`,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }} />

      <main id="main-content" className="min-h-screen">
        <section className="page-hero relative overflow-hidden border-b border-border/70">
          <AnimatedMeshBg />
          <div className="container relative z-10 mx-auto px-4 py-8 lg:px-8 md:py-14">
            <div className="mb-8 text-[13px] text-muted-foreground">
              <Link href="/" className="transition-colors hover:text-primary">Home</Link>
              <span className="mx-2">/</span>
              <Link href="/compare" className="transition-colors hover:text-primary">Compare</Link>
              <span className="mx-2">/</span>
              <span className="font-medium text-foreground">{item.title}</span>
            </div>

            <div className="mb-8 flex flex-row items-start justify-center gap-4 sm:gap-8 md:items-center md:gap-10">
              <div className="flex min-w-0 max-w-[40%] flex-col items-center text-center">
                <div className="icon-tile-solid mb-3 flex h-16 w-16 items-center justify-center rounded-[18px] md:h-20 md:w-20 md:rounded-[22px]">
                  <ToolIcon className="h-8 w-8 md:h-10 md:w-10" />
                </div>
                <p className="font-display break-words text-base font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-xl md:text-2xl">PdfPixels</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">{tool.name}</p>
              </div>
              <div className="mt-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card md:mt-0 md:h-14 md:w-14">
                <span className="font-display text-xs font-bold text-muted-foreground md:text-base">VS</span>
              </div>
              <div className="flex min-w-0 max-w-[40%] flex-col items-center text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-[18px] border border-border bg-card text-muted-foreground md:h-20 md:w-20 md:rounded-[22px]">
                  <span className="break-all px-1.5 text-center text-[11px] font-bold leading-tight md:text-sm">{altName}</span>
                </div>
                <p className="font-display break-words text-base font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-xl md:text-2xl">{altName}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">Alternative</p>
              </div>
            </div>

            <h1 className="mx-auto mb-5 max-w-4xl text-center text-[1.75rem] sm:text-3xl font-bold leading-[1.15] text-foreground md:text-4xl lg:text-[2.75rem]">
              {item.title}
            </h1>
            <p className="compare-summary mx-auto max-w-2xl text-center text-base md:text-lg leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </div>
        </section>

        <div className="container mx-auto px-4 py-8 lg:px-8 lg:py-12">
          <div className="mx-auto max-w-5xl space-y-8">
            {/* Answer-first verdict block for direct AI citation & fast buyer scanning */}
            <section
              aria-labelledby="quick-verdict-heading"
              className="footer-cta-panel rounded-3xl p-5 sm:p-6 md:p-8"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                <Trophy className="h-4 w-4" />
                <span>Quick Verdict</span>
              </div>
              <h2 id="quick-verdict-heading" className="mt-2 text-xl font-bold text-foreground md:text-2xl">
                {item.title} — Summary
              </h2>
              <p id="answer-first-verdict" className="mt-3 text-base font-medium leading-relaxed text-foreground/95">
                {item.verdict}
              </p>
            </section>

            <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8">
              <h2 className="text-2xl font-bold text-foreground">Honest overview</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground md:text-base">{item.overview}</p>
            </section>

            <section className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm">
              <div className="border-b border-border bg-muted/30 p-6 md:p-8">
                <h2 className="flex items-center gap-3 text-2xl font-bold text-foreground">
                  <GitCompareArrows className="h-6 w-6 text-primary" />
                  Feature, privacy &amp; pricing comparison
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm md:min-w-[640px] max-md:block max-md:[&_thead]:sr-only max-md:[&_tbody]:block max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:gap-2 max-md:[&_tbody_tr]:p-5 max-md:[&_tbody_th]:p-0 max-md:[&_tbody_th]:whitespace-normal max-md:[&_td]:p-0 max-md:[&_td]:before:block max-md:[&_td]:before:text-xs max-md:[&_td]:before:font-semibold max-md:[&_td]:before:uppercase max-md:[&_td]:before:tracking-wider max-md:[&_td]:before:content-[attr(data-label)]">
                  <caption className="sr-only">{item.title} comparison matrix</caption>
                  <thead>
                    <tr className="border-b border-border bg-muted/20 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="px-6 py-4 w-48">Dimension</th>
                      <th scope="col" className="px-6 py-4 text-primary">PdfPixels</th>
                      <th scope="col" className="px-6 py-4">{altName}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {item.keyDifferences.map((row) => (
                      <tr key={row.topic} className="hover:bg-muted/15 transition-colors">
                        <th scope="row" className="px-6 py-4 font-semibold text-foreground align-top whitespace-nowrap">
                          {row.topic}
                        </th>
                        <td data-label="PdfPixels" className="px-6 py-4 text-foreground/90 leading-6 align-top before:text-primary">
                          {row.pdfpixels}
                        </td>
                        <td data-label={altName} className="px-6 py-4 text-muted-foreground leading-6 align-top">
                          {row.alternative}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-border px-5 py-3 text-xs leading-5 text-muted-foreground">
                {source ? (
                  <>
                    {altName} details checked on {FACTS_CHECKED} against{' '}
                    <a href={source.url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-primary hover:underline">{source.label}</a>.{' '}
                  </>
                ) : null}
                Prices and limits change, so confirm with the provider.
              </p>
            </section>

            <AdUnit placement="in-article" className="my-6" />

            <section className="grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8">
                <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                  <Check className="h-5 w-5 text-emerald-500" />
                  Choose PdfPixels when
                </h2>
                <ul className="mt-4 space-y-3">
                  {item.whenToChooseUs.map((line) => (
                    <li key={line} className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8">
                <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Choose {altName} when
                </h2>
                <ul className="mt-4 space-y-3">
                  {item.whenToChooseAlt.map((line) => (
                    <li key={line} className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
                      <Zap className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="footer-cta-panel relative overflow-hidden rounded-3xl p-6 md:p-10">
              <div className="relative z-10">
                <div className="mb-6 flex items-center gap-3">
                  <div className="icon-tile-solid flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground">Verdict</h2>
                </div>
                <p className="text-[1.05rem] leading-relaxed text-muted-foreground">{item.verdict}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {item.bestFor.map((entry) => (
                    <span
                      key={entry}
                      className="rounded-full border border-border/60 bg-muted/40 px-3 py-1.5 text-xs font-semibold text-foreground"
                    >
                      {entry}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {item.faqs.length > 0 && (
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8">
                <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
                  <Shield className="h-6 w-6 text-sky-500" />
                  FAQ
                </h2>
                <div className="mt-4 space-y-4">
                  {item.faqs.map((faq) => (
                    <div key={faq.question} className="border-b border-border/50 pb-4 last:border-0 last:pb-0">
                      <h3 className="text-sm font-bold text-foreground">{faq.question}</h3>
                      <p className="mt-2 text-sm leading-7 text-muted-foreground">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {relatedTools.length > 0 && (
              <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 md:p-8 space-y-4">
                <h2 className="text-xl font-bold text-foreground">
                  Matching free PdfPixels tools
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedTools.map((relTool) => (
                    <Link
                      key={relTool.slug}
                      href={`/tools/${relTool.slug}`}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/80 px-4 py-3 text-sm font-semibold text-foreground transition-all hover:border-primary/40 hover:text-primary"
                    >
                      <span className="truncate">{relTool.name}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="flex flex-col flex-wrap items-center justify-center gap-4 pt-4 sm:flex-row">
              <Button asChild size="lg" className="btn-premium h-auto min-h-11 max-w-full whitespace-normal rounded-xl px-7 py-2.5 text-center">
                <Link href={`/tools/${tool.slug}`} className="inline-flex items-center gap-2">
                  Try {tool.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-auto min-h-11 max-w-full whitespace-normal rounded-xl px-7 py-2.5 text-center">
                <Link href="/compare">View all comparisons</Link>
              </Button>
            </section>
          </div>
        </div>

        <ToolSkyscraperRail />
      </main>
    </>
  );
}
