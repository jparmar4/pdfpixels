'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Code2, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackToolEvent } from '@/lib/analytics-events';
import { toast } from 'sonner';

interface ToolEmbedSnippetProps {
  embedSlug: string;
  canonicalSlug: string;
  toolName: string;
  recommendedHeight?: number;
}

export function ToolEmbedSnippet({
  embedSlug,
  canonicalSlug,
  toolName,
  recommendedHeight = 640,
}: ToolEmbedSnippetProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const snippet = `<iframe src="https://www.pdfpixels.com/embed/${embedSlug}" width="100%" height="${recommendedHeight}" style="border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;" loading="lazy" title="${toolName} — PdfPixels"></iframe>\n<p style="font-size:12px;margin-top:6px;">Powered by <a href="https://www.pdfpixels.com/tools/${canonicalSlug}" target="_blank" rel="noopener">${toolName} on PdfPixels</a></p>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      trackToolEvent('embed_code_copied', { tool_id: canonicalSlug });
      toast.success('Embed HTML copied — paste it into any webpage, blog, or LMS!');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error('Could not copy automatically — select the snippet below.');
    }
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 lg:px-8 mt-2 mb-4">
      <div className="rounded-2xl border border-border/60 bg-card/70 px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Code2 className="h-4 w-4 text-primary shrink-0" />
            <span className="font-semibold text-foreground">
              Run a blog, school portal, or team wiki?
            </span>
            <span className="hidden sm:inline text-muted-foreground">
              Embed this ad-free {toolName} widget on your site for free.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="rounded-full border border-primary/30 bg-primary/[0.06] px-3 py-1 text-xs font-bold text-primary transition-colors hover:bg-primary/12"
            >
              {open ? 'Hide Embed Code' : 'Get Free Embed Code'}
            </button>
          </div>
        </div>

        {open && (
          <div className="mt-3 space-y-2.5 border-t border-border/50 pt-3">
            <pre className="overflow-x-auto rounded-xl border border-border bg-muted/50 p-3 font-mono text-[11px] leading-relaxed text-foreground select-all">
              {snippet}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/embed?tool=${encodeURIComponent(embedSlug)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Customize theme &amp; height in Embed Studio
                <ExternalLink className="h-3 w-3" />
              </Link>
              <Button type="button" size="sm" onClick={() => void handleCopy()} className="h-8 gap-1.5 rounded-xl text-xs">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy HTML Snippet'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
