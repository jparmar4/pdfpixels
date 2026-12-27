import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, ChevronRight, HelpCircle, ArrowRight } from 'lucide-react';
import { INDIAN_EXAM_PRESETS, getExamBySlug } from '@/lib/indian-exams-data';
import { IndianExamBundleWorkspace } from '@/components/layout/indian-exam-bundle-workspace';
import { siteConfig } from '@/lib/seo-config';
import { absoluteUrl, ADSENSE_REVIEW_MODE, buildSerpTitle, ensureMetaDescription, DEFAULT_OG_IMAGE_URL, getRobotsMetadata } from '@/lib/seo';
import { AdUnit, ToolSkyscraperRail } from '@/components/ads/ad-unit';

interface IndianExamPageProps {
  params: Promise<{ region: string; slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return INDIAN_EXAM_PRESETS.map((exam) => ({
    region: 'in',
    slug: exam.slug,
  }));
}

export async function generateMetadata({ params }: IndianExamPageProps): Promise<Metadata> {
  const { region, slug } = await params;
  if (region !== 'in') return { title: 'Not Found | PdfPixels' };

  const exam = getExamBySlug(slug);
  if (!exam) return { title: 'Exam Tool Not Found | PdfPixels' };

  const title = `${exam.shortName} Photo & Signature Size Resizer`;
  const photoCm = `${(exam.photoSpec.widthMm / 10).toFixed(1)}x${(exam.photoSpec.heightMm / 10).toFixed(1)} cm`;
  const nameDateBit = exam.photoSpec.requiresNameAndDate ? ' with name and date' : '';
  const signatureBit = exam.signatureSpec
    ? `, signature ${(exam.signatureSpec.widthMm / 10).toFixed(1)}x${(exam.signatureSpec.heightMm / 10).toFixed(1)} cm under ${exam.signatureSpec.maxKb} KB`
    : '';
  const description = ensureMetaDescription(
    `Resize ${exam.shortName} photo to ${photoCm} under ${exam.photoSpec.maxKb} KB${nameDateBit}${signatureBit}. Free JPG tool.`,
    `${exam.authority} upload ready. No signup.`,
  );
  const canonicalUrl = absoluteUrl(`/in/${exam.slug}`);

  return {
    title: buildSerpTitle(title),
    description,
    alternates: {
      canonical: canonicalUrl,
      ...(ADSENSE_REVIEW_MODE ? {} : { languages: { 'en-IN': canonicalUrl } }),
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      locale: 'en_IN',
      siteName: siteConfig.name,
      type: 'website',
      images: [
        {
          url: DEFAULT_OG_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE_URL],
    },
    robots: getRobotsMetadata(true),
    keywords: [
      `${exam.shortName.toLowerCase()} photo resizer`,
      `${exam.shortName.toLowerCase()} signature resizer`,
      `${exam.shortName.toLowerCase()} photo size in kb`,
      `${exam.shortName.toLowerCase()} photo with name and date`,
      `${exam.shortName.toLowerCase()} photo dimensions`,
      `${exam.slug}`,
      'indian exam photo resizer',
      'sarkari exam photo compressor',
      'passport size photo with name and date',
      'pdfpixels in',
    ],
  };
}

export default async function IndianExamPage({ params }: IndianExamPageProps) {
  const { region, slug } = await params;
  if (region !== 'in') notFound();

  const exam = getExamBySlug(slug);
  if (!exam) notFound();

  const relatedExams = INDIAN_EXAM_PRESETS
    .filter((e) => e.slug !== exam.slug && (e.category === exam.category || e.category === 'SSC' || e.category === 'UPSC'))
    .sort((a, b) => Number(b.category === exam.category) - Number(a.category === exam.category))
    .slice(0, 8);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: exam.name,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'All',
        url: absoluteUrl(`/in/${exam.slug}`),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
        description: `Browser-based photo, signature, and exam bundle tool calibrated to official ${exam.authority} recruitment specifications.`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'India Exam Hub',
            item: absoluteUrl('/in'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: exam.shortName,
            item: absoluteUrl(`/in/${exam.slug}`),
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: exam.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <main id="main-content" className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* Breadcrumb Bar */}
      <div className="border-b bg-muted/20">
        <div className="container mx-auto px-4 lg:px-8 py-2.5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
            <Link href="/in" className="hover:text-foreground transition-colors">India Hub</Link>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
            <span className="text-foreground font-semibold truncate max-w-[240px]">{exam.shortName}</span>
          </nav>
        </div>
      </div>

      {/* Main Interactive Tool Workspace */}
      <IndianExamBundleWorkspace exam={exam} />

      <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
        <AdUnit placement="below-tool" className="my-6" eager />
      </div>

      <ToolSkyscraperRail />

      {/* Informational & SEO Editorial Section */}
      <div className="container mx-auto px-4 lg:px-8 py-12 max-w-5xl space-y-12">
        {/* Portal Rules & Specifications Guide */}
        <section className="bg-card border rounded-3xl p-6 lg:p-8 space-y-6 shadow-sm">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Official Guidelines & Scrutiny Rules
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              How to Format Your Photo & Signature for {exam.shortName}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {exam.authority} applications are rejected when the photograph dimensions, name and date stamp, or signature file size do not match the portal rules. Use the verified {exam.shortName} criteria below, then confirm any extra instruction in your own notification.
            </p>
            {exam.officialPortalUrl && (
              <p className="text-xs text-muted-foreground">
                Official portal:{' '}
                <a href={exam.officialPortalUrl} className="font-semibold text-primary hover:underline" rel="noopener noreferrer" target="_blank">
                  {exam.officialPortalUrl.replace(/^https?:\/\//, '')}
                </a>
              </p>
            )}
          </div>

          {exam.rulesSummary && exam.rulesSummary.length > 0 && (
            <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 space-y-2">
              <h3 className="font-bold text-sm text-foreground">
                Verified {exam.shortName} ({exam.authority}) Scrutiny Rules
              </h3>
              <ul className="text-xs space-y-1.5 text-muted-foreground list-disc pl-4">
                {exam.rulesSummary.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border bg-muted/20 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Photograph Specifications
              </h3>
              <ul className="text-xs space-y-2 text-muted-foreground">
                <li>• Dimensions: {exam.photoSpec.widthMm}mm width x {exam.photoSpec.heightMm}mm height{exam.photoSpec.widthPx && exam.photoSpec.heightPx ? ` (${exam.photoSpec.widthPx}x${exam.photoSpec.heightPx} px)` : ''} at {exam.photoSpec.dpi} DPI.</li>
                <li>• File Size: {exam.photoSpec.description}</li>
                <li>• Background: {exam.photoSpec.background}.</li>
                <li>• Name & Date Stamp: {exam.photoSpec.requiresNameAndDate ? 'Mandatory candidate name and date of capture printed on the photo.' : 'Optional unless your notification asks for it.'}</li>
                <li>• Appearance: Use a recent photo with a clear face and follow any extra dress or background rule in the {exam.shortName} notice.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl border bg-muted/20 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600" />
                Signature & Document Guidelines
              </h3>
              <ul className="text-xs space-y-2 text-muted-foreground">
                <li>• Signature Size: {exam.signatureSpec ? exam.signatureSpec.description : 'Follow the KB limit shown on the upload screen.'}</li>
                <li>• Dimensions: {exam.signatureSpec ? `${exam.signatureSpec.widthMm} mm x ${exam.signatureSpec.heightMm} mm${exam.signatureSpec.widthPx && exam.signatureSpec.heightPx ? ` (${exam.signatureSpec.widthPx}x${exam.signatureSpec.heightPx} px)` : ''}` : 'Match the portal crop'}.</li>
                <li>• Ink & Paper: {exam.signatureSpec?.background || 'Sign on plain unlined white paper'}.</li>
                <li>• Dossier Bundle: Use the 1-click exam pack to keep a printable PDF copy of the photo and signature.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Step-by-Step Walkthrough */}
        <section className="bg-card border rounded-3xl p-6 lg:p-8 space-y-6 shadow-sm">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            3 Simple Steps to Resize and Download Your {exam.shortName} Application Pack
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-2.5">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">
                1
              </div>
              <h3 className="font-bold text-sm text-foreground">Upload Your Image</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Choose any recent photo or selfie from your phone or PC. Our smart framing automatically aligns the {(exam.photoSpec.widthMm / 10).toFixed(1)}x{(exam.photoSpec.heightMm / 10).toFixed(1)} cm ({exam.photoSpec.widthMm}x{exam.photoSpec.heightMm} mm) ratio for {exam.shortName}.
              </p>
            </div>
            <div className="space-y-2.5">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">
                2
              </div>
              <h3 className="font-bold text-sm text-foreground">{exam.photoSpec.requiresNameAndDate ? 'Print Name & Date' : 'Optional Name & Date'}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {exam.photoSpec.requiresNameAndDate
                  ? 'Keep "Print Applicant Name & Date of Photo" switched on and type your details. The banner sits at the bottom without covering the face.'
                  : 'Switch on "Print Applicant Name & Date of Photo" only if your notification asks for it. The banner sits at the bottom without covering the face.'}
              </p>
            </div>
            <div className="space-y-2.5">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">
                3
              </div>
              <h3 className="font-bold text-sm text-foreground">1-Click Exam Pack</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Click download to get your perfectly compressed {exam.photoSpec.recommendedKb} KB JPEG image, or download the complete PDF dossier containing your photo and signature.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ Section (Rendered as native details for AEO and LLM crawlability) */}
        <section className="bg-card border rounded-3xl p-6 lg:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              Frequently Asked Questions: {exam.shortName} Photo & Signature
            </h2>
            <p className="text-xs text-muted-foreground">Official portal requirements, sizing answers, and rejection prevention tips.</p>
          </div>

          <div className="space-y-3">
            {exam.faqs.map((faq, i) => (
              <details
                key={i}
                className="group rounded-2xl border border-border/60 bg-muted/20 p-4 transition-colors open:bg-muted/40"
              >
                <summary className="cursor-pointer text-sm font-semibold text-foreground list-none flex items-center justify-between">
                  <span>{faq.question}</span>
                  <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
                </summary>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Related Exam Form Tools */}
        {relatedExams.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-foreground">Other Popular Indian Exam Presets</h2>
                <p className="text-xs text-muted-foreground">One-click photo and signature formatting for major sarkari recruitments.</p>
              </div>
              <Link href="/in" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
                View All India Tools <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3.5">
              {relatedExams.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/in/${rel.slug}`}
                  className="p-3.5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:shadow-soft transition-all space-y-2 block"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                      {rel.category}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {rel.photoSpec.minKb}-{rel.photoSpec.maxKb} KB
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-foreground line-clamp-2">
                    {rel.name}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {rel.photoSpec.widthMm}x{rel.photoSpec.heightMm}mm · {rel.photoSpec.requiresNameAndDate ? 'Name & Date' : 'Direct crop'}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

      </div>
    </main>
  );
}
