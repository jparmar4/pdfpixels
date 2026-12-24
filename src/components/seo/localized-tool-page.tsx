import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ToolPageClient } from '@/components/layout/tool-page-client';
import { AdUnit } from '@/components/ads/ad-unit';
import { hasInlineFileUploadAd } from '@/lib/tool-upload-layout';
import { SetHtmlLang } from '@/components/seo/set-html-lang';
import {
  getLocalePack,
  getLocalizedTool,
  LOCALIZED_TOOL_SLUGS,
  LOCALIZED_LOCALES,
  toolLanguageAlternates,
  type LocaleCode,
} from '@/lib/localized-tools';
import { getToolBySlug } from '@/lib/tools-data';
import { getToolRatingSummary, MIN_RATINGS_FOR_SCHEMA } from '@/lib/tool-ratings';
import { siteConfig } from '@/lib/seo-config';
import { ADSENSE_REVIEW_MODE, absoluteUrl, buildSerpTitle, ensureMetaDescription, getRobotsMetadata, organizationId, websiteId } from '@/lib/seo';

const LOCALIZED_DESC_TAILS: Record<LocaleCode, string[]> = {
  de: [
    'Kostenlos im Browser, ohne Anmeldung und ohne Wasserzeichen. Funktioniert auf Smartphone und Computer.',
    'Kostenlos im Browser, ohne Anmeldung und ohne Wasserzeichen.',
    'Kostenlos im Browser, ohne Anmeldung.',
    'Ohne Anmeldung nutzbar.',
    'Kostenlos.',
    'Gratis.',
  ],
  fr: [
    'Gratuit dans le navigateur, sans inscription ni filigrane. Fonctionne sur mobile et ordinateur.',
    'Gratuit dans le navigateur, sans inscription ni filigrane.',
    'Gratuit dans le navigateur, sans inscription.',
    'Sans inscription.',
    'Gratuit.',
    'En ligne.',
  ],
  es: [
    'Gratis en tu navegador, sin registro ni marcas de agua. Funciona en el móvil y el ordenador.',
    'Gratis en tu navegador, sin registro ni marcas de agua.',
    'Gratis en tu navegador, sin registro.',
    'Sin registro.',
    'Gratis.',
    'Online.',
  ],
  pt: [
    'Grátis no navegador, sem cadastro nem marca d’água. Funciona no telemóvel e no computador.',
    'Grátis no navegador, sem cadastro nem marca d’água.',
    'Grátis no navegador, sem cadastro.',
    'Sem cadastro.',
    'Grátis.',
    'Online.',
  ],
  it: [
    'Gratis nel browser, senza registrazione né filigrane. Funziona su smartphone e computer.',
    'Gratis nel browser, senza registrazione né filigrane.',
    'Gratis nel browser, senza registrazione.',
    'Senza registrazione.',
    'Gratis.',
    'Online.',
  ],
  nl: [
    'Gratis in je browser, zonder account of watermerk. Werkt op telefoon en computer.',
    'Gratis in je browser, zonder account of watermerk.',
    'Gratis in je browser, zonder account.',
    'Zonder account.',
    'Gratis.',
    'Online.',
  ],
  jp: [
    '登録やソフトのインストール不要・透かしなしで完全無料。PCやスマホの最新ブラウザ上で安全に処理でき、一時ファイルも完了後すぐ自動削除されます。申請書類にも使えます。',
    '登録不要・透かしなしで無料。スマホとパソコンのブラウザで使え、申請書類の作成にも便利です。',
    '登録不要・透かしなしで無料。スマホとパソコンのブラウザで使えます。',
    '登録不要で無料。ブラウザですぐ使えます。',
    '無料です。',
  ],
};

function buildLocalizedDescription(locale: LocaleCode, rawDesc: string): string {
  return ensureMetaDescription(rawDesc, LOCALIZED_DESC_TAILS[locale], 150, 160);
}

