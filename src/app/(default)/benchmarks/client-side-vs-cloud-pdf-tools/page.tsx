import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Cpu, Database, Lock, ShieldCheck, Zap } from 'lucide-react';
import { AdUnit } from '@/components/ads/ad-unit';
import { SitePageShell } from '@/components/layout/site-page-shell';
import { CiteResearchBox } from '@/components/research/cite-research-box';
import { LocalVsCloudLatencyChart } from '@/components/research/research-charts';
import { TOOL_COUNTS } from '@/lib/tools-data';
import {
  absoluteUrl,
  DEFAULT_OG_IMAGE_URL,
  ensureMetaDescription,
  getRobotsMetadata,
  organizationId,
  SITE_CONTENT_UPDATED,
} from '@/lib/seo';
import { siteConfig } from '@/lib/seo-config';

const BENCHMARK_PATH = '/benchmarks/client-side-vs-cloud-pdf-tools';
const BENCHMARK_URL = absoluteUrl(BENCHMARK_PATH);

export const metadata: Metadata = {
  title: 'Client-Side vs. Cloud PDF Benchmark (2026)',
  description: ensureMetaDescription(
    'Reproducible 2026 benchmark comparing local WebAssembly PDF processing (4.8ms–59.1ms, zero bytes uploaded) vs. cloud PDF SaaS latency, privacy, and limits.',
  ),
  keywords: [
    'client-side vs cloud pdf tools benchmark',
    'browser pdf processing speed',
    'hipaa safe local pdf tools',
    'gdpr pdf redaction zero upload',
    'pdf-lib performance benchmark',
    'pdfpixels benchmark dataset',
  ],
  alternates: {
    canonical: BENCHMARK_URL,
    languages: {
      en: BENCHMARK_URL,
      'x-default': BENCHMARK_URL,
    },
  },
  robots: getRobotsMetadata(true),
  openGraph: {
    title: 'Client-Side vs. Cloud PDF Tools Benchmark (2026 Dataset)',
    description:
      'Reproducible benchmark comparing local browser PDF Merge, Split & Sanitization (4.8ms–59.1ms, 0ms upload) against cloud PDF platforms on 1 MB–25 MB documents.',
    url: BENCHMARK_URL,
    type: 'article',
    siteName: siteConfig.name,
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: 'Client-Side vs Cloud PDF Tools Benchmark 2026',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Client-Side vs. Cloud PDF Tools Benchmark (2026)',
    description:
      'Measured local browser PDF latency (4.8ms–59.1ms) vs cloud upload round-trips (up to 24.5s @ 10 Mbps), privacy residency, and free-tier limits.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
};

interface LatencyBenchmarkRow {
  tier: string;
  sizeMb: number;
  pageCount: number;
  localMergeMs: number;
  localSplitMs: number;
  localSanitizeMs: number;
  cloud10MbpsTransferMs: number;
  cloud25MbpsTransferMs: number;
}

// Reproducible measurements from `scripts/pdf-benchmark.mjs` (`pdf-lib 1.17.1`, Node v24.13.0)
// paired with deterministic uplink/downlink byte transfer math: (bytes * 8) / bandwidth.
const LATENCY_BENCHMARK: LatencyBenchmarkRow[] = [
  {
    tier: '1 MB tier',
    sizeMb: 1.76,
    pageCount: 2,
    localMergeMs: 4.8,
    localSplitMs: 8.3,
    localSanitizeMs: 3.4,
    cloud10MbpsTransferMs: 1690,
    cloud25MbpsTransferMs: 704,
  },
  {
    tier: '5 MB tier',
    sizeMb: 5.28,
    pageCount: 6,
    localMergeMs: 10.0,
    localSplitMs: 10.5,
    localSanitizeMs: 8.3,
    cloud10MbpsTransferMs: 5069,
    cloud25MbpsTransferMs: 2112,
  },
  {
    tier: '10 MB tier',
    sizeMb: 10.56,
    pageCount: 12,
    localMergeMs: 29.9,
    localSplitMs: 12.3,
    localSanitizeMs: 25.4,
    cloud10MbpsTransferMs: 10138,
    cloud25MbpsTransferMs: 4224,
  },
  {
    tier: '25 MB tier',
    sizeMb: 25.51,
    pageCount: 29,
    localMergeMs: 59.1,
    localSplitMs: 21.3,
    localSanitizeMs: 58.7,
    cloud10MbpsTransferMs: 24490,
    cloud25MbpsTransferMs: 10204,
  },
];

const ARCHITECTURE_COMPARISON: Array<{
  dimension: string;
  clientSide: string;
  cloudSaas: string;
}> = [
  {
    dimension: 'Network Upload Exposure',
    clientSide: '0 bytes uploaded — file stays strictly in local browser ArrayBuffer / RAM.',
    cloudSaas: '100% of document bytes transmitted over WAN and buffered on third-party nodes.',
  },
  {
    dimension: 'GDPR Article 5(1)(c) & Data Residency',
    clientSide: 'Inherent data minimization: no cross-border transfer, no third-party sub-processor.',
    cloudSaas: 'Requires Data Processing Agreement (DPA), retention window trust, and region selection.',
  },
  {
    dimension: 'HIPAA / PHI & Legal Privilege',
    clientSide: 'Files are processed in browser memory without external API storage or logging.',
    cloudSaas: 'Prohibited on free plans without a signed Business Associate Agreement (BAA).',
  },
  {
    dimension: 'Upload / Queue Bottleneck',
    clientSide: '4.8 ms – 59.1 ms local object manipulation (measured 1.76 MB – 25.51 MB fixtures).',
    cloudSaas: '1.7 s – 24.5 s+ network round-trip on 10 Mbps uplink before remote worker queueing.',
  },
  {
    dimension: 'File-Size & Daily Task Paywalls',
    clientSide: 'No per-hour task quota, no account registration wall, and zero watermarks.',
    cloudSaas: 'Commonly gated to 1–2 free tasks/hour, 5–15 MB caps, or login prompts.',
  },
  {
    dimension: 'Offline / Airplane Mode Support',
    clientSide: 'Keeps working offline once your file is open. Loading the page needs a connection.',
    cloudSaas: 'Impossible — requires live bidirectional connectivity to remote job queues.',
  },
];

const COMMERCIAL_FRICTION_MATRIX: Array<{
  workflow: string;
  engineMode: string;
  clientCeiling: string;
  typicalCloudLimit: string;
  paywallAvoidance: string;
}> = [
  {
    workflow: 'Merge PDF (Contract & Filing Packets)',
    engineMode: '100% Client-Side (pdf-lib)',
    clientCeiling: 'Up to 50 MB/file, 20 files / 100 MB batch',
    typicalCloudLimit: 'Often limited files/tasks per hour free',
    paywallAvoidance: 'Unlimited merges without signup or watermark',
  },
  {
    workflow: 'Split / Extract PDF Pages',
    engineMode: '100% Client-Side (pdf-lib)',
    clientCeiling: 'Up to 50 MB locally in browser RAM',
    typicalCloudLimit: 'Split-by-size and bulk ranges paywalled',
    paywallAvoidance: 'Free range extraction & size-based splitting',
  },
  {
    workflow: 'Permanent PDF Redaction & PII Scrub',
    engineMode: '100% Client-Side (pdfjs-dist + Canvas + pdf-lib)',
    clientCeiling: 'Up to 50 MB; 300 DPI pixel rasterization',
    typicalCloudLimit: 'Redaction locked behind Pro tiers; uploads PHI',
    paywallAvoidance: 'Local SSN/EIN/IBAN boxing with zero upload',
  },
  {
    workflow: 'Electronic Sign & Audit Trail',
    engineMode: '100% Client-Side (pdf-lib + SHA-256)',
    clientCeiling: 'Up to 50 MB with local ESIGN/eIDAS page',
    typicalCloudLimit: 'Monthly envelope limits (e.g. 3–5 docs/mo)',
    paywallAvoidance: 'Unlimited self-signing with cryptographic digest',
  },
  {
    workflow: 'Compress PDF (Deep Image Downsample)',
    engineMode: 'Ephemeral Server (Ghostscript / qpdf)',
    clientCeiling: 'Up to 50 MB over TLS 1.3; zero retention',
    typicalCloudLimit: 'Extreme compression / OCR gated to paid tiers',
    paywallAvoidance: 'Transparent server-assisted fallback when binary codecs needed',
  },
];

function fmtDuration(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${ms.toFixed(1)} ms`;
}

export default function ClientSideVsCloudBenchmarkPage() {
  const updatedIso = SITE_CONTENT_UPDATED.toISOString();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${BENCHMARK_URL}#article`,
        headline: 'Client-Side Browser PDF Tools vs. Cloud PDF Platforms: 2026 Speed, Privacy & Cost Benchmark',
        description:
          'Empirical comparison measuring client-side WebAssembly PDF merge, split, and sanitization latency (4.8ms–59.1ms) against cloud SaaS upload round-trips, GDPR/HIPAA exposure, and file-size paywalls.',
        url: BENCHMARK_URL,
        mainEntityOfPage: BENCHMARK_URL,
        datePublished: '2026-12-05',
        dateModified: updatedIso,
        isAccessibleForFree: true,
        inLanguage: 'en',
        image: {
          '@type': 'ImageObject',
          url: DEFAULT_OG_IMAGE_URL,
          width: 1200,
          height: 630,
        },
        author: {
          '@type': 'Person',
          name: 'Yuvi Parmar',
          url: absoluteUrl('/about#founder'),
        },
        publisher: {
          '@id': organizationId(),
        },
        about: [
          { '@type': 'Thing', name: 'Client-side WebAssembly PDF processing' },
          { '@type': 'Thing', name: 'Cloud PDF SaaS transfer latency' },
          { '@type': 'Thing', name: 'GDPR and HIPAA document privacy' },
        ],
        citation: `${BENCHMARK_URL}#dataset`,
      },
      {
        '@type': 'Dataset',
        '@id': `${BENCHMARK_URL}#dataset`,
        name: 'PdfPixels Client-Side vs. Cloud PDF Latency & Privacy Benchmark Dataset (2026)',
        description:
          'Structured benchmark dataset measuring local pdf-lib Merge, Split, and Metadata Purge/Flatten timings on 1.76 MB–25.51 MB PDF fixtures alongside deterministic 10 Mbps and 25 Mbps cloud upload-download round-trip transfer latency and compliance attributes.',
        url: BENCHMARK_URL,
        creator: {
          '@id': `${siteConfig.url}/#organization`,
        },
        publisher: {
          '@id': `${siteConfig.url}/#organization`,
        },
        datePublished: '2026-12-05',
        dateModified: updatedIso,
        temporalCoverage: '2026',
        license: 'https://creativecommons.org/licenses/by/4.0/',
        isAccessibleForFree: true,
        inLanguage: 'en',
        distribution: [
          {
            '@type': 'DataDownload',
            encodingFormat: 'text/csv',
            contentUrl: absoluteUrl('/data/client-side-vs-cloud-pdf-benchmark-2026.csv'),
          },
          {
            '@type': 'DataDownload',
            encodingFormat: 'application/json',
            contentUrl: absoluteUrl('/data/client-side-vs-cloud-pdf-benchmark-2026.json'),
          },
        ],
        measurementTechnique:
          'Automated timing via Node performance.now() using pdf-lib 1.17.1 on deterministic multi-page PNG-embedded PDF fixtures (1.76 MB to 25.51 MB), compared against deterministic round-trip transfer time formula (bytes * 8 / uplink_bps + bytes * 8 / downlink_bps) for 10 Mbps/50 Mbps and 25 Mbps/100 Mbps connections.',
        variableMeasured: [
          {
            '@type': 'PropertyValue',
            name: 'Local Merge Execution Time',
            unitText: 'milliseconds',
            minValue: 4.8,
            maxValue: 59.1,
          },
          {
            '@type': 'PropertyValue',
            name: 'Local Split Execution Time',
            unitText: 'milliseconds',
            minValue: 8.3,
            maxValue: 21.3,
          },
          {
            '@type': 'PropertyValue',
            name: 'Local Sanitize & Flatten Time',
            unitText: 'milliseconds',
            minValue: 3.4,
            maxValue: 58.7,
          },
          {
            '@type': 'PropertyValue',
            name: 'Modeled Cloud Round-Trip Transfer Time (10 Mbps Up / 50 Mbps Down)',
            unitText: 'milliseconds',
            minValue: 1690,
            maxValue: 24490,
          },
          {
            '@type': 'PropertyValue',
            name: 'Client-Side Server Upload Volume',
            unitText: 'bytes',
            value: 0,
          },
        ],
        keywords: [
          'PDF benchmark dataset',
          'WebAssembly PDF speed',
          'zero-upload PDF privacy',
          'HIPAA client-side PDF tools',
          'GDPR data minimization',
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteConfig.url },
          { '@type': 'ListItem', position: 2, name: 'Research & Datasets', item: absoluteUrl('/research') },
          { '@type': 'ListItem', position: 3, name: 'Client-Side vs Cloud PDF Tools', item: BENCHMARK_URL },
        ],
      },
    ],
  };

  return (
    <>
      <script
        id="client-vs-cloud-benchmark-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <div className="min-h-screen bg-background">
        <SitePageShell
          eyebrow="Original Benchmark & Dataset · 2026"
          title="Client-Side Browser PDF Tools vs. Cloud PDF Platforms"
          description="Measured processing latency, network transfer bottlenecks, GDPR/HIPAA data exposure, and free-tier paywalls across 1 MB to 25 MB documents — with reproducible methodology and zero black-box claims."
          iconName="shield"
          align="center"
          stats={[
            { label: 'Upload latency (local)', value: '0 ms' },
            { label: '25.5 MB local merge', value: '59.1 ms' },
            { label: '25.5 MB @ 10 Mbps xfer', value: '24.49 s' },
            { label: 'Account paywalls', value: '0' },
          ]}
          actions={[
            { label: 'Try Zero-Upload Merge PDF', href: '/tools/merge-pdf' },
            { label: 'Read HIPAA/GDPR Guide', href: '/workflows/hipaa-gdpr-safe-pdf-redaction', variant: 'outline' },
          ]}
          contentClassName="max-w-5xl"
        >
          <div className="space-y-12">
            {/* Answer-First Citable Summary */}
            <section
              aria-labelledby="benchmark-summary-heading"
              className="rounded-[1.75rem] border border-primary/25 bg-card/85 p-6 shadow-soft md:p-8"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                <Database className="h-4 w-4" />
                <span>Executive Findings</span>
              </div>
              <h2 id="benchmark-summary-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">
                Why browser-native PDF tools beat cloud uploads on speed and privacy
              </h2>
              <p className="mt-3 text-base leading-relaxed text-foreground/90">
                Across real multi-page fixtures from <strong>1.76 MB to 25.51 MB</strong>, client-side PDF operations using{' '}
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">pdf-lib 1.17.1</code> complete in{' '}
                <strong>3.4 ms to 59.1 ms</strong> in local memory with <strong>0 bytes uploaded</strong>. By comparison,
                merely transferring a 25.51 MB file to and from a cloud PDF API on a 10 Mbps residential/office uplink takes{' '}
                <strong>24.49 seconds</strong> before any server worker starts processing—while creating unnecessary GDPR
                and HIPAA third-party exposure.
              </p>
            </section>

            {/* Table 1: Reproducible Latency Benchmark */}
            <section aria-labelledby="latency-table-heading" className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-primary">
                    <Zap className="h-4 w-4" />
                    <span>Dataset Table 1</span>
                  </div>
                  <h2 id="latency-table-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
                    Measured local execution vs. cloud transfer overhead
                  </h2>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  Source: scripts/pdf-benchmark.mjs · pdf-lib 1.17.1
                </span>
              </div>

              <LocalVsCloudLatencyChart />

              <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card/75 shadow-xs">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Measured local pdf-lib latency versus modeled cloud upload and download transfer latency across 1 MB to 25 MB tiers
                  </caption>
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="px-4 py-3.5">Document Size</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Local Merge</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Local Split</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Local Sanitize</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Cloud Transfer @ 25 Mbps Up</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Cloud Transfer @ 10 Mbps Up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {LATENCY_BENCHMARK.map((row) => (
                      <tr key={row.tier} className="hover:bg-muted/20 transition-colors">
                        <th scope="row" className="px-4 py-3.5 font-semibold text-foreground whitespace-nowrap">
                          {row.sizeMb.toFixed(2)} MB{' '}
                          <span className="font-normal text-xs text-muted-foreground">({row.pageCount} pg)</span>
                        </th>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {fmtDuration(row.localMergeMs)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {fmtDuration(row.localSplitMs)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {fmtDuration(row.localSanitizeMs)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-muted-foreground tabular-nums">
                          {fmtDuration(row.cloud25MbpsTransferMs)} + queue
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                          {fmtDuration(row.cloud10MbpsTransferMs)} + queue
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                Notes: Local timings reflect warm engine execution in RAM (<code className="text-[11px]">PDFDocument.load</code>,{' '}
                <code className="text-[11px]">copyPages</code>, form flatten / catalog XMP removal, and <code className="text-[11px]">save()</code>).
                Cloud columns show minimum theoretical network transfer bytes alone (<code className="text-[11px]">size × 8 / uplink + size × 8 / downlink</code> at
                10 Mbps/50 Mbps and 25 Mbps/100 Mbps), excluding TLS handshakes, multipart framing overhead, and server queue wait.
              </p>
            </section>

            {/* Table 2: Privacy, Compliance & Risk Architecture */}
            <section aria-labelledby="architecture-table-heading" className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-primary">
                  <Lock className="h-4 w-4" />
                  <span>Dataset Table 2</span>
                </div>
                <h2 id="architecture-table-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
                  Privacy, GDPR/HIPAA compliance &amp; risk architecture
                </h2>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card/75 shadow-xs">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Architecture comparison between client-side browser PDF tools and cloud PDF SaaS platforms
                  </caption>
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="px-4 py-3.5 w-52">Evaluation Dimension</th>
                      <th scope="col" className="px-4 py-3.5">Client-Side Browser Architecture (PdfPixels)</th>
                      <th scope="col" className="px-4 py-3.5">Traditional Cloud PDF SaaS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {ARCHITECTURE_COMPARISON.map((item) => (
                      <tr key={item.dimension} className="hover:bg-muted/20 transition-colors">
                        <th scope="row" className="px-4 py-3.5 font-semibold text-foreground align-top">
                          {item.dimension}
                        </th>
                        <td className="px-4 py-3.5 text-foreground/90 leading-relaxed align-top">
                          <span className="inline-flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                            <span>{item.clientSide}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground leading-relaxed align-top">
                          {item.cloudSaas}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <AdUnit placement="in-article" className="my-8" />

            {/* Table 3: Workflow Limits & Paywall Transparency */}
            <section aria-labelledby="limits-table-heading" className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-primary">
                  <Cpu className="h-4 w-4" />
                  <span>Dataset Table 3</span>
                </div>
                <h2 id="limits-table-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
                  Processing modes, transparent file ceilings &amp; paywall comparison
                </h2>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card/75 shadow-xs">
                <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Workflow-by-workflow execution modes, file size caps, and free-tier paywall differences
                  </caption>
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="px-4 py-3.5">PDF Workflow</th>
                      <th scope="col" className="px-4 py-3.5">Execution Engine</th>
                      <th scope="col" className="px-4 py-3.5">PdfPixels Ceiling</th>
                      <th scope="col" className="px-4 py-3.5">Typical Cloud Constraint</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {COMMERCIAL_FRICTION_MATRIX.map((row) => (
                      <tr key={row.workflow} className="hover:bg-muted/20 transition-colors">
                        <th scope="row" className="px-4 py-3.5 font-semibold text-foreground align-top">
                          {row.workflow}
                        </th>
                        <td className="px-4 py-3.5 text-xs font-mono text-primary align-top">
                          {row.engineMode}
                        </td>
                        <td className="px-4 py-3.5 text-foreground/90 align-top">
                          {row.clientCeiling} — <span className="text-muted-foreground">{row.paywallAvoidance}</span>
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground align-top">
                          {row.typicalCloudLimit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Methodology & Honest Engineering Boundary */}
            <section
              aria-labelledby="methodology-heading"
              className="rounded-[1.75rem] border border-border/60 bg-card/70 p-6 md:p-8 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                <ShieldCheck className="h-4 w-4" />
                <span>Methodology &amp; Engineering Transparency</span>
              </div>
              <h2 id="methodology-heading" className="text-xl font-extrabold tracking-tight text-foreground">
                How this benchmark is reproduced — and when cloud servers remain necessary
              </h2>
              <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground list-disc pl-5">
                <li>
                  <strong className="text-foreground">Deterministic Test Corpus:</strong> The repository script{' '}
                  <code>scripts/pdf-benchmark.mjs</code> generates four deterministic multi-page PDFs (1.76 MB / 2 pages,
                  5.28 MB / 6 pages, 10.56 MB / 12 pages, and 25.51 MB / 29 pages) with embedded raster pages and vector
                  Helvetica text, warms the JIT compiler, and records execution duration via <code>performance.now()</code>.
                </li>
                <li>
                  <strong className="text-foreground">Why Upload Speed Dominates UX:</strong> Residential broadband and mobile
                  hotspots are strongly asymmetric (commonly 10–25 Mbps upstream vs. 50–300 Mbps downstream). Because local
                  WebAssembly/JS libraries operate directly on in-memory <code>File.arrayBuffer()</code> buffers, upload latency
                  is strictly zero milliseconds.
                </li>
                <li>
                  <strong className="text-foreground">Honest Hybrid Boundary:</strong> Not every document task belongs in JS
                  RAM. Heavy lossy image stream re-sampling (e.g., Ghostscript downsampling inside{' '}
                  <Link href="/tools/compress-pdf" className="text-primary font-medium hover:underline">Compress PDF</Link>) and
                  complex Office DOCX/XLSX layout engines require native server codecs; PdfPixels runs those statelessly in
                  ephemeral memory over TLS 1.3 and labels server-assisted vs. browser-native tools explicitly across{' '}
                  {TOOL_COUNTS.totalPlus} tools and <Link href="/llms-full.txt" className="text-primary font-medium hover:underline">llms-full.txt</Link>.
                </li>
              </ul>
            </section>

            {/* Action Links to Verify Live */}
            <section aria-labelledby="try-benchmark-tools" className="space-y-4 pb-4">
              <h2 id="try-benchmark-tools" className="text-xl font-extrabold tracking-tight text-foreground">
                Test zero-upload PDF execution yourself
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    title: 'Merge PDFs Locally',
                    desc: 'Combine up to 20 PDFs directly in browser RAM with zero server upload.',
                    href: '/tools/merge-pdf',
                  },
                  {
                    title: 'Permanent PDF Redaction',
                    desc: 'Raster-scrub SSNs, EINs & IBANs at 300 DPI locally for HIPAA & GDPR safety.',
                    href: '/tools/redact-pdf',
                  },
                  {
                    title: 'HIPAA & GDPR Redaction Workflow',
                    desc: 'Guided multi-step compliance workflow chaining redaction, sanitization & flattening.',
                    href: '/workflows/hipaa-gdpr-safe-pdf-redaction',
                  },
                ].map((cta) => (
                  <Link
                    key={cta.href}
                    href={cta.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card/85 p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div>
                      <p className="text-base font-bold text-foreground group-hover:text-primary">{cta.title}</p>
                      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{cta.desc}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      Open now <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            <CiteResearchBox
              title="Client-Side Browser PDF Tools vs. Cloud PDF Platforms: 2026 Speed, Privacy & Cost Benchmark"
              shortTitle="Client-Side vs. Cloud PDF Benchmark (2026)"
              canonicalUrl={BENCHMARK_URL}
              csvPath="/data/client-side-vs-cloud-pdf-benchmark-2026.csv"
              jsonPath="/data/client-side-vs-cloud-pdf-benchmark-2026.json"
              bibtexKey="pdfpixels_client_vs_cloud_pdf_2026"
              relatedStudies={[
                {
                  title: 'JPEG & WebP Quality Benchmark 2026',
                  href: '/research/compression-benchmark-2026',
                  stat: 'JPEG 85 cuts 41.5% · WebP 85 beats JPEG 80 by 16%',
                },
                {
                  title: 'Email & Portal File Size Limits 2026',
                  href: '/research/pdf-size-limits-2026',
                  stat: '100 KB strict portals up to 25 MB Gmail caps',
                },
              ]}
            />
          </div>
        </SitePageShell>
      </div>
    </>
  );
}
