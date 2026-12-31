import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useCasePages } from '@/lib/use-cases';
import { BUSINESS_WORKFLOWS } from '@/lib/workflows';

const featuredWorkflows = [
  { slug: 'compress-pdf-for-google-classroom', label: 'Google Classroom file size limit' },
  { slug: 'resize-image-for-instagram', label: 'Resize photos for Instagram' },
  { slug: 'remove-background-product-photo', label: 'Remove background for Amazon & Etsy listings' },
  { slug: 'compress-image-for-whatsapp', label: 'Send better photos on WhatsApp' },
  { slug: 'convert-pdf-to-word-without-losing-formatting', label: 'Keep formatting from PDF to Word' },
  { slug: 'resize-image-for-passport-photo-us', label: 'Make a US passport-size photo for free' },
];

export function WorkflowGuides() {
  return (
    <section className="border-t border-border/50 py-12 md:py-16" aria-labelledby="workflow-guides-heading">
      <div className="container mx-auto max-w-6xl px-4 lg:px-8">
        <h2 id="workflow-guides-heading" className="text-2xl font-bold tracking-tight md:text-3xl">
          Get files ready for work, email, and applications
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
          Start with your task. These guides explain the settings to choose, the limits to check,
          and how to review your file before sharing it.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredWorkflows.map(({ slug, label }) => {
            const guide = useCasePages.find((entry) => entry.slug === slug);
            if (!guide) return null;
            return (
              <Link key={slug} href={`/use-cases/${slug}`} className="uhd-surface group rounded-2xl border border-border bg-card p-5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                <h3 className="font-semibold group-hover:text-primary">{label}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{guide.description}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  View steps <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>

        <div className="mt-10 rounded-3xl border border-primary/20 bg-card/80 p-6 md:p-8 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border/50 pb-4 mb-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                High-Compliance B2B Playbooks
              </p>
              <h3 className="text-xl font-extrabold tracking-tight text-foreground mt-1">
                Business &amp; Tax Document Workflows
              </h3>
            </div>
            <Link
              href="/workflows"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              Explore all {BUSINESS_WORKFLOWS.length} playbooks <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {BUSINESS_WORKFLOWS.slice(0, 3).map((wf) => (
              <Link
                key={wf.slug}
                href={`/workflows/${wf.slug}`}
                className="group rounded-xl border border-border bg-sunken p-4 transition-colors hover:border-primary/40 hover:bg-card"
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                  {wf.category} · {wf.badge}
                </span>
                <h4 className="mt-1.5 font-bold text-sm text-foreground group-hover:text-primary">
                  {wf.shortTitle}
                </h4>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground line-clamp-2">
                  {wf.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