export function localizedMetadata(locale: LocaleCode, slug: string): Metadata {
  const copy = getLocalizedTool(locale, slug);
  const languages = toolLanguageAlternates(slug);
  if (!copy) return {};
  const pack = getLocalePack(locale);
  const canonicalUrl = absoluteUrl(`/${locale}/tools/${slug}`);
  const ogImageUrl = absoluteUrl(`/tools/${slug}/opengraph-image${locale !== 'jp' ? `?lang=${locale}` : ''}`);
  const enrichedDescription = buildLocalizedDescription(locale, copy.description);
  return {
    title: buildSerpTitle(copy.title),
    description: enrichedDescription,
    alternates: {
      canonical: canonicalUrl,
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      title: copy.title,
      description: enrichedDescription,
      url: canonicalUrl,
      siteName: siteConfig.name,
      locale: pack.ogLocale,
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: copy.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.title,
      description: enrichedDescription,
      images: [ogImageUrl],
    },
    robots: getRobotsMetadata(!ADSENSE_REVIEW_MODE),
  };
}

export async function LocalizedToolPage({ locale, slug }: { locale: LocaleCode; slug: string }) {
  const copy = getLocalizedTool(locale, slug);
  const tool = getToolBySlug(slug);
  if (!copy || !tool) notFound();
  const ratingSummary = await getToolRatingSummary(tool.slug);
  const pack = getLocalePack(locale);
  const siblings = LOCALIZED_TOOL_SLUGS.filter((item) => item !== slug);
  const pageUrl = absoluteUrl(`/${locale}/tools/${slug}`);
  const ogImageUrl = absoluteUrl(`/tools/${slug}/opengraph-image${locale !== 'jp' ? `?lang=${locale}` : ''}`);
  const hubUrl = absoluteUrl(`/${locale}`);
  const faqs = copy.faqs?.length ? copy.faqs : pack.buildFaqs(copy);
  const localeDisplayNames: Record<LocaleCode, string> = {
    de: 'Deutsch',
    fr: 'Français',
    jp: '日本語',
    es: 'Español',
    pt: 'Português',
    it: 'Italiano',
    nl: 'Nederlands',
  };

  const localizedSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: copy.title,
      description: copy.description,
      inLanguage: pack.htmlLang,
      isPartOf: { '@id': websiteId() },
      publisher: { '@id': organizationId() },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: ogImageUrl,
        width: 1200,
        height: 630,
      },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', 'h2', 'p', 'ol'],
      },
      mainEntity: {
        '@id': `${pageUrl}#software`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': `${pageUrl}#software`,
      name: copy.name,
      description: copy.description,
      url: pageUrl,
      image: ogImageUrl,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      inLanguage: pack.htmlLang,
      isPartOf: { '@id': websiteId() },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
      provider: {
        '@id': organizationId(),
      },
      ...(ratingSummary.ratingCount >= MIN_RATINGS_FOR_SCHEMA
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
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: copy.howTitle,
      description: copy.intro,
      inLanguage: pack.htmlLang,
      isPartOf: { '@id': websiteId() },
      publisher: { '@id': organizationId() },
      step: copy.steps.map((step, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: `${pack.stepPrefix} ${idx + 1}`,
        text: step,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: pack.htmlLang,
      isPartOf: { '@id': websiteId() },
      publisher: { '@id': organizationId() },
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: pack.homeLabel, item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: pack.hubLabel, item: hubUrl },
        { '@type': 'ListItem', position: 3, name: copy.name, item: pageUrl },
      ],
    },
  ];

  return (
    <main
      id="main-content"
      lang={pack.htmlLang}
      className={
        locale === 'jp'
          ? "[font-family:var(--font-inter),'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',Meiryo,sans-serif]"
          : undefined
      }
    >
      <SetHtmlLang lang={pack.htmlLang} />
      {localizedSchemas.map((schema, index) => (
        <script
          key={`loc-schema-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
      ))}
      <div className="container mx-auto max-w-5xl px-4 pt-5 lg:px-8 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 flex-wrap">
          <Link href="/" className="hover:text-foreground transition-colors">{pack.homeLabel}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${locale}`} className="hover:text-foreground transition-colors">{pack.hubLabel}</Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-foreground">{copy.name}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/tools/${slug}`}
            hrefLang="en"
            className="rounded-full border border-border/60 bg-background/80 px-2.5 py-0.5 text-[11px] font-medium hover:border-primary/40 hover:text-primary transition-colors"
          >
            {pack.englishLabel}
          </Link>
          {LOCALIZED_LOCALES.map((item) => (
            <Link
              key={item}
              href={`/${item}/tools/${slug}`}
              hrefLang={getLocalePack(item).hreflang}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                item === locale
                  ? 'border-primary/50 bg-primary/10 text-primary font-semibold'
                  : 'border-border/60 bg-background/80 hover:border-primary/40 hover:text-primary'
              }`}
            >
              {localeDisplayNames[item]}
            </Link>
          ))}
        </div>
      </div>

      {/* Above-the-fold in-flow companion 160x600 rail on 1280px+ Tier-1/2 desktop sessions (zero overlap) */}
      <div className="mx-auto w-full max-w-[1440px] xl:grid xl:grid-cols-[minmax(0,1fr)_188px] xl:gap-5 xl:items-start xl:px-4">
        <div className="min-w-0">
          <ToolPageClient toolId={tool.id} toolName={copy.name} toolDescription={copy.description} locale={locale} />
          {/* Engagement + Monetization Studio Dock: avoid duplicating 300x250 when FileUpload mounts it inline */}
          <div className="container mx-auto px-4 lg:px-8 max-w-5xl my-3">
            {(() => {
              const showDockRect = !hasInlineFileUploadAd(tool.id);
              return (
                <div
                  className={`grid gap-5 rounded-3xl border border-border/55 bg-card/80 p-4 sm:p-5 shadow-soft backdrop-blur-sm ${
                    showDockRect ? 'md:grid-cols-[minmax(0,1fr)_324px] md:items-center' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-3">
                    <p className="inline-flex items-center rounded-full border border-primary/20 bg-primary/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                      {pack.hubLabel}
                    </p>
                    <p className="text-lg font-extrabold tracking-tight text-foreground">{pack.relatedHeading}</p>
                    <nav className={`grid gap-2 sm:grid-cols-2 ${showDockRect ? '' : 'lg:grid-cols-4'}`}>
                      {siblings.slice(0, 4).map((item) => (
                        <Link
                          key={`near-${item}`}
                          href={`/${locale}/tools/${item}`}
                          className="group flex items-center justify-between gap-2 rounded-2xl border border-border/55 bg-background/80 px-3.5 py-2.5 text-xs font-bold text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-sm"
                        >
                          <span className="truncate">{getLocalizedTool(locale, item)?.name}</span>
                          <span className="text-muted-foreground group-hover:text-primary" aria-hidden="true">→</span>
                        </Link>
                      ))}
                    </nav>
                  </div>
                  {showDockRect && <AdUnit placement="tool-rectangle" eager />}
                </div>
              );
            })()}
          </div>
        </div>
        <aside
          aria-label={pack.relatedHeading}
          className="hidden xl:block xl:sticky xl:top-20 xl:pt-2"
        >
          <AdUnit placement="sidebar" slotVariant="workspace" eager minViewportWidth={1280} />
        </aside>
      </div>

      <article className="container mx-auto max-w-6xl px-4 lg:px-8 py-10">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_324px] lg:gap-8 lg:items-start">
          <div className="min-w-0 space-y-10">
            <section className="rounded-[2rem] border border-border/60 bg-card/75 p-6 md:p-8 shadow-soft space-y-5">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">{copy.howTitle}</h2>
              <p className="text-sm md:text-base leading-7 text-muted-foreground">{copy.intro}</p>
              <ol className="grid gap-3 md:grid-cols-3 pt-2">
                {copy.steps.map((step, idx) => (
                  <li key={step} className="rounded-2xl border border-border/50 bg-background/80 p-4 text-sm leading-6 text-foreground">
                    <span className="mb-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary mr-2">
                      {idx + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="rounded-xl border border-border/50 bg-muted/35 px-4 py-3 text-xs md:text-sm leading-6 text-muted-foreground">
                {pack.limitNote}
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold tracking-tight text-foreground">{pack.featuresTitle}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {pack.featureCards.map((card) => (
                  <div key={card.title} className="rounded-2xl border border-border/60 bg-card/70 p-5 shadow-soft">
                    <h3 className="text-sm font-bold text-foreground">{card.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">{card.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <AdUnit placement="native" className="py-1" />

            <section className="grid gap-6 md:grid-cols-12 items-start">
              <div className="md:col-span-5 rounded-2xl border border-border/60 bg-card/75 p-6 shadow-soft space-y-4">
                <h2 className="text-lg font-bold text-foreground">{pack.specsTitle}</h2>
                <dl className="divide-y divide-border/50 text-xs">
                  {pack.specsRows.map((row) => (
                    <div key={row.label} className="py-3 flex flex-col gap-1">
                      <dt className="font-semibold text-foreground">{row.label}</dt>
                      <dd className="text-muted-foreground">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="md:col-span-7 rounded-2xl border border-border/60 bg-card/75 p-6 shadow-soft space-y-4">
                <h2 className="text-lg font-bold text-foreground">{pack.faqTitle}</h2>
                <div className="divide-y divide-border/50">
                  {faqs.map((faq) => (
                    <details key={faq.question} open className="group py-3">
                      <summary className="cursor-pointer list-none font-semibold text-sm text-foreground flex items-center justify-between gap-3">
                        <span>{faq.question}</span>
                        <span className="text-primary text-xs shrink-0">+</span>
                      </summary>
                      <p className="mt-2 text-xs md:text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-border/60 bg-background/80 p-6 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{pack.relatedHeading}</p>
                <nav className="flex flex-wrap gap-2 text-xs">
                  {siblings.map((item) => (
                    <Link
                      key={item}
                      className="rounded-full border border-border/60 bg-card/80 px-3 py-1.5 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                      href={`/${locale}/tools/${item}`}
                    >
                      {getLocalizedTool(locale, item)?.name}
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="space-y-2 border-t border-border/40 pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{pack.languagesHeading}</p>
                <nav className="flex flex-wrap gap-3 text-xs">
                  <Link className="font-semibold text-primary hover:underline" href={`/tools/${slug}`}>
                    {pack.englishLabel}
                  </Link>
                  {LOCALIZED_LOCALES
                    .filter((item) => item !== locale)
                    .map((item) => (
                      <Link key={item} className="font-semibold text-primary hover:underline" href={`/${item}/tools/${slug}`}>
                        {localeDisplayNames[item]}
                      </Link>
                    ))}
                </nav>
              </div>
            </section>
          </div>

          <aside
            className="hidden lg:block lg:sticky lg:top-24 space-y-5"
            aria-label={pack.relatedHeading}
          >
            <AdUnit placement="sidebar" slotVariant="editorial" minViewportWidth={1024} />
            <div className="rounded-2xl border border-border/60 bg-card/85 p-5 shadow-soft backdrop-blur-sm space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                {pack.hubLabel}
              </p>
              <nav className="space-y-2" aria-label={pack.relatedHeading}>
                {siblings.slice(0, 5).map((item) => (
                  <Link
                    key={`side-${item}`}
                    href={`/${locale}/tools/${item}`}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-border/40 bg-background/60 px-3 py-2 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    <span className="truncate">{getLocalizedTool(locale, item)?.name}</span>
                    <span className="text-muted-foreground group-hover:text-primary" aria-hidden="true">-&gt;</span>
                  </Link>
                ))}
              </nav>
            </div>
          </aside>
        </div>
      </article>
    </main>
  );
}
