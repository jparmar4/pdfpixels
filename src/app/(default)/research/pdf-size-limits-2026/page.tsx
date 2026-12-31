import type { Metadata } from 'next';
import Link from 'next/link';
import { AdUnit } from '@/components/ads/ad-unit';
import { SitePageShell } from '@/components/layout/site-page-shell';
import { CiteResearchBox } from '@/components/research/cite-research-box';
import { PortalSizeLimitsChart } from '@/components/research/research-charts';
import { absoluteUrl, DEFAULT_OG_IMAGE_URL, SITE_CONTENT_UPDATED, ensureMetaDescription, getRobotsMetadata, organizationId } from '@/lib/seo';
import { siteConfig } from '@/lib/seo-config';
import { platformLimits } from '@/lib/limits';

export const metadata: Metadata = {
  title: 'PDF File Size Limits for Email & Portals (2026)',
  description: ensureMetaDescription(
    'Official file size limits: Gmail, Outlook.com and Yahoo allow 25MB, USCIS 12MB, and IRCC 4–5MB. Each figure links to its source.',
  ),
  alternates: {
    canonical: '/research/pdf-size-limits-2026',
  },
  openGraph: {
    title: 'Email & Portal File Size Limits 2026 (Gmail, Outlook, Forms)',
    description:
      'Official file size limits: Gmail, Outlook.com and Yahoo allow 25MB, USCIS 12MB, and IRCC 4–5MB. Each figure links to its source.',
    url: absoluteUrl('/research/pdf-size-limits-2026'),
    type: 'article',
    publishedTime: '2026-09-20T00:00:00.000Z',
    modifiedTime: SITE_CONTENT_UPDATED.toISOString(),
    siteName: siteConfig.name,
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'Email & Portal File Size Limits 2026',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Email & Portal File Size Limits 2026 (Gmail, Outlook, Forms)',
    description:
      'Official file size limits: Gmail, Outlook.com and Yahoo allow 25MB, USCIS 12MB, and IRCC 4–5MB. Each figure links to its source.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
  robots: getRobotsMetadata(true),
  other: {
    'article:published_time': '2026-09-20T00:00:00.000Z',
    'article:modified_time': SITE_CONTENT_UPDATED.toISOString(),
  },
};

const faqs = [
  {
    question: 'What is the Gmail attachment size limit?',
    answer:
      'Personal Gmail accounts allow 25 MB of attachments per message. Above that, Gmail inserts a Google Drive link. Google Workspace administrators set their own limits.',
  },
  {
    question: 'What is the Outlook attachment size limit?',
    answer:
      'Microsoft lists 25 MB for Outlook.com. A separate Microsoft article gives 20 MB for internet accounts in the classic Outlook desktop app. For work accounts, administrators set the limit.',
  },
  {
    question: 'Why do job and government portals reject my PDF even though it sent fine by email?',
    answer:
      'Portals set their own limits, which are often lower than email. IRCC allows 4–5 MB per file and USCIS allows 12 MB. Some exam and job forms allow only a few hundred KB.',
  },
  {
    question: 'How small can a readable PDF get?',
    answer:
      'A 1–3 page text PDF can live under 300 KB comfortably. Single-page forms can reach 100 KB. Multi-page color scans realistically bottom out around 500 KB–1 MB before text suffers — split pages first, then compress.',
  },
];

export default function ResearchPage() {
  const url = absoluteUrl('/research/pdf-size-limits-2026');
  const l = platformLimits;

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Email & Portal File Size Limits 2026',
      description:
        'Sourced reference for email and immigration portal file size limits.',
      url,
      mainEntityOfPage: url,
      datePublished: '2026-09-20',
      dateModified: SITE_CONTENT_UPDATED.toISOString(),
      image: {
        '@type': 'ImageObject',
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
      },
      isAccessibleForFree: true,
      author: { '@id': organizationId() },
      publisher: { '@id': organizationId() },
      inLanguage: 'en',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      '@id': `${url}#dataset`,
      name: 'Email & Portal File Size Limits 2026 Reference Dataset',
      description:
        'Sourced dataset of email attachment limits (Gmail, Outlook, Yahoo Mail) and immigration portal upload limits (USCIS, IRCC).',
      url,
      creator: { '@id': organizationId() },
      publisher: { '@id': organizationId() },
      datePublished: '2026-09-20',
      dateModified: SITE_CONTENT_UPDATED.toISOString(),
      temporalCoverage: '2026',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      isAccessibleForFree: true,
      inLanguage: 'en',
      distribution: [
        {
          '@type': 'DataDownload',
          encodingFormat: 'text/csv',
          contentUrl: absoluteUrl('/data/email-portal-pdf-size-limits-2026.csv'),
        },
        {
          '@type': 'DataDownload',
          encodingFormat: 'application/json',
          contentUrl: absoluteUrl('/data/email-portal-pdf-size-limits-2026.json'),
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Research & Datasets', item: absoluteUrl('/research') },
        { '@type': 'ListItem', position: 3, name: 'File Size Limits 2026', item: url },
      ],
    },
  ];

  return (
    <>
      {schemas.map((schema, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      ))}
      <SitePageShell
        eyebrow="Research · Updated 2026"
        title="Email & portal file size limits, in one table."
        description="The numbers portals print in bold — Gmail, Outlook, job forms, and government uploads — plus the exact PdfPixels workflow that makes a file fit."
        iconName="file-text"
        align="center"
        stats={[
          { label: 'Gmail per message', value: '25 MB' },
          { label: 'Outlook.com', value: '25 MB' },
          { label: 'IRCC uploads', value: '4–5 MB' },
        ]}
        actions={[
          { label: 'Compress a PDF', href: '/tools/compress-pdf' },
          { label: 'Compress an image', href: '/tools/compress-image', variant: 'outline' },
        ]}
        contentClassName="max-w-4xl"
      >
        <section className="section-panel rounded-[2rem] p-6 md:p-8">
          <h2 className="text-2xl font-bold text-foreground">The limits table</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Each limit below comes from the provider’s own help pages, checked on December 31, 2026. Select a destination to open its source. Job and exam portals vary too much for one figure, so check the form itself.
          </p>
          <div className="mt-5">
            <PortalSizeLimitsChart />
          </div>
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border/40">
            <table className="w-full text-left text-sm sm:min-w-[560px] max-sm:block max-sm:[&_thead]:sr-only max-sm:[&_tbody]:block max-sm:[&_tbody_tr]:grid max-sm:[&_tbody_tr]:grid-cols-[minmax(0,1fr)_auto] max-sm:[&_tbody_tr]:gap-x-3 max-sm:[&_tbody_tr]:gap-y-1 max-sm:[&_tbody_tr]:p-4 max-sm:[&_td]:p-0 max-sm:[&_td:nth-child(2)]:text-right max-sm:[&_td:nth-child(2)]:font-semibold max-sm:[&_td:nth-child(2)]:text-foreground max-sm:[&_td:nth-child(3)]:col-span-2">
              <thead>
                <tr className="bg-muted/40 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Limit</th>
                  <th className="px-4 py-3">Tip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-muted-foreground">
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=1123" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">IRCC secure account and PR Portal</a>
                  </td>
                  <td className="px-4 py-3">4 MB per file</td>
                  <td className="px-4 py-3">Compress PDF with a 3.5 MB target</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=1123" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">IRCC Portal</a>
                  </td>
                  <td className="px-4 py-3">5 MB per file</td>
                  <td className="px-4 py-3">Compress PDF with a 4.5 MB target</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://www.uscis.gov/file-online/tips-for-filing-forms-online" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">USCIS online filing</a>
                  </td>
                  <td className="px-4 py-3">12 MB per file</td>
                  <td className="px-4 py-3">Compress PDF or split into parts</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://support.microsoft.com/en-us/outlook/reduce-attachment-size-to-send-large-files-with-outlook" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">Classic Outlook desktop (internet accounts)</a>
                  </td>
                  <td className="px-4 py-3">20 MB</td>
                  <td className="px-4 py-3">Most compressed PDFs</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://support.google.com/mail/answer/6584" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">Gmail (personal)</a>
                  </td>
                  <td className="px-4 py-3">25 MB total</td>
                  <td className="px-4 py-3">Larger files go as a Drive link</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://support.microsoft.com/en-us/outlook/sending-limits-in-outlook-com" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">Outlook.com</a>
                  </td>
                  <td className="px-4 py-3">25 MB</td>
                  <td className="px-4 py-3">Up to 2 GB via OneDrive link</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    <a href="https://help.yahoo.com/kb/SLN5673.html" target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">Yahoo Mail</a>
                  </td>
                  <td className="px-4 py-3">25 MB total</td>
                  <td className="px-4 py-3">Most compressed PDFs</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 section-panel rounded-[2rem] p-6 md:p-8">
          <h2 className="text-2xl font-bold text-foreground">Shrink-to-fit workflows</h2>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
            <li>
              <strong className="text-foreground">PDF too big to email?</strong> Run{' '}
              <Link href="/tools/compress-pdf" className="font-semibold text-primary hover:underline">Compress PDF</Link>{' '}
              (up to {l.pdf.maxFileMb} MB). Still over?{' '}
              <Link href="/tools/split-pdf" className="font-semibold text-primary hover:underline">Split PDF</Link> out
              unneeded pages first — fewer pages beats harsher compression.
            </li>
            <li>
              <strong className="text-foreground">Portal demands 100–500 KB?</strong> Use the exact-target tools:{' '}
              <Link href="/tools/compress-pdf-to-100kb" className="font-semibold text-primary hover:underline">100KB</Link>,{' '}
              <Link href="/tools/compress-pdf-to-200kb" className="font-semibold text-primary hover:underline">200KB</Link>,{' '}
              <Link href="/tools/compress-pdf-to-500kb" className="font-semibold text-primary hover:underline">500KB</Link>, or{' '}
              <Link href="/tools/compress-pdf-under-1mb" className="font-semibold text-primary hover:underline">under 1MB</Link>.
              Grayscale first via <Link href="/tools/grayscale-pdf" className="font-semibold text-primary hover:underline">Grayscale PDF</Link> for
              color scans that will not fit.
            </li>
            <li>
              <strong className="text-foreground">Photo rejected by a form?</strong>{' '}
              <Link href="/tools/compress-image" className="font-semibold text-primary hover:underline">Compress Image</Link> to
              the exact KB number, or <Link href="/tools/increase-image-size-in-kb" className="font-semibold text-primary hover:underline">Increase Image Size</Link> if
              the portal enforces a <em>minimum</em>. Match dimensions too with{' '}
              <Link href="/tools/resize-image" className="font-semibold text-primary hover:underline">Resize Image</Link>.
            </li>
            <li>
              <strong className="text-foreground">Many photos to send?</strong> Budget per message, not per photo:
              ten 2 MB photos fit Gmail; thirty do not. Compress to a few hundred KB each or share an album link.
            </li>
          </ul>
        </section>

        <AdUnit placement="in-article" className="my-8" />

        <section className="mt-8 section-panel rounded-[2rem] p-6 md:p-8">
          <h2 className="text-2xl font-bold text-foreground">Frequently asked questions</h2>
          <div className="mt-4 space-y-3">
            {faqs.map((faq) => (
              <details key={faq.question} className="rounded-xl border border-border/40 px-5 py-4">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-8 section-panel rounded-[2rem] p-6 md:p-8">
          <h2 className="text-2xl font-bold text-foreground">Deeper guides</h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-6 text-muted-foreground">
            <li><Link href="/blog/compress-pdf-to-100kb-online-free" className="font-semibold text-primary hover:underline">Compress PDF to 100KB online free (exact portal size fix)</Link></li>
            <li><Link href="/blog/reduce-pdf-size-gmail-25mb-fix" className="font-semibold text-primary hover:underline">Reduce PDF size for Gmail’s 25MB limit</Link></li>
            <li><Link href="/blog/how-to-send-large-pdf-files-through-email" className="font-semibold text-primary hover:underline">How to send large PDFs through email</Link></li>
            <li><Link href="/blog/compress-pdf-under-1mb" className="font-semibold text-primary hover:underline">Compress PDF under 1MB</Link></li>
            <li><Link href="/blog/resize-signature-6x2-cm-300-dpi" className="font-semibold text-primary hover:underline">Resize signature to 6×2 cm (300 DPI) for government &amp; bank portals</Link></li>
            <li><Link href="/blog/increase-image-size-in-kb-online" className="font-semibold text-primary hover:underline">Increase image file size in KB online (fix minimum upload limits)</Link></li>
            <li><Link href="/use-cases/compress-pdf-for-email" className="font-semibold text-primary hover:underline">PDF too large to email? Limits and fixes</Link></li>
            <li><Link href="/tools/compress-pdf-to-300kb" className="font-semibold text-primary hover:underline">Compress a PDF to 300KB</Link></li>
            <li><Link href="/tools/compress-pdf-to-500kb" className="font-semibold text-primary hover:underline">Compress a PDF to 500KB</Link></li>
            <li><Link href="/use-cases/compress-pdf-for-google-classroom" className="font-semibold text-primary hover:underline">Google Classroom file size limit explained</Link></li>
            <li><Link href="/tools/compress-image" className="font-semibold text-primary hover:underline">Compress an image to a target KB size</Link></li>
          </ul>
        </section>
        <div className="mt-8">
          <CiteResearchBox
            title="Email & Portal File Size Limits 2026 Reference"
            shortTitle="Email & Portal File Size Limits 2026"
            canonicalUrl={url}
            csvPath="/data/email-portal-pdf-size-limits-2026.csv"
            jsonPath="/data/email-portal-pdf-size-limits-2026.json"
            bibtexKey="pdfpixels_size_limits_2026"
            relatedStudies={[
              {
                title: 'Client-Side vs. Cloud PDF Benchmark',
                href: '/benchmarks/client-side-vs-cloud-pdf-tools',
                stat: '59.1 ms local vs. 24.49 s cloud transfer @ 10 Mbps',
              },
              {
                title: 'JPEG & WebP Quality Benchmark 2026',
                href: '/research/compression-benchmark-2026',
                stat: 'JPEG 85 cuts 41.5% · WebP 85 beats JPEG 80 by 16%',
              },
            ]}
          />
        </div>
      </SitePageShell>
    </>
  );
}
