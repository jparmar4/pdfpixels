'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, Download, Quote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

type CitationFormat = 'html' | 'markdown' | 'apa' | 'bibtex';

interface CiteResearchBoxProps {
  title: string;
  shortTitle: string;
  canonicalUrl: string;
  year?: string;
  csvPath: string;
  jsonPath: string;
  bibtexKey: string;
  relatedStudies: Array<{
    title: string;
    href: string;
    stat: string;
  }>;
}

export function CiteResearchBox({
  title,
  shortTitle,
  canonicalUrl,
  year = '2026',
  csvPath,
  jsonPath,
  bibtexKey,
  relatedStudies,
}: CiteResearchBoxProps) {
  const [format, setFormat] = useState<CitationFormat>('html');
  const [copied, setCopied] = useState(false);

  const snippets: Record<CitationFormat, string> = {
    html: `<a href="${canonicalUrl}" target="_blank" rel="noopener">Source: ${shortTitle} — PdfPixels Research (${year})</a>`,
    markdown: `[Source: ${shortTitle} — PdfPixels Research (${year})](${canonicalUrl})`,
    apa: `PdfPixels Research. (${year}). ${title}. Retrieved from ${canonicalUrl}`,
    bibtex: `@misc{${bibtexKey},
  author = {{PdfPixels Research}},
  title = {${title}},
  year = {${year}},
  url = {${canonicalUrl}},
  note = {Licensed under CC BY 4.0}
}`,
  };

  const activeSnippet = snippets[format];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopied(true);
      toast.success(`Copied ${format.toUpperCase()} citation!`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Clipboard access denied — select and copy manually.');
    }
  };

  return (
    <section
      aria-labelledby="cite-dataset-heading"
      className="rounded-[1.75rem] border border-primary/20 bg-card/85 p-6 shadow-soft space-y-6 md:p-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            <Quote className="h-3.5 w-3.5" />
            <span>Open Dataset · CC BY 4.0</span>
          </div>
          <h2 id="cite-dataset-heading" className="text-xl font-extrabold tracking-tight text-foreground">
            Cite this study or download raw data
          </h2>
          <p className="text-sm text-muted-foreground">
            Free to quote, chart, or republish in articles, documentation, and research with attribution.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href={csvPath}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Data
          </a>
          <a
            href={jsonPath}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Download className="h-3.5 w-3.5" />
            JSON Data
          </a>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Citation format">
            {(
              [
                ['html', 'HTML Link'],
                ['markdown', 'Markdown'],
                ['apa', 'APA'],
                ['bibtex', 'BibTeX'],
              ] as Array<[CitationFormat, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={format === key}
                onClick={() => {
                  setFormat(key);
                  setCopied(false);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  format === key
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border/60 bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Button type="button" size="sm" onClick={() => void handleCopy()} className="h-8 gap-1.5 rounded-xl text-xs">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : `Copy ${format.toUpperCase()}`}
          </Button>
        </div>

        <pre className="overflow-x-auto rounded-2xl border border-border/70 bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100 select-all">
          <code>{activeSnippet}</code>
        </pre>
      </div>

      <div className="border-t border-border/50 pt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
            More Original Research from PdfPixels
          </h3>
          <Link href="/research" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            All research &amp; datasets <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {relatedStudies.map((study) => (
            <Link
              key={study.href}
              href={study.href}
              className="group rounded-xl border border-border/50 bg-background/70 px-4 py-3 transition-colors hover:border-primary/35"
            >
              <p className="text-sm font-bold text-foreground group-hover:text-primary">{study.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{study.stat}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
