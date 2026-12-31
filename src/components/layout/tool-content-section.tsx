import Link from 'next/link';
import { CheckCircle2, Users, Sparkles, Shield, FileType, ArrowRight, BookOpen, Clock, AlertTriangle } from 'lucide-react';
import { toolContentMap } from '@/lib/tool-content-data';
import { getToolBySlug, type Tool } from '@/lib/tools-data';
import { blogPosts, consolidatedBlogSlugs } from '@/config/blog';
import { FAQAccordion } from '@/components/layout/faq-accordion';

/* ── Gradient accent line for section headers ── */
function SectionHeader({ icon: Icon, iconColor = 'text-primary', children }: {
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="h-1 w-16 rounded-full bg-gradient-to-r from-primary via-sky-400 to-emerald-400" />
      <h2 className="text-xl font-bold flex items-center gap-2.5">
        <Icon className={`w-5 h-5 ${iconColor}`} />
        {children}
      </h2>
    </div>
  );
}

function SubHeader({ icon: Icon, iconColor = 'text-primary', children }: {
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <div className="h-[3px] w-12 rounded-full bg-gradient-to-r from-primary/80 to-sky-400/60" />
      <h2 className="text-lg font-semibold flex items-center gap-2.5">
        <Icon className={`w-[18px] h-[18px] ${iconColor}`} />
        {children}
      </h2>
    </div>
  );
}

/* ── Related Tool Card ── */
function RelatedToolCard({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group flex min-w-0 items-center gap-3 p-3 rounded-xl border border-border bg-card shadow-(--elev-sm) hover:border-primary/40 hover:bg-accent/50 transition-all duration-200"
    >
      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{tool.name}</p>
        <p className="text-xs text-muted-foreground truncate">{tool.description}</p>
      </div>
      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
    </Link>
  );
}

