import Link from 'next/link';
import { TOOL_COUNTS, allTools, toolCategories } from '@/lib/tools-data';
import { geoRegions } from '@/lib/geo-data';
import { ADSENSE_REVIEW_MODE } from '@/lib/seo';
import { organizationData } from '@/lib/seo-config';
import {
  getChromeDictionary,
  localeCategoryHref,
  localeHubHref,
  localeToolHref,
  localeToolName,
} from '@/lib/locale-chrome';
import { localeCategoryName, localeFooterToolName, localeRegionName } from '@/lib/locale-chrome-extra';
import { FooterNewsletterForm } from './footer-client';
import { BrandMark } from './brand-mark';

const toolLinkIds = [
  'pdf-compress',
  'pdf-to-word',
  'bank-statement-to-excel',
  'pdf-merge',
  'pdf-split',
  'image-to-pdf',
  'compress',
  'remove-background',
];

export function Footer({ lang = 'en' }: { lang?: string }) {
  const chrome = getChromeDictionary(lang);
  const currentYear = new Date().getFullYear();
  const homeHref = localeHubHref(lang);

  const toolLinks = [
    { name: chrome.allPdfToolsShort(TOOL_COUNTS.pdf), href: lang === 'en' ? '/pdf-tools' : homeHref },
    ...toolLinkIds
      .map((id) => allTools.find((tool) => tool.id === id))
      .filter((t): t is NonNullable<typeof t> => t != null)
      .map((tool) => ({
        name: localeToolName(lang, tool.slug, tool.name),
        href: localeToolHref(lang, tool.slug),
      })),
  ];

  const categoryColumns = toolCategories
    .filter((cat) => cat.id !== 'most-used')
    .slice(0, 3)
    .map((cat) => ({
      title: localeCategoryName(lang, cat.id, cat.name),
      links: cat.tools.slice(0, 5).map((tool) => ({
        name: localeFooterToolName(lang, tool.slug, localeToolName(lang, tool.slug, tool.name)),
        href: localeToolHref(lang, tool.slug),
      })),
    }));

  const legalLinks = [
    { name: chrome.aboutUs, href: '/about' },
    { name: chrome.brandKit, href: '/brand' },
    { name: chrome.contactUs, href: '/contact' },
    { name: chrome.guidesBlog, href: '/blog' },
    { name: chrome.freePricing, href: '/pricing' },
    { name: chrome.privacyPolicy, href: '/privacy' },
    { name: chrome.processingMap, href: '/privacy#processing-matrix' },
    { name: chrome.cookiePolicy, href: '/privacy#cookies' },
    { name: chrome.terms, href: '/terms' },
    { name: chrome.disclaimer, href: '/disclaimer' },
    { name: chrome.dmca, href: '/dmca' },
    { name: chrome.apiDocs, href: '/api-docs' },
    { name: chrome.mcpHub, href: '/mcp' },
    { name: chrome.llmsIndex, href: '/llms.txt' },
    { name: chrome.openApi, href: '/openapi.json' },
  ];

  const categoryLinks = toolCategories.map((cat) => ({
    id: cat.id,
    name: localeCategoryName(lang, cat.id, cat.name),
    href: localeCategoryHref(lang, cat.id),
  }));

  const regionLinks = ADSENSE_REVIEW_MODE
    ? []
    : geoRegions
        .filter((region) => region.code !== 'in')
        .map((region) => ({
          name: localeRegionName(lang, region.code, region.name),
          href: `/${region.code}`,
        }));

  const guideLinks = [
    { name: chrome.workflows, href: '/workflows' },
    { name: chrome.embedTools, href: '/embed' },
    { name: chrome.templates, href: '/templates' },
    { name: chrome.glossary, href: '/glossary' },
    ...(ADSENSE_REVIEW_MODE ? [] : [{ name: chrome.compare, href: '/compare' }]),
    { name: chrome.useCases, href: '/use-cases' },
    { name: chrome.research, href: '/research' },
    { name: chrome.benchmark, href: '/benchmarks/client-side-vs-cloud-pdf-tools' },
    { name: chrome.pdfSizeResearch, href: '/research/pdf-size-limits-2026' },
    { name: chrome.jpegBenchmark, href: '/research/compression-benchmark-2026' },
    { name: chrome.blogTutorials, href: '/blog' },
  ];

  return (
    <footer className="site-footer-uhd relative mt-auto border-t border-border/50 bg-card/70">
      {/* ── CTA Banner with Newsletter ── */}
      <div className="container mx-auto px-4 py-10 lg:px-8">
        <div className="footer-cta-panel relative overflow-hidden rounded-3xl p-6 md:p-10">
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="eyebrow-pill">
                {chrome.documentSuite}
              </p>
              <p className="font-display text-balance text-2xl font-bold leading-tight tracking-[-0.03em] text-foreground md:text-[2rem]">
                {chrome.footerHeadline}
              </p>
              <p className="text-sm leading-6 text-muted-foreground">
                {chrome.footerIntro(TOOL_COUNTS.totalPlus)}
              </p>
              <FooterNewsletterForm lang={lang} />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={lang === 'en' ? '/pdf-tools' : homeHref} className="btn-premium inline-flex h-11 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold">
                {chrome.explorePdfTools(TOOL_COUNTS.pdf)} <span aria-hidden="true">→</span>
              </Link>
              <Link
                href={lang === 'en' ? '/tools' : homeHref}
                className="btn-surface inline-flex h-11 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold hover:text-primary"
              >
                {chrome.allToolsDirectory}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer Columns ── */}
      <div className="border-t border-border/70">
        <div className="container mx-auto px-4 py-12 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(5,minmax(0,1fr))]">
            {/* Brand Column */}
            <div className="space-y-4 sm:col-span-2 lg:col-span-1">
              <Link href={homeHref} className="inline-flex items-center gap-2.5">
                <BrandMark className="h-10 w-10" />
                <div>
                  <p className="font-display text-lg font-bold leading-tight tracking-[-0.035em] text-foreground">PdfPixels</p>
                  <p className="text-[11px] font-medium text-muted-foreground">{chrome.privateToolsTagline}</p>
                </div>
              </Link>

              <p className="max-w-sm text-sm leading-6 text-muted-foreground">
                {chrome.brandBlurb}
              </p>

              <FooterContactInfo />
            </div>

            <FooterColumn title={chrome.popularTools} links={toolLinks} />

            {categoryColumns.map((col) => (
              <FooterColumn key={col.title} title={col.title} links={col.links} />
            ))}

            <FooterColumn title={chrome.companyLegal} links={legalLinks} />
          </div>

          {!ADSENSE_REVIEW_MODE && regionLinks.length > 0 && (
            <div className="mt-10 border-t border-border/70 pt-8">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
                {chrome.regions}
              </h3>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
                {regionLinks.map((link) => (
                  <li key={`Regions-${link.href}`}>
                    <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* ── Category & Guide index ── */}
        <div className="border-t border-border/70">
          <div className="container mx-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0 px-4 py-2 text-xs text-muted-foreground lg:px-8">
            <span className="font-semibold uppercase tracking-wider">{chrome.categories}</span>
            {categoryLinks.map((link, i) => (
              <span key={link.id}>
                {i > 0 && <span aria-hidden="true" className="mr-2 text-border">·</span>}
                <Link href={link.href} className="inline-flex min-h-6 items-center hover:text-primary">
                  {link.name}
                </Link>
              </span>
            ))}
            <span aria-hidden="true" className="mx-1 text-border">|</span>
            {guideLinks.map((link, i) => (
              <span key={link.href}>
                {i > 0 && <span aria-hidden="true" className="mr-2 text-border">·</span>}
                <Link href={link.href} className="inline-flex min-h-6 items-center hover:text-primary">
                  {link.name}
                </Link>
              </span>
            ))}
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="border-t border-border/70">
          <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row lg:px-8">
            <p>&copy; {currentYear} PdfPixels. {chrome.allRights}</p>
            <a href="#main-content" className="font-medium hover:text-primary">
              {chrome.backToTop}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterContactInfo() {
  return (
    <p className="text-xs text-muted-foreground">
      <a href={`mailto:${organizationData.email}`} className="hover:text-primary">
        {organizationData.email}
      </a>
      {' · '}
      <a href={organizationData.telephoneHref} className="hover:text-primary">
        {organizationData.telephone}
      </a>
    </p>
  );
}

function FooterColumn({ title, links }: { title: string; links: Array<{ name: string; href: string }> }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">{title}</h3>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={`${title}-${link.href}`}>
            <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
