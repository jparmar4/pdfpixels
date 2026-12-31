'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { ShieldCheck, ExternalLink } from 'lucide-react';
import { ToolPageClient } from '@/components/layout/tool-page-client';
import type { ToolMeta } from '@/lib/tools-data';
import { ErrorBoundary } from '@/components/ui/error-boundary';

interface EmbedWidgetFrameProps {
  toolId: string;
  toolMeta?: ToolMeta;
  toolName: string;
  toolDescription: string;
  canonicalToolUrl: string;
  privacyNote: string;
}

export function EmbedWidgetFrame({
  toolId,
  toolMeta,
  toolName,
  toolDescription,
  canonicalToolUrl,
  privacyNote,
}: EmbedWidgetFrameProps) {
  const searchParams = useSearchParams();
  const rawTheme = searchParams.get('theme')?.trim().toLowerCase();
  const requestedTheme = rawTheme === 'dark' ? 'dark' : rawTheme === 'light' ? 'light' : null;
  const { setTheme } = useTheme();

  useEffect(() => {
    if (!requestedTheme) return;
    setTheme(requestedTheme);
    document.documentElement.classList.toggle('dark', requestedTheme === 'dark');
    document.documentElement.style.colorScheme = requestedTheme;
  }, [requestedTheme, setTheme]);

  return (
    <div
      className={
        requestedTheme === 'dark'
          ? 'dark flex min-h-screen flex-col justify-between bg-background text-foreground'
          : 'flex min-h-screen flex-col justify-between bg-background text-foreground'
      }
    >
      <main id="main-content" className="flex-1 w-full pb-2">
        <div className="mx-auto max-w-4xl">
          <ErrorBoundary>
            <ToolPageClient
              key={toolId}
              toolId={toolId}
              toolMeta={toolMeta}
              toolName={toolName}
              toolDescription={toolDescription}
            />
          </ErrorBoundary>
        </div>
      </main>

      <footer className="border-t border-border/60 bg-card/80 px-4 py-2.5 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Embed Mode · Zero Ads &amp; Zero Watermarks
          </span>
          <a
            href={canonicalToolUrl}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 font-semibold text-foreground/85 hover:text-primary transition-colors"
          >
            <span>{privacyNote}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}
