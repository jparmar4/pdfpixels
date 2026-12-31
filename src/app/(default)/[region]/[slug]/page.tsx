import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, ChevronRight, HelpCircle, ArrowRight } from 'lucide-react';
import { INDIAN_EXAM_PRESETS, getExamBySlug } from '@/lib/indian-exams-data';
import { IndianExamBundleWorkspace } from '@/components/layout/indian-exam-bundle-workspace';
import { siteConfig } from '@/lib/seo-config';
import { absoluteUrl, ADSENSE_REVIEW_MODE, buildSerpTitle, DEFAULT_OG_IMAGE_URL, getRobotsMetadata } from '@/lib/seo';
import { buildExamSeo } from '@/lib/exam-seo';
import { EXAM_SPECS_CHECKED, examSizeDetail, examSummary } from '@/lib/exam-spec';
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

  const { title, description } = buildExamSeo(exam);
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
      ...(exam.photoSpec.requiresNameAndDate ? [`${exam.shortName.toLowerCase()} photo with name and date`] : []),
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

  const { photoSpec: photo, signatureSpec: signature } = exam;
  const verified = Boolean(exam.sources?.length);
  const isLive = photo.noUpload === 'live';
  const examAnswer = buildExamSeo(exam).description;
  const examUrl = absoluteUrl(`/in/${exam.slug}`);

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
        url: examUrl,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
        description: `Browser-based photo and signature resizer for ${exam.authority} applications.`,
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
            item: examUrl,
          },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${examUrl}#webpage`,
        url: examUrl,
        name: exam.name,
        description: examAnswer,
        inLanguage: 'en-IN',
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '#direct-answer'],
        },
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

      <section aria-labelledby="exam-answer-heading" className="container mx-auto max-w-5xl px-4 pt-2 lg:px-8">
        <h2 id="exam-answer-heading" className="text-base font-bold tracking-tight text-foreground">
          What is {exam.name}?
        </h2>
        <p id="direct-answer" className="mt-1.5 max-w-3xl text-sm leading-6 text-muted-foreground">
          {examAnswer}
        </p>
      </section>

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
              {verified ? 'Checked Against Official Sources' : 'Upload Guidelines'}
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              How to Format Your Photo & Signature for {exam.shortName}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {verified
                ? `These ${exam.shortName} requirements come from the official documents linked below. Rules can change between recruitment cycles, so check your own notification too.`
                : `Use these ${exam.shortName} settings as a starting point and confirm the limits in your latest ${exam.authority} notification.`}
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
                {exam.shortName} ({exam.authority}) Upload Rules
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
                {!isLive && <li>• Dimensions: {examSizeDetail(photo, photo.dpi)}.</li>}
                <li>• {photo.noUpload ? 'How it is used' : 'File Size'}: {photo.description}</li>
                <li>• Background: {photo.background}.</li>
                {!isLive && <li>• Name & Date: {photo.nameDateNote ?? (photo.requiresNameAndDate ? 'Your name and the date the photo was taken must be printed on the photo.' : 'Add only if your notification asks for it.')}</li>}
                {!verified && <li>• Appearance: Use a recent photo with a clear face and follow any extra dress or background rule in the {exam.shortName} notice.</li>}
              </ul>
            </div>

            <div className="p-4 rounded-2xl border bg-muted/20 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600" />
                Signature & Document Guidelines
              </h3>
              <ul className="text-xs space-y-2 text-muted-foreground">
                {signature ? (
                  <>
                    <li>• Signature Size: {signature.description}</li>
                    <li>• Dimensions: {examSizeDetail(signature, photo.dpi)}.</li>
                    <li>• Ink & Paper: {signature.background}.</li>
                  </>
                ) : (
                  <li>• Follow the limits shown on the upload screen.</li>
                )}
                {exam.thumbSpec && <li>• Thumb Impression: {exam.thumbSpec.description}</li>}
                {exam.declarationSpec && <li>• Declaration: {exam.declarationSpec.description}</li>}
                {!isLive && <li>• Record Copy: Use the 1-click exam pack to keep a printable PDF copy.</li>}
              </ul>
            </div>
          </div>

          {exam.guidance && exam.guidance.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-foreground">Before You Apply for {exam.shortName}</h3>
              <ul className="text-sm leading-6 space-y-1.5 text-muted-foreground list-disc pl-5">
                {exam.guidance.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {exam.sources && exam.sources.length > 0 && (
            <p className="border-t border-border/60 pt-4 text-xs leading-6 text-muted-foreground">
              {exam.sources.length > 1 ? 'Sources' : 'Source'} (checked {EXAM_SPECS_CHECKED}):{' '}
              {exam.sources.map((source, i) => (
                <span key={source.url}>
                  {i > 0 && ' · '}
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">
                    {source.label}
                  </a>
                </span>
              ))}
            </p>
          )}
        </section>

        {/* Step-by-Step Walkthrough */}
        {!isLive && (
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
                Choose a recent image from your phone or computer. The tool crops it from the centre to {examSummary(exam).size}.
              </p>
            </div>
            <div className="space-y-2.5">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">
                2
              </div>
              <h3 className="font-bold text-sm text-foreground">{photo.requiresNameAndDate ? 'Print Name & Date' : photo.nameDateNote ? 'Check the Crop' : 'Optional Name & Date'}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {photo.nameDateNote
                  ? 'Make sure the whole subject is inside the preview. If it is cut off, crop the original closer to the right shape first.'
                  : exam.photoSpec.requiresNameAndDate
                  ? 'Keep "Print Applicant Name & Date of Photo" switched on and type your details. The banner sits at the bottom without covering the face.'
                  : 'Switch on "Print Applicant Name & Date of Photo" only if your notification asks for it. The banner sits at the bottom without covering the face.'}
              </p>
            </div>
            <div className="space-y-2.5">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">
                3
              </div>
              <h3 className="font-bold text-sm text-foreground">Download</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Download the JPG{photo.noUpload ? ' and print it' : ` (${examSummary(exam).kb})`}, or save a PDF copy for your records.
              </p>
            </div>
          </div>
        </section>
        )}

        {/* FAQ Section (Rendered as native details for AEO and LLM crawlability) */}
        <section className="bg-card border rounded-3xl p-6 lg:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              Frequently Asked Questions: {exam.shortName} Photo & Signature
            </h2>
            <p className="text-xs text-muted-foreground">Answers about sizes, formats, and upload rules.</p>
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
                      {examSummary(rel).kb}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-foreground line-clamp-2">
                    {rel.name}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {examSummary(rel).size} · {rel.photoSpec.noUpload === 'live' ? 'Live photo' : rel.photoSpec.requiresNameAndDate ? 'Name & Date' : 'Direct crop'}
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
