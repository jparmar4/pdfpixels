import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronRight, Layers3, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { AdUnit } from '@/components/ads/ad-unit';
import { DEFAULT_OG_IMAGE_URL, SITE_CONTENT_UPDATED, absoluteUrl, ensureMetaDescription, getRobotsMetadata } from '@/lib/seo';
import { siteConfig } from '@/lib/seo-config';
import { WORKFLOW_RECIPES } from '@/lib/workflow-recipes';
import { BUSINESS_WORKFLOWS } from '@/lib/workflows';

const TOTAL_WORKFLOWS = BUSINESS_WORKFLOWS.length + WORKFLOW_RECIPES.length;

export const metadata: Metadata = {
  title: 'Business PDF Workflows – Tax, Legal & Labels',
  description: ensureMetaDescription(
    'Automated Tier-1 PDF workflows for IRS W-9/1099 tax prep, 4x6 Amazon/Shopify shipping labels, USCIS PDF/A packets, QuickBooks CSVs, and GDPR redaction.',
  ),
  alternates: {
    canonical: absoluteUrl('/workflows'),
  },
  openGraph: {
    title: 'Multi-Step PDF & Photo Workflow Recipes | PdfPixels',
    description:
      'Automated 3-step and 4-step document pipelines for PACER filings, freelance contracts, USCIS packets, QuickBooks CSVs, Amazon studios, and HIPAA/GDPR sanitization.',
    url: absoluteUrl('/workflows'),
    type: 'website',
    siteName: siteConfig.name,
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'PdfPixels Multi-Step Workflow Recipes Hub',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Multi-Step PDF & Photo Workflow Recipes | PdfPixels',
    description:
      'Execute chained PDF and image pipelines in a single upload with intermediate previews and instant final export.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
  robots: getRobotsMetadata(true),
};

const hubFaqs = [
  {
    question: 'How do PdfPixels Workflow Recipes differ from standard PDF converters?',
    answer:
      'Instead of downloading and re-uploading your file across 3 or 4 separate pages, a Workflow Recipe queues the entire pipeline sequentially from a single upload with live step progress and intermediate visual checkpoints.',
  },
  {
    question: 'Do multi-step workflow recipes work privately in my browser?',
    answer:
      'Most core steps — including PDF merging, AcroForm filling, SHA-256 digital signing, Exhibit TOC assembly, canvas passport sheets, and 300 DPI PII redaction — execute locally in browser memory before specialized steps run ephemerally over TLS 1.3.',
  },
  {
    question: 'Are there any subscription fees or daily pipeline caps?',
    answer:
      `No. All ${TOTAL_WORKFLOWS} Business Workflows and automated pipeline runners operate free without accounts, watermarks, or paywalls.`,
  },
];

export default function WorkflowsHubPage() {
  const url = absoluteUrl('/workflows');
  const allWorkflowItems = [
    ...BUSINESS_WORKFLOWS.map((w) => ({ title: w.title, url: absoluteUrl(`/workflows/${w.slug}`) })),
    ...WORKFLOW_RECIPES.map((r) => ({ title: r.title, url: absoluteUrl(`/workflows/${r.slug}`) })),
  ];
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'PdfPixels Business Workflows Hub',
      url,
      dateModified: SITE_CONTENT_UPDATED.toISOString(),
      description: metadata.description,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: allWorkflowItems.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.title,
        url: entry.url,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Business Workflows', item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: hubFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ];

  return (
    <>
      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      ))}
      <main id="main-content" className="min-h-screen text-foreground">
        <section className="page-hero relative overflow-hidden border-b border-border/70 py-10 md:py-16">
          <div className="hero-grid absolute inset-0 opacity-50" />
          <div className="container relative mx-auto px-4 lg:px-8 max-w-6xl">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Link href="/" className="hover:text-primary">Home</Link>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              <span className="font-medium text-foreground">Workflows</span>
            </nav>

            <div className="max-w-3xl space-y-4">
              <Badge className="badge-gradient rounded-full px-4 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                <Workflow className="w-3.5 h-3.5 mr-1.5" />
                Tier-1 Business Workflows · US · UK · CA · AU · EU
              </Badge>
              <h1 className="text-4xl font-bold leading-[1.1] md:text-5xl">
                Enterprise PDF &amp; compliance workflows — without enterprise fees.
              </h1>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                Step-by-step playbooks and automated multi-tool pipelines for IRS W-9/1099 tax prep, 4×6&quot; FBA/Shopify thermal labels, USCIS &amp; court PDF/A filings, QuickBooks statement CSVs, and HIPAA/GDPR local redaction.
              </p>
              <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/80 px-3.5 py-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 100% Client-Side &amp; Zero-Retention Workflows
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/80 px-3.5 py-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-primary" /> {TOTAL_WORKFLOWS} Ready-to-Run B2B Workflows
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 lg:px-8 max-w-5xl pt-6">
          <AdUnit placement="below-tool" />
        </div>

        <section className="container mx-auto px-4 lg:px-8 pt-10 pb-4 max-w-6xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Flagship Industry Playbooks
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground mt-1">
                High-Compliance B2B Workflows ({BUSINESS_WORKFLOWS.length})
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Interactive tool chains with privacy guarantees &amp; compliance standards
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {BUSINESS_WORKFLOWS.map((workflow) => (
              <Link
                key={workflow.slug}
                href={`/workflows/${workflow.slug}`}
                className="group section-panel rounded-2xl border border-primary/20 bg-card/90 p-6 shadow-sm transition-all hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-premium flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                      {workflow.category}
                    </span>
                    <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                      {workflow.badge}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {workflow.shortTitle}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {workflow.description}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-border/40">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                    {workflow.steps.map((step, idx) => (
                      <span key={step.id} className="inline-flex items-center gap-1">
                        {idx > 0 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                        <span className="rounded-md border border-border bg-sunken px-2 py-0.5 text-foreground">
                          {step.toolName}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-primary">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Open Playbook
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="container mx-auto px-4 lg:px-8 py-8 max-w-6xl space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Single-Upload Automation
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground mt-1">
              Multi-Step Pipeline Runners ({WORKFLOW_RECIPES.length})
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {WORKFLOW_RECIPES.map((recipe) => (
              <Link
                key={recipe.slug}
                href={`/workflows/${recipe.slug}`}
                className="group section-panel rounded-2xl border border-border/50 bg-card/85 p-6 shadow-sm transition-all hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-premium flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                      {recipe.category}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {recipe.steps.length} Steps · {recipe.badge}
                    </Badge>
                  </div>
                  <h2 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                    {recipe.title}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {recipe.description}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-border/40">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                    {recipe.steps.map((step, idx) => (
                      <span key={step.id} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                        <span className="rounded-md border border-border bg-sunken px-2 py-0.5 text-foreground">
                          {step.title}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-primary">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers3 className="w-3.5 h-3.5" />
                      Launch Pipeline Runner
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="container mx-auto px-4 lg:px-8 py-8 max-w-4xl space-y-8">
          <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-4">
            <h2 className="text-2xl font-bold text-foreground">How Multi-Step Workflow Recipes Save Time</h2>
            <p className="text-sm text-muted-foreground leading-7">
              Traditional PDF utilities require uploading a file to merge, downloading the output, opening a separate grayscale tool, downloading again, stamping Bates numbers, and finally flattening for e-filing. PdfPixels Workflow Recipes chain all intermediate Blob buffers cleanly in one tab while preserving per-stage previews before your final single download.
            </p>
          </div>

          <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-4">
            <h2 className="text-2xl font-bold text-foreground">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {hubFaqs.map((faq) => (
                <details key={faq.question} className="rounded-xl border border-border px-4 py-4 bg-sunken transition-colors open:border-primary/40 sm:px-5">
                  <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

      </main>
    </>
  );
}
