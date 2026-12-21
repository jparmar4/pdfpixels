'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Award, Check, Code2, Copy, ExternalLink, Eye, Moon, ShieldCheck, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EMBED_TOOLS, type EmbedToolSpec } from '@/lib/embed-tools';
import { SITE_URL } from '@/lib/seo';

type SnippetTab = 'iframe' | 'badge-html' | 'badge-md';

export function EmbedBuilderClient() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get('tool')?.trim().toLowerCase();
  const initialTool =
    EMBED_TOOLS.find(
      (item) => item.embedSlug === initialParam || item.canonicalSlug === initialParam,
    ) ?? EMBED_TOOLS[0];

  const [selectedSlug, setSelectedSlug] = useState<EmbedToolSpec['embedSlug']>(initialTool.embedSlug);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [heightPx, setHeightPx] = useState<number>(initialTool.recommendedHeight);
  const [activeTab, setActiveTab] = useState<SnippetTab>('iframe');
  const [copied, setCopied] = useState<boolean>(false);

  const selected = EMBED_TOOLS.find((item) => item.embedSlug === selectedSlug) ?? EMBED_TOOLS[0];
  const widgetPath = `/embed/${selected.embedSlug}?theme=${theme}`;
  const publicWidgetUrl = `${SITE_URL}${widgetPath}`;
  const canonicalToolUrl = `${SITE_URL}/tools/${selected.canonicalSlug}`;
  const badgeSvgUrl = `${SITE_URL}/badge/pdfpixels-free-tools.svg`;

  const htmlSnippet = `<iframe
  src="${publicWidgetUrl}"
  title="${selected.title} - PdfPixels"
  width="100%"
  height="${heightPx}"
  style="border:1px solid ${theme === 'dark' ? '#1e293b' : '#e2e8f0'};border-radius:16px;overflow:hidden;"
  loading="lazy"
></iframe>
<p><a href="${canonicalToolUrl}" target="_blank" rel="noopener">Free ${selected.title} by PdfPixels</a></p>`;

  const badgeHtmlSnippet = `<a href="${canonicalToolUrl}" target="_blank" rel="noopener" title="Free ${selected.title} on PdfPixels">
  <img src="${badgeSvgUrl}" alt="Free PDF &amp; Image Tools — Powered by PdfPixels" width="224" height="36" loading="lazy" />
</a>`;

  const badgeMdSnippet = `[![Free ${selected.title} — Powered by PdfPixels](${badgeSvgUrl})](${canonicalToolUrl})`;

  const activeSnippet =
    activeTab === 'iframe' ? htmlSnippet : activeTab === 'badge-html' ? badgeHtmlSnippet : badgeMdSnippet;

  const handleSelectTool = (tool: EmbedToolSpec) => {
    setSelectedSlug(tool.embedSlug);
    setHeightPx(tool.recommendedHeight);
    setCopied(false);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopied(true);
      toast.success(
        activeTab === 'iframe'
          ? `Copied ${selected.title} embed HTML snippet!`
          : `Copied ${activeTab === 'badge-html' ? 'HTML' : 'Markdown'} badge snippet!`,
      );
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Clipboard permission denied — copy the snippet manually.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Controls & Snippet Configurator */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)]">
        <div className="rounded-3xl border border-border/60 bg-card/85 p-6 shadow-soft space-y-6">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              1. Choose Embeddable Tool ({EMBED_TOOLS.length})
            </label>
            <div className="grid max-h-[380px] gap-2 overflow-y-auto pr-1">
              {EMBED_TOOLS.map((tool) => {
                const active = tool.embedSlug === selected.embedSlug;
                return (
                  <button
                    key={tool.embedSlug}
                    type="button"
                    onClick={() => handleSelectTool(tool)}
                    className={`w-full rounded-2xl border px-4 py-3 text-left transition-all ${
                      active
                        ? 'border-primary/40 bg-primary/8 ring-1 ring-primary/25 shadow-xs'
                        : 'border-border/60 bg-background/70 hover:border-primary/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-foreground">{tool.title}</span>
                      <Badge variant={active ? 'default' : 'secondary'} className="text-[10px]">
                        /embed/{tool.embedSlug}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {tool.shortDescription}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              2. Select Widget Theme
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                  theme === 'light'
                    ? 'border-primary/40 bg-primary/10 text-primary ring-1 ring-primary/25'
                    : 'border-border/60 bg-background/70 text-muted-foreground hover:text-foreground'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light Theme
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                  theme === 'dark'
                    ? 'border-primary/40 bg-primary/10 text-primary ring-1 ring-primary/25'
                    : 'border-border/60 bg-background/70 text-muted-foreground hover:text-foreground'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark Theme
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="embed-height-input"
                className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground"
              >
                3. Container Height (px)
              </label>
              <span className="font-mono text-xs text-muted-foreground">{heightPx}px</span>
            </div>
            <input
              id="embed-height-input"
              type="range"
              min={520}
              max={820}
              step={20}
              value={heightPx}
              onChange={(e) => setHeightPx(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-muted-foreground leading-5">
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              Ad-free &amp; safe for portals
            </p>
            <p className="mt-1">
              All embed widgets omit display ads, navigation chrome, and registration prompts. Visitors stay on your domain while files process safely.
            </p>
          </div>
        </div>

        {/* Copyable HTML / Badge Snippet + Code Box */}
        <div className="min-w-0 rounded-3xl border border-border/60 bg-card/85 p-6 shadow-soft flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {activeTab === 'iframe' ? <Code2 className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {activeTab === 'iframe' ? 'Embed HTML Snippet' : 'Free Attribution Badge'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {activeTab === 'iframe'
                      ? 'Paste into WordPress HTML blocks, Webflow, Notion embeds, or custom documentation.'
                      : 'Lightweight vector SVG badge for resource pages, GitHub READMEs, and blog roundups.'}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={() => void handleCopySnippet()}
                className="btn-premium gap-2 rounded-xl"
                size="sm"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Snippet'}
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Embed format">
              {(
                [
                  ['iframe', 'Iframe Widget (HTML)'],
                  ['badge-html', 'Badge (HTML)'],
                  ['badge-md', 'Badge (Markdown)'],
                ] as Array<[SnippetTab, string]>
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => {
                    setActiveTab(tab);
                    setCopied(false);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    activeTab === tab
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-border/60 bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab !== 'iframe' && (
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border/50 bg-muted/25 px-4 py-3">
                <span className="text-xs font-semibold text-muted-foreground">Badge preview:</span>
                <img
                  src="/badge/pdfpixels-free-tools.svg"
                  alt="Free PDF & Image Tools — Powered by PdfPixels"
                  width={224}
                  height={36}
                />
              </div>
            )}

            <pre className="overflow-x-auto rounded-2xl border border-border/70 bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100 select-all">
              <code>{activeSnippet}</code>
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4 text-xs text-muted-foreground">
            <span>
              Widget endpoint: <code className="font-mono text-foreground">{widgetPath}</code>
            </span>
            <a
              href={widgetPath}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4"
            >
              Open standalone widget <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Live Iframe Preview */}
      <section aria-labelledby="embed-preview-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" />
            <h2 id="embed-preview-heading" className="text-xl font-bold text-foreground">
              Live Widget Preview — {selected.title} ({theme === 'dark' ? 'Dark' : 'Light'})
            </h2>
          </div>
          <Badge variant="outline" className="font-mono text-xs">
            width: 100% · height: {heightPx}px
          </Badge>
        </div>

        <div className="overflow-hidden rounded-3xl border border-border/70 bg-muted/25 p-2 sm:p-4 shadow-premium">
          <iframe
            key={`${selected.embedSlug}-${theme}`}
            src={widgetPath}
            title={`${selected.title} live embed preview`}
            width="100%"
            height={heightPx}
            className="w-full rounded-2xl border border-border/60 bg-background"
            loading="lazy"
          />
        </div>
      </section>
    </div>
  );
}