/* ── How It Works Step ── */
function StepItem({ number, title, description, isLast }: { number: number; title: string; description: string; isLast: boolean }) {
  return (
    <div className="flex gap-4">
      {/* Connecting line and step number */}
      <div className="flex flex-col items-center">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-sky-500 text-white text-xs font-bold shadow-sm shadow-primary/20 ring-4 ring-primary/10">
          {number}
        </div>
        {!isLast && (
          <div className="w-px flex-1 bg-gradient-to-b from-primary/30 to-primary/5 mt-1" />
        )}
      </div>
      {/* Content */}
      <div className={`pb-6 ${isLast ? 'pb-0' : ''}`}>
        <p className="text-sm font-semibold text-foreground mb-1">{title}</p>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

/* ── Related Article Card ── */
function RelatedArticleCard({ slug, title, excerpt, date, readTime }: {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
}) {
  return (
    <Link
      href={`/blog/${slug}`}
      className="group block rounded-xl border border-border/40 p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-sm hover:shadow-primary/5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-sky-500/10 text-primary group-hover:from-primary/20 group-hover:to-sky-500/20 transition-colors">
          <BookOpen className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2 mb-1">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{excerpt}</p>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span>{date}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {readTime}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ── Curated guide links per tool (editorial override for top intents) ──
 * Keyword scoring below is a fallback. These hand-picked mappings guarantee
 * the tool → guide triangle for high-traffic intents so crawlers and answer
 * engines always find a complete cluster. Slugs must exist in blogPosts. */
const curatedRelatedGuides: Record<string, string[]> = {
  'join-images-online': ['combine-screenshots-into-one', 'make-a-photo-collage', 'passport-photo-signature-combined'],
  'blur-background': ['best-free-background-remover-online-comparison', 'ai-image-enhancer-fix-blurry-photos'],
  'retouch-photo': ['ai-image-enhancer-fix-blurry-photos', 'remove-exif-gps-data-from-photos'],
  'beautify-image': ['ai-image-enhancer-fix-blurry-photos', 'best-free-background-remover-online-comparison'],
  'upscale-pdf': ['image-dpi-for-print-vs-web-explained', 'image-to-text-ocr-extract-text', 'scan-documents-with-phone-to-pdf'],
  'upscale-image': ['ai-image-enhancer-fix-blurry-photos', 'image-dpi-for-print-vs-web-explained'],
  'square-image-cropper': ['make-a-photo-collage', 'combine-screenshots-into-one'],
  'circle-crop': ['best-free-background-remover-online-comparison', 'make-a-photo-collage'],
  'freehand-crop': ['best-free-background-remover-online-comparison', 'combine-screenshots-into-one', 'make-a-photo-collage'],
  'compress-pdf': ['how-to-reduce-pdf-file-size-without-losing-quality', 'reduce-pdf-size-for-email', 'how-to-compress-pdf-online'],
  'compress-pdf-to-100kb': ['compress-pdf-to-100kb-online-free', 'compress-pdf-under-1mb', 'compress-pdf-to-200kb-email-attachment', 'reduce-pdf-size-gmail-25mb-fix'],
  'compress-pdf-to-200kb': ['compress-pdf-to-200kb-email-attachment', 'compress-pdf-to-100kb-online-free', 'reduce-pdf-size-gmail-25mb-fix', 'compress-pdf-under-1mb'],
  'compress-pdf-to-300kb': ['how-to-reduce-pdf-file-size-without-losing-quality', 'compress-pdf-for-government-job-form-upload', 'compress-scanned-pdf-without-losing-quality'],
  'compress-pdf-to-500kb': ['reduce-pdf-size-for-email', 'how-to-reduce-pdf-file-size-without-losing-quality', 'compress-scanned-pdf-without-losing-quality'],
  'compress-pdf-under-1mb': ['compress-pdf-under-1mb', 'reduce-pdf-size-gmail-25mb-fix', 'how-to-send-large-pdf-files-through-email'],
  'merge-pdf': ['merge-pdf-online-free', 'document-management-software-small-business', 'pdf-automation-batch-workflow-business'],
  'split-pdf': ['pdf-automation-batch-workflow-business', 'document-management-software-small-business', 'how-to-send-large-pdf-files-through-email', 'free-pdf-editor-alternative-to-adobe'],
  'heic-to-jpg': ['heic-to-jpg-convert-iphone-photos', 'how-to-convert-heic-to-jpg-windows'],
  'image-to-pdf': ['convert-jpg-to-pdf-online-no-software', 'combine-screenshots-into-one', 'scan-documents-with-phone-to-pdf'],
  'pdf-to-jpg': ['convert-jpg-to-pdf-online-no-software', 'webp-vs-jpg-vs-png-which-format'],
  'png-to-jpeg': ['png-to-jpg-converter-how-when-to-switch', 'resize-signature-6x2-cm-300-dpi', 'webp-vs-jpg-vs-png-which-format'],
  'jpeg-to-png': ['png-to-jpg-converter-how-when-to-switch', 'webp-vs-jpg-vs-png-which-format'],
  'webp-to-jpg': ['webp-vs-jpg-vs-png-which-format'],
  'webp-to-png': ['webp-vs-jpg-vs-png-which-format'],
  'svg-to-png': ['svg-to-png-converter-free-guide'],
  'passport-size-photo': ['resize-photo-600x600-dv-lottery-visa', 'passport-photo-signature-combined', 'increase-image-size-in-kb-online'],
  'resize-image': ['image-dpi-for-print-vs-web-explained', 'resize-photo-600x600-dv-lottery-visa', 'increase-image-size-in-kb-online'],
  'convert-dpi': ['image-dpi-for-print-vs-web-explained', 'resize-signature-6x2-cm-300-dpi', 'increase-image-size-in-kb-online'],
  'resize-signature': ['resize-signature-6x2-cm-300-dpi', 'increase-image-size-in-kb-online', 'passport-photo-signature-combined', 'image-dpi-for-print-vs-web-explained'],
  'generate-signature': ['resize-signature-6x2-cm-300-dpi', 'how-to-sign-pdf-online-free', 'sign-pdf-on-phone'],
  'merge-photo-and-signature': ['passport-photo-signature-combined', 'resize-signature-6x2-cm-300-dpi', 'resize-photo-600x600-dv-lottery-visa'],
  'compress-image': ['best-free-online-image-compressor', 'reduce-photo-file-size', 'increase-image-size-in-kb-online'],
  'increase-image-size-in-kb': ['increase-image-size-in-kb-online', 'resize-signature-6x2-cm-300-dpi', 'reduce-photo-file-size'],
  'crop-image': ['combine-screenshots-into-one', 'resize-photo-600x600-dv-lottery-visa', 'make-a-photo-collage'],
  'remove-image-background': ['best-free-background-remover-online-comparison', 'ai-background-remover-free-tools-guide'],
  'increase-image-quality': ['ai-image-enhancer-fix-blurry-photos', 'image-dpi-for-print-vs-web-explained', 'image-to-text-ocr-extract-text'],
  'protect-pdf': ['password-protect-pdf-online-free', 'enterprise-esignature-pdf-security-compared', 'document-management-software-small-business'],
  'unlock-pdf': ['password-protect-pdf-online-free'],
  'redact-pdf': ['how-to-properly-redact-a-pdf-without-leaking-hidden-text', 'enterprise-esignature-pdf-security-compared', 'document-management-software-small-business'],
  'bates-numbering-pdf': ['document-management-software-small-business', 'enterprise-esignature-pdf-security-compared'],
  'ocr-pdf': ['image-to-text-ocr-extract-text', 'convert-scanned-pdf-to-word-ocr', 'document-management-software-small-business'],
  'pdf-to-csv': ['pdf-to-csv-converter-online-free', 'convert-bank-statement-pdf-to-excel-quickbooks-xero', 'document-management-software-small-business'],
  'pdf-to-excel': ['pdf-to-csv-converter-online-free', 'document-management-software-small-business'],
  'bank-statement-to-excel': ['convert-bank-statement-pdf-to-excel-quickbooks-xero', 'pdf-to-csv-converter-online-free', 'document-management-software-small-business'],
  'reorder-pdf-pages': ['pdf-automation-batch-workflow-business', 'document-management-software-small-business'],
  'delete-pdf-pages': ['pdf-automation-batch-workflow-business', 'document-management-software-small-business'],
  'add-watermark-pdf': ['add-confidential-watermark-to-pdf'],
  'add-page-numbers-to-pdf': ['add-page-numbers-to-pdf-online'],
  'remove-image-metadata': ['remove-exif-gps-data-from-photos'],
  'photo-metadata-viewer': ['remove-exif-gps-data-from-photos'],
  'sign-pdf': ['how-to-sign-pdf-online-free', 'enterprise-esignature-pdf-security-compared', 'fill-sign-irs-tax-forms-online-free'],
  'edit-pdf': ['how-to-edit-pdf-online-free-adobe-alternative', 'free-pdf-editor-alternative-to-adobe', 'fill-sign-irs-tax-forms-online-free'],
  'fill-pdf': ['fill-sign-irs-tax-forms-online-free', 'fill-pdf-form-online-free'],
  'pdf-to-word': ['pdf-to-word-converter-guide', 'pdf-to-word-conversion-problems-fix', 'convert-scanned-pdf-to-word-ocr'],
  'word-to-pdf': ['convert-jpg-to-pdf-online-no-software', 'free-pdf-editor-alternative-to-adobe'],
  'qbo-ofx-qfx-to-excel-csv': ['qbo-ofx-qfx-to-excel-csv-quickbooks-import-fix', 'convert-bank-statement-pdf-to-excel-quickbooks-xero', 'pdf-to-csv-converter-online-free'],
  'uscis-pdf-packet-merger': ['uscis-immigration-court-pdf-upload-rules-2026', 'compress-pdf-complete-guide', 'how-to-properly-redact-a-pdf-without-leaking-hidden-text'],
  'flatten-pdf': ['uscis-immigration-court-pdf-upload-rules-2026', 'fill-sign-irs-tax-forms-online-free', 'how-to-properly-redact-a-pdf-without-leaking-hidden-text'],
  'pdf-to-pdfa': ['uscis-immigration-court-pdf-upload-rules-2026', 'document-management-software-small-business'],
  'amazon-fba-thermal-label-converter': ['convert-8-5x11-pdf-shipping-labels-to-4x6-thermal-printer', 'pdf-automation-batch-workflow-business'],
  'shipping-label-cropper': ['convert-8-5x11-pdf-shipping-labels-to-4x6-thermal-printer', 'pdf-automation-batch-workflow-business'],
  'crop-pdf': ['convert-8-5x11-pdf-shipping-labels-to-4x6-thermal-printer', 'free-pdf-editor-alternative-to-adobe'],
};

/* ── Find related blog posts by matching tool slug keywords to blog post keywords ── */
function findRelatedArticles(toolSlug: string, toolName: string): typeof blogPosts {
  const activePosts = blogPosts.filter((post) => !consolidatedBlogSlugs.has(post.slug));

  const curated = curatedRelatedGuides[toolSlug];
  if (curated?.length) {
    const bySlug = new Map(activePosts.map((post) => [post.slug, post]));
    const picks = curated.map((slug) => bySlug.get(slug)).filter((post): post is (typeof blogPosts)[number] => Boolean(post));
    if (picks.length > 0) return picks.slice(0, 3);
  }

  const slugParts = toolSlug.split('-').filter(Boolean);
  const keywords = slugParts.length > 0 ? slugParts : [toolName.toLowerCase()];

  const scored = activePosts
    .map((post) => {
      let score = 0;
      const postKeywordsLower = post.keywords.map((k) => k.toLowerCase());
      const titleLower = post.title.toLowerCase();
      const excerptLower = post.excerpt.toLowerCase();

      for (const kw of keywords) {
        if (kw.length < 2) continue;
        for (const pk of postKeywordsLower) {
          if (pk.includes(kw)) score += 2;
        }
        if (titleLower.includes(kw)) score += 1;
        if (excerptLower.includes(kw)) score += 1;
      }
      return { post, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((item) => item.post);
}

/* ── Main Component ── */
export function ToolContentSection({ toolSlug, toolName, isAI, processing, hideDirectAnswer = false, hideFaqs = false }: {
  toolSlug: string;
  toolName: string;
  isAI?: boolean;
  processing: 'client' | 'server' | 'ai';
  hideDirectAnswer?: boolean;
  hideFaqs?: boolean;
}) {
  const content = toolContentMap[toolSlug];
  const relatedArticles = findRelatedArticles(toolSlug, toolName);

  // Fallback for tools without content data
  if (!content) {
    return (
      <section className="container mx-auto px-4 lg:px-8 py-12 border-t border-border/30">
        <div className="max-w-3xl mx-auto">
          <SectionHeader icon={Sparkles} iconColor="text-primary">
            About {toolName}
          </SectionHeader>
          <p className="text-muted-foreground text-sm leading-relaxed mt-4">
            {toolName} is a free online tool by PdfPixels.
            {processing === 'client' ? ' Most of this tool runs in your browser. HEIC photos are converted on our servers first.' : ' Files are processed on our servers for this request and temporary files are deleted on supported flows.'}
            {isAI && ' Powered by advanced AI technology for professional-quality results.'}
            {' '}No registration, no watermarks, completely free.
          </p>

          {/* Related articles even in fallback */}
          {relatedArticles.length > 0 && (
            <div className="mt-10">
<SubHeader icon={BookOpen} iconColor="text-info">
                Related Articles
              </SubHeader>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                {relatedArticles.map((article) => (
                  <RelatedArticleCard
                    key={article.slug}
                    slug={article.slug}
                    title={article.title}
                    excerpt={article.excerpt}
                    date={article.date}
                    readTime={article.readTime}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  const relatedTools = content.relatedTools
    .map(slug => getToolBySlug(slug))
    .filter((t): t is Tool => !!t);

  return (
    <section className="below-fold-auto container mx-auto px-4 lg:px-8 py-12 border-t border-border/30">
      <div className="max-w-4xl mx-auto space-y-10">

        {/* About Section */}
        <div>
          <SectionHeader icon={Sparkles} iconColor="text-primary">
            About {toolName}
          </SectionHeader>
          {!hideDirectAnswer && content.directAnswer && (
            <p id="direct-answer" className="text-foreground font-medium text-base leading-relaxed mt-4 mb-3 border-l-4 border-primary/60 pl-4 py-1">
              {content.directAnswer}
            </p>
          )}
          <p className="text-muted-foreground text-sm leading-relaxed mt-4">
            {content.about}
          </p>
        </div>

        {/* Key Features */}
        <div>
          <SubHeader icon={CheckCircle2} iconColor="text-success">
            Key Features
          </SubHeader>
          <ul className="grid sm:grid-cols-2 gap-3 mt-4">
            {content.features.map((feature, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-success" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Use Cases */}
        <div>
          <SubHeader icon={Users} iconColor="text-info">
            Who Uses This Tool?
          </SubHeader>
          <ul className="space-y-2.5 mt-4">
            {content.useCases.map((useCase, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <span className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-sky-500 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                {useCase}
              </li>
            ))}
          </ul>
        </div>

        {/* How to Use */}
        <div>
          <SubHeader icon={Sparkles} iconColor="text-violet-500">
            How to Use {toolName}
          </SubHeader>
          <div className="mt-4 space-y-0">
            {content.steps ? (
              content.steps.map((step, i) => (
                <StepItem
                  key={i}
                  number={i + 1}
                  title={step.title}
                  description={step.description}
                  isLast={i === content.steps!.length - 1}
                />
              ))
            ) : (
              <>
                <StepItem
                  number={1}
                  title="Upload"
                  description={`Drag and drop your file or click to browse. Supports ${content.supportedFormats}.`}
                  isLast={false}
                />
                <StepItem
                  number={2}
                  title="Configure"
                  description="Adjust settings like quality, size, effects, or format to match your needs."
                  isLast={false}
                />
                <StepItem
                  number={3}
                  title="Download"
                  description={`Click process and download your result. ${processing === 'ai' ? 'AI processing takes 10-30 seconds.' : 'Results are instant.'}`}
                  isLast={true}
                />
              </>
            )}
          </div>
        </div>

        {/* Common Problems */}
        {content.commonProblems && content.commonProblems.length > 0 && (
          <div>
            <SubHeader icon={AlertTriangle} iconColor="text-amber-500">
              Troubleshooting & Common Problems
            </SubHeader>
            <div className="mt-4 space-y-4">
              {content.commonProblems.map((cp, i) => (
                <div key={i} className="rounded-xl border border-border/50 bg-card/50 p-4">
                  <h3 className="text-sm font-semibold text-foreground mb-1.5">{cp.problem}</h3>
                  <p className="text-sm text-muted-foreground">{cp.solution}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FAQ Accordion */}
        {!hideFaqs && content.faqs.length > 0 && (
          <div>
            <SubHeader icon={BookOpen} iconColor="text-amber-500">
              Frequently Asked Questions
            </SubHeader>
            <FAQAccordion faqs={content.faqs} />
          </div>
        )}

        {/* Trust Signals */}
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-full">
            <Shield className="w-3.5 h-3.5" /> 100% Free — No Signup
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-full">
            <Shield className="w-3.5 h-3.5" /> {toolSlug === 'image-to-text' ? 'Browser OCR; HEIC and High Accuracy upload for that step' : toolSlug === 'html-to-pdf' ? 'Local HTML in browser; URL fetch uses our server' : processing === 'client' ? 'Runs in your browser — files stay on this device' : 'Server job — temp files deleted'}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-full">
            <FileType className="w-3.5 h-3.5" /> {content.supportedFormats}
          </div>
          {isAI && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" /> AI-Powered
            </div>
          )}
        </div>

        {/* Related Tools */}
        {relatedTools.length > 0 && (
          <div>
            <SubHeader icon={ArrowRight} iconColor="text-primary">
              Related Tools
            </SubHeader>
            <div className="grid sm:grid-cols-2 gap-2.5 mt-4">
              {relatedTools.map(rt => (
                <RelatedToolCard key={rt.id} tool={rt} />
              ))}
            </div>
          </div>
        )}

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <div>
            <SubHeader icon={BookOpen} iconColor="text-info">
              Related Articles
            </SubHeader>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
              {relatedArticles.map((article) => (
                <RelatedArticleCard
                  key={article.slug}
                  slug={article.slug}
                  title={article.title}
                  excerpt={article.excerpt}
                  date={article.date}
                  readTime={article.readTime}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
