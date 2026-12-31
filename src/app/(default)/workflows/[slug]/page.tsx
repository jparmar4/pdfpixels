import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, ChevronRight, Globe2, HelpCircle, Layers3, Lock, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { AdUnit, ToolSkyscraperRail } from '@/components/ads/ad-unit';
import { Badge } from '@/components/ui/badge';
import { WorkflowPipelineRunner } from '@/components/workflows/workflow-pipeline-runner';
import { ADSENSE_REVIEW_MODE, DEFAULT_OG_IMAGE_URL, SECTION_DATES, SITE_CONTENT_UPDATED, absoluteUrl, buildSerpTitle, ensureMetaDescription, getRobotsMetadata, organizationId } from '@/lib/seo';
import { siteConfig } from '@/lib/seo-config';
import { WORKFLOW_RECIPES, getWorkflowRecipe } from '@/lib/workflow-recipes';
import { BUSINESS_WORKFLOWS, getBusinessWorkflow, type BusinessWorkflow } from '@/lib/workflows';

export const dynamicParams = false;

export function generateStaticParams() {
  return [
    ...BUSINESS_WORKFLOWS.map((w) => ({ slug: w.slug })),
    ...WORKFLOW_RECIPES.map((r) => ({ slug: r.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const businessWorkflow = getBusinessWorkflow(slug);
  if (businessWorkflow) {
    const canonicalUrl = absoluteUrl(`/workflows/${businessWorkflow.slug}`);
    return {
      title: buildSerpTitle(businessWorkflow.seoTitle),
      description: ensureMetaDescription(
        businessWorkflow.description,
        'Free browser-native workflow on PdfPixels with zero account setup.',
      ),
      alternates: {
        canonical: canonicalUrl,
        ...(ADSENSE_REVIEW_MODE ? {} : { languages: { en: canonicalUrl, 'x-default': canonicalUrl } }),
      },
      openGraph: {
        title: `${businessWorkflow.seoTitle} | ${siteConfig.name}`,
        description: businessWorkflow.description,
        url: canonicalUrl,
        type: 'website',
        siteName: siteConfig.name,
        images: [
          {
            url: DEFAULT_OG_IMAGE_URL,
            width: 1200,
            height: 630,
            alt: businessWorkflow.title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${businessWorkflow.seoTitle} | ${siteConfig.name}`,
        description: businessWorkflow.description,
        images: [DEFAULT_OG_IMAGE_URL],
      },
      robots: getRobotsMetadata(true),
    };
  }

  const recipe = getWorkflowRecipe(slug);
  if (!recipe) return {};

  const url = absoluteUrl(`/workflows/${recipe.slug}`);
  return {
    title: buildSerpTitle(`${recipe.title} – Free Workflow`),
    description: ensureMetaDescription(
      recipe.description,
      'Free multi-step workflow on PdfPixels with zero signup or watermarks.',
    ),
    alternates: {
      canonical: url,
      ...(ADSENSE_REVIEW_MODE ? {} : { languages: { en: url, 'x-default': url } }),
    },
    openGraph: {
      title: `${recipe.title} | ${siteConfig.name}`,
      description: recipe.description,
      url,
      type: 'website',
      siteName: siteConfig.name,
      images: [
        {
          url: DEFAULT_OG_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: recipe.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${recipe.title} | ${siteConfig.name}`,
      description: recipe.description,
      images: [DEFAULT_OG_IMAGE_URL],
    },
    robots: getRobotsMetadata(true),
  };
}

function BusinessWorkflowView({ workflow }: { workflow: BusinessWorkflow }) {
  const pageUrl = absoluteUrl(`/workflows/${workflow.slug}`);
  const related = workflow.relatedWorkflows
    .map((slug) => {
      const bw = getBusinessWorkflow(slug);
      if (bw) return { slug: bw.slug, category: bw.category, title: bw.title, description: bw.description };
      const rec = getWorkflowRecipe(slug);
      if (rec) return { slug: rec.slug, category: rec.category, title: rec.title, description: rec.description };
      return null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const companionRunner = workflow.companionRunnerSlug ? getWorkflowRecipe(workflow.companionRunnerSlug) : undefined;

  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        '@id': `${pageUrl}#howto`,
        name: workflow.title,
        description: workflow.heroSummary,
        totalTime: workflow.estimatedTime,
        datePublished: SECTION_DATES.workflowsPublished.toISOString(),
        dateModified: SITE_CONTENT_UPDATED.toISOString(),
        tool: [{ '@type': 'HowToTool', name: 'PdfPixels' }],
        step: workflow.steps.map((step, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: step.title,
          text: step.description,
          url: absoluteUrl(`/tools/${step.toolSlug}`),
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: workflow.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Business Workflows', item: absoluteUrl('/workflows') },
          { '@type': 'ListItem', position: 3, name: workflow.shortTitle, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph).replace(/</g, '\\u003c') }}
      />
      <main id="main-content" className="min-h-screen bg-background text-foreground pb-14">
        <nav aria-label="Breadcrumb" className="container mx-auto px-4 lg:px-8 pt-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <li><Link href="/" className="hover:text-primary">Home</Link></li>
            <li aria-hidden="true"><ChevronRight className="w-3.5 h-3.5 opacity-60" /></li>
            <li><Link href="/workflows" className="hover:text-primary">Business Workflows</Link></li>
            <li aria-hidden="true"><ChevronRight className="w-3.5 h-3.5 opacity-60" /></li>
            <li><span className="font-medium text-foreground" aria-current="page">{workflow.shortTitle}</span></li>
          </ol>
        </nav>

        <section className="container mx-auto px-4 lg:px-8 pt-6 pb-8 max-w-5xl space-y-5">
          <div className="text-center space-y-3">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              <Workflow className="w-3.5 h-3.5" />
              <span>{workflow.category} · {workflow.badge}</span>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight text-foreground leading-[1.12]">
              {workflow.title}
            </h1>
            <p className="text-sm md:text-base text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              {workflow.heroSummary}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {workflow.targetMarkets.map((market) => (
                <span
                  key={market}
                  className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/80 px-3 py-1 text-[11px] font-semibold text-muted-foreground"
                >
                  <Globe2 className="w-3 h-3 text-primary" />
                  {market}
                </span>
              ))}
            </div>
          </div>

          {/* Compliance & Privacy Architecture Callout */}
          <aside className="rounded-3xl border border-emerald-500/30 bg-emerald-500/[0.06] p-6 md:p-7 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
                <Lock className="w-4 h-4 shrink-0" />
                <span>{workflow.complianceCallout.title}</span>
              </div>
              <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-300">
                {workflow.complianceCallout.standard}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">
              {workflow.complianceCallout.summary}
            </p>
            <ul className="grid gap-2 sm:grid-cols-3 pt-1">
              {workflow.complianceCallout.guarantees.map((guarantee) => (
                <li key={guarantee} className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{guarantee}</span>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        {/* Step-by-Step Interactive Tool Chain */}
        <section className="container mx-auto px-4 lg:px-8 max-w-5xl py-2 space-y-6">
          <div className="section-panel rounded-[2rem] border border-border/50 bg-card/80 p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-4">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Layers3 className="w-5 h-5 text-primary" />
                  {workflow.steps.length}-Step Guided Interactive Workflow
                </h2>
                <p className="text-xs md:text-sm text-muted-foreground mt-1">
                  Launch each tool directly with zero signup, no watermarks, and transparent processing guarantees.
                </p>
              </div>
              <div className="text-xs font-medium text-muted-foreground">
                <span className="font-semibold text-foreground">Limits:</span> {workflow.fileLimits}
              </div>
            </div>

            <ol className="space-y-4">
              {workflow.steps.map((step, i) => (
                <li
                  key={step.id}
                  id={`step-${step.id}`}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-border/50 bg-background/75 p-5 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-xs">
                      {i + 1}
                    </span>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                        <Badge
                          variant="outline"
                          className={
                            step.execution === 'client'
                              ? 'text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                              : 'text-[10px]'
                          }
                        >
                          {step.execution === 'client' ? '100% Browser Private' : 'TLS 1.3 Auto-Purge'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                      <p className="text-xs font-medium text-primary/90">Output: {step.outputOutcome}</p>
                    </div>
                  </div>
                  <Link
                    href={`/tools/${step.toolSlug}`}
                    className="btn-premium inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-[1.02]"
                  >
                    Launch {step.toolName}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </li>
              ))}
            </ol>

            {companionRunner && (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      Want single-upload automated execution?
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Try our automated {companionRunner.steps.length}-step runner: {companionRunner.shortTitle}.
                    </p>
                  </div>
                </div>
                <Link
                  href={`/workflows/${companionRunner.slug}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/30 bg-background px-4 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors"
                >
                  Open Automated Runner <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {workflow.highlights.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5 rounded-full bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <AdUnit placement="below-tool" className="my-6" eager />
        </div>

        {/* Direct Q&A FAQs + Related Workflows */}
        <section className="container mx-auto px-4 lg:px-8 max-w-4xl py-6 space-y-10">
          <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              Frequently Asked Questions
            </h2>
            <dl className="space-y-3">
              {workflow.faqs.map((faq) => (
                <div key={faq.question} className="rounded-xl border border-border/50 px-5 py-4 bg-background/60">
                  <dt className="text-sm font-bold text-foreground">{faq.question}</dt>
                  <dd className="mt-2 text-sm leading-6 text-muted-foreground">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </div>

          {related.length > 0 && (
            <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-foreground">Related Business Workflows</h2>
                <Link href="/workflows" className="text-xs font-semibold text-primary hover:underline">
                  All Business Workflows →
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/workflows/${rel.slug}`}
                    className="rounded-2xl border border-border/50 bg-background/70 p-4 hover:border-primary/40 transition-colors"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{rel.category}</p>
                    <p className="text-sm font-bold text-foreground mt-1">{rel.title}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{rel.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

export default async function WorkflowDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const businessWorkflow = getBusinessWorkflow(slug);
  if (businessWorkflow) {
    return <BusinessWorkflowView workflow={businessWorkflow} />;
  }

  const recipe = getWorkflowRecipe(slug);
  if (!recipe) {
    notFound();
  }

  const pageUrl = absoluteUrl(`/workflows/${recipe.slug}`);
  const related = recipe.relatedWorkflows
    .map((s) => getWorkflowRecipe(s))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: recipe.title,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: pageUrl,
      description: recipe.description,
      isAccessibleForFree: true,
      inLanguage: 'en-US',
      image: {
        '@type': 'ImageObject',
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
      },
      dateModified: SITE_CONTENT_UPDATED.toISOString(),
      provider: {
        '@id': organizationId(),
      },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `How to run ${recipe.title}`,
      description: recipe.heroSummary,
      totalTime: 'PT1M',
      step: recipe.steps.map((step, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: step.title,
        text: step.subtitle,
        url: `${pageUrl}#step-${step.id}`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Workflows', item: absoluteUrl('/workflows') },
        { '@type': 'ListItem', position: 3, name: recipe.shortTitle, item: pageUrl },
      ],
    },
    ...(recipe.faqs.length > 0
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: recipe.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ]
      : []),
  ];

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          data-updated={SITE_CONTENT_UPDATED.toISOString()}
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
      ))}
      <main id="main-content" className="min-h-screen bg-background text-foreground pb-14">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="container mx-auto px-4 lg:px-8 pt-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <li><Link href="/" className="hover:text-primary">Home</Link></li>
            <li aria-hidden="true"><ChevronRight className="w-3.5 h-3.5 opacity-60" /></li>
            <li><Link href="/workflows" className="hover:text-primary">Workflows</Link></li>
            <li aria-hidden="true"><ChevronRight className="w-3.5 h-3.5 opacity-60" /></li>
            <li><span className="font-medium text-foreground">{recipe.shortTitle}</span></li>
          </ol>
        </nav>

        {/* Header */}
        <section className="container mx-auto px-4 lg:px-8 pt-6 pb-4 max-w-5xl text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <Workflow className="w-3.5 h-3.5" />
            {recipe.category} · {recipe.steps.length}-Step Recipe
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            {recipe.title}
          </h1>
          <p className="text-sm md:text-base text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            {recipe.heroSummary}
          </p>
        </section>

        <section className="container mx-auto px-4 lg:px-8 py-4">
          <WorkflowPipelineRunner slug={recipe.slug} />
        </section>

        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <AdUnit placement="below-tool" className="my-6" eager />
        </div>

        {/* Step-by-Step Architecture & Individual Tool Links */}
        <section className="container mx-auto px-4 lg:px-8 max-w-4xl py-6 space-y-10">
          <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-5">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Layers3 className="w-5 h-5 text-primary" />
              How to Use This {recipe.steps.length}-Step Pipeline
            </h2>
            <ol className="space-y-4">
              {recipe.steps.map((step, i) => (
                <li
                  key={step.id}
                  id={`step-${step.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/40 bg-background/65 px-4 py-3.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{step.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{step.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] uppercase">{step.execution}</Badge>
                    <Link
                      href={`/tools/${step.toolSlug}`}
                      className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                    >
                      Open single tool <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap gap-2 pt-2">
              {recipe.highlights.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5 rounded-full bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          {recipe.faqs.length > 0 && (
            <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-4">
              <h2 className="text-xl font-bold text-foreground">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {recipe.faqs.map((faq) => (
                  <details key={faq.question} className="rounded-xl border border-border/50 px-5 py-4 bg-background/60">
                    <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}

          {related.length > 0 && (
            <div className="section-panel rounded-[2rem] border border-border/50 bg-card/75 p-6 md:p-8 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-foreground">Related Workflow Recipes</h2>
                <Link href="/workflows" className="text-xs font-semibold text-primary hover:underline">
                  All {BUSINESS_WORKFLOWS.length + WORKFLOW_RECIPES.length} Business Workflows →
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/workflows/${rel.slug}`}
                    className="rounded-2xl border border-border/50 bg-background/70 p-4 hover:border-primary/40 transition-colors"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{rel.category}</p>
                    <p className="text-sm font-bold text-foreground mt-1">{rel.title}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{rel.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        <ToolSkyscraperRail />
      </main>
    </>
  );
}
