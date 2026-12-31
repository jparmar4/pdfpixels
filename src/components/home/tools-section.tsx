'use client';

import { useDeferredValue, useEffect, useState, useMemo } from 'react';
import { ArrowRight, Clock, FileImage, FileText, Files, Globe, Lock, Minimize2, PenLine, Search, ShieldCheck, Sparkles, Star, X } from 'lucide-react';
import Link from 'next/link';
import { EnhancedToolCard } from '@/components/layout/category-section';
import { TOOL_COUNTS, toolCategories, ToolCategory, searchTools, searchPdfTools } from '@/lib/tools-data';
import { getCategoryTheme } from '@/lib/category-theme';
import { clearRecentTools, getPinnedTools, getRecentTools, SAVED_TOOLS_EVENT, type PinnedToolEntry, type RecentToolEntry } from '@/lib/recent-tools';
import { SmartFileRouter } from './smart-file-router';
import { HeroIllustration } from './hero-illustration';
import { GeoRegion } from '@/lib/geo-data';
import { TiltCard } from '@/components/ui/tilt-card';

function ToolsHeader({
  search,
  setSearch,
  region,
}: {
  search: string;
  setSearch: (val: string) => void;
  region?: GeoRegion;
}) {
  const trustItems = [
    { icon: Globe, label: 'No signup or software install' },
    { icon: Lock, label: 'Private processing' },
    { icon: ShieldCheck, label: 'No watermarks or daily caps' },
  ];

  const [pinnedTools, setPinnedTools] = useState<PinnedToolEntry[]>([]);
  const [recentTools, setRecentTools] = useState<RecentToolEntry[]>([]);

  useEffect(() => {
    const syncSaved = () => {
      setPinnedTools(getPinnedTools());
      setRecentTools(getRecentTools());
    };
    syncSaved();
    window.addEventListener(SAVED_TOOLS_EVENT, syncSaved);
    window.addEventListener('storage', syncSaved);
    return () => {
      window.removeEventListener(SAVED_TOOLS_EVENT, syncSaved);
      window.removeEventListener('storage', syncSaved);
    };
  }, []);

  const handleClearRecent = () => {
    clearRecentTools();
    setRecentTools([]);
  };

  const quickLinks = [
    { label: 'Compress PDF', href: '/tools/compress-pdf' },
    { label: 'Merge PDF', href: '/tools/merge-pdf' },
    { label: 'PDF to Word', href: '/tools/pdf-to-word' },
    { label: 'PDF to Excel', href: '/tools/pdf-to-excel' },
    { label: 'PDF to Markdown', href: '/tools/pdf-to-markdown' },
    { label: 'PDF to HTML', href: '/tools/pdf-to-html' },
    { label: 'Upscale PDF', href: '/tools/upscale-pdf' },
    { label: 'Summarize PDF', href: '/tools/summarize-pdf' },
    { label: 'Create PDF Form', href: '/tools/create-pdf-form' },
    { label: 'Edit PDF', href: '/tools/edit-pdf' },
    { label: 'Sign PDF', href: '/tools/sign-pdf' },
    { label: 'Remove background', href: '/tools/remove-image-background' },
  ];

  return (
    <section className="home-hero relative overflow-hidden">
      <div className="absolute inset-0 hero-grid" aria-hidden="true" />
      <div className="absolute inset-0 hero-spot" aria-hidden="true" />

      <div className="relative z-10 container mx-auto px-4 pb-10 pt-8 md:pb-12 md:pt-12 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_500px] xl:gap-10">
          <div className="min-w-0 max-w-2xl xl:max-w-[42rem]">
          <div className="hero-rise">
            <p className="eyebrow-pill mb-5">
              Private PDF &amp; image studio
            </p>
            {region ? (
              <>
                <h2 id="home-hero-title" className="home-hero-title text-balance text-4xl font-bold leading-[1.08] md:text-5xl">
                  Tools people in <span className="home-hero-accent">{region.name}</span> use most
                </h2>
                <p id="home-hero-summary" className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                  Compress, convert, and edit files in seconds. Fast, free, and {region.localCopy}.
                </p>
              </>
            ) : (
              <>
                <h1 id="home-hero-title" className="home-hero-title text-balance text-[2.25rem] font-bold leading-[1.08] text-foreground sm:text-5xl xl:text-[3.6rem]">
                  Free online PDF &amp; image tools that just <span className="home-hero-accent">work</span>
                </h1>
                <p id="home-hero-summary" className="mt-4 max-w-xl text-base leading-7 text-muted-foreground md:mt-5 md:text-lg md:leading-8">
                  {TOOL_COUNTS.totalPlus} free tools to compress, convert, edit, and secure your PDFs and images. Drop a file, pick a tool, and download a clean result.
                </p>
              </>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13px] font-medium text-foreground/80">
              {trustItems.map((item) => (
                <span key={item.label} className="inline-flex max-w-full items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-inset ring-primary/15">
                    <item.icon className="h-3.5 w-3.5 text-primary" />
                  </span>
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>

        <div className="hero-rise mt-7 md:mt-8" style={{ animationDelay: '0.08s' }}>
          <SmartFileRouter />

          <form
            action="/tools"
            method="get"
            role="search"
            toolname="search_pdfpixels_tools"
            tooldescription="Search free online PDF and image tools on PdfPixels by keyword, file format, or workflow task"
            onSubmit={(e) => e.preventDefault()}
            className="relative group z-20 mt-3"
          >
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-[18px] w-[18px] text-muted-foreground group-focus-within:text-primary transition-colors" />
            </div>
            <input
              type="search"
              name="q"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools — compress pdf"
              aria-label="Search tools"
              aria-controls="tools-directory"
              autoComplete="off"
              spellCheck={false}
              className="search-field block h-12 w-full rounded-xl pl-12 pr-12 text-base font-medium md:text-[15px]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute inset-y-0 right-1.5 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </form>

          <div className="chip-row mt-4 flex flex-wrap items-center gap-1.5 text-[13px]">
            <span className="mr-1 font-semibold text-foreground/80">Popular:</span>
            {quickLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="chip-link"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {(pinnedTools.length > 0 || recentTools.length > 0) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {pinnedTools.length > 0 && (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    Pinned:
                  </span>
                  {pinnedTools.map((item) => (
                    <Link
                      key={`pin-${item.href}`}
                      href={item.href}
                      className="inline-flex items-center rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-medium text-foreground transition-colors hover:border-amber-500/60 hover:bg-amber-500/15"
                    >
                      {item.name}
                    </Link>
                  ))}
                </>
              )}
              {recentTools.length > 0 && (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground/80">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Recent:
                  </span>
                  {recentTools.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="inline-flex items-center rounded-full border border-primary/25 bg-card px-3 py-1 font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                    >
                      {item.name}
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleClearRecent}
                    className="ml-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                    aria-label="Clear recent tools"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          )}
        </div>
          </div>

          <HeroIllustration />
        </div>
      </div>
    </section>
  );
}

function PopularToolsMiniGrid() {
  const items = [
    { title: 'Compress PDF', href: '/tools/compress-pdf', desc: 'Reduce PDF file size while keeping text sharp.', icon: Minimize2, chip: 'Secure processing', tone: 'tile-emerald' },
    { title: 'Merge PDF', href: '/tools/merge-pdf', desc: 'Combine multiple PDFs into one clean file.', icon: Files, chip: 'Runs in browser', tone: 'tile-indigo' },
    { title: 'Compress Image', href: '/tools/compress-image', desc: 'Shrink JPG, PNG, and WebP without a muddy look.', icon: FileImage, chip: 'Secure processing', tone: 'tile-sky' },
    { title: 'Remove Background', href: '/tools/remove-image-background', desc: 'Cut out backgrounds and export a transparent PNG.', icon: Sparkles, chip: 'Private', tone: 'tile-violet' },
    { title: 'PDF to Word', href: '/tools/pdf-to-word', desc: 'Turn PDF pages into an editable Word document.', icon: FileText, chip: 'Secure processing', tone: 'tile-blue' },
    { title: 'Sign PDF', href: '/tools/sign-pdf', desc: 'Draw, type, or place a signature on any PDF.', icon: PenLine, chip: 'Private', tone: 'tile-rose' },
  ];

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 xl:gap-5">
      {items.map((item) => (
        <TiltCard key={item.href} max={3}>
          <Link
            href={item.href}
            className={`uhd-surface feature-tool-card group flex h-full items-start gap-4 rounded-2xl border border-border bg-card p-4 hover:-translate-y-0.5 sm:p-5 ${item.tone}`}
          >
            <div className="icon-tile-solid flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] sm:h-[52px] sm:w-[52px]">
              <item.icon className="h-6 w-6" strokeWidth={2} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col self-stretch">
              <p className="font-display text-base font-semibold leading-6 tracking-[-0.02em] text-foreground transition-colors group-hover:text-primary">
                {item.title}
              </p>
              <p className="mt-1 text-sm leading-[1.4rem] text-muted-foreground">{item.desc}</p>
              <span className="mt-auto flex items-center justify-between gap-2 pt-3.5">
                <span className="meta-chip">{item.chip}</span>
                <span className="card-arrow" aria-hidden="true">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </span>
            </div>
          </Link>
        </TiltCard>
      ))}
    </div>
  );
}

function ToolsSectionInner({
  region,
  initialSearch = '',
  initialTab = 'all',
}: {
  region?: GeoRegion;
  initialSearch?: string;
  initialTab?: 'all' | 'pdf' | 'image' | 'popular' | 'ai';
}) {
  const [search, setSearch] = useState(initialSearch);
  const [activeTab, setActiveTab] = useState<'all' | 'pdf' | 'image' | 'popular' | 'ai'>(initialTab);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('search') ?? params.get('q') ?? '';
    const tabParam = params.get('tab') ?? params.get('category') ?? '';
    if (qParam) setSearch(qParam);
    if (tabParam === 'pdf' || tabParam === 'pdf-tools') setActiveTab('pdf');
    else if (tabParam === 'image' || tabParam === 'image-tools') setActiveTab('image');
  }, []);

  const deferredSearch = useDeferredValue(search);
  const query = deferredSearch.trim().toLowerCase();

  const filteredCategories = useMemo<ToolCategory[]>(() => {
    let baseCategories: ToolCategory[] = toolCategories;

    if (activeTab === 'pdf') {
      baseCategories = toolCategories
        .map((cat) => {
          if (cat.id.startsWith('pdf-')) return cat;
          if (cat.id === 'most-used') {
            return {
              ...cat,
              tools: cat.tools.filter((t) => t.category.startsWith('pdf') || t.slug.includes('pdf') || t.id === 'image-to-pdf'),
            };
          }
          return { ...cat, tools: [] };
        })
        .filter((cat) => cat.tools.length > 0);
    } else if (activeTab === 'image') {
      baseCategories = toolCategories
        .map((cat) => {
          if (cat.id.startsWith('pdf-')) return { ...cat, tools: [] };
          if (cat.id === 'most-used') {
            return {
              ...cat,
              tools: cat.tools.filter((t) => !t.category.startsWith('pdf') && t.id !== 'image-to-pdf'),
            };
          }
          return cat;
        })
        .filter((cat) => cat.tools.length > 0);
    } else if (activeTab === 'popular') {
      baseCategories = toolCategories
        .map((cat) => ({
          ...cat,
          tools: cat.tools.filter((t) => t.popular),
        }))
        .filter((cat) => cat.tools.length > 0);
    } else if (activeTab === 'ai') {
      baseCategories = toolCategories
        .map((cat) => ({
          ...cat,
          tools: cat.tools.filter((t) => t.isAI || t.processing === 'ai'),
        }))
        .filter((cat) => cat.tools.length > 0);
    }

    if (query) {
      const searchFn = activeTab === 'pdf' ? searchPdfTools : searchTools;
      const matchedSlugs = new Set(searchFn(query).map((t) => t.slug));
      return baseCategories
        .map((cat) => ({
          ...cat,
          tools: cat.tools.filter((t) => matchedSlugs.has(t.slug)),
        }))
        .filter((cat) => cat.tools.length > 0);
    }

    return baseCategories;
  }, [activeTab, query]);

  const tabs: Array<{ id: 'all' | 'pdf' | 'image' | 'popular' | 'ai'; label: string; icon?: typeof Star }> = [
    { id: 'all', label: `All tools (${TOOL_COUNTS.total})` },
    { id: 'pdf', label: `PDF tools (${TOOL_COUNTS.pdf})` },
    { id: 'image', label: `Image tools (${TOOL_COUNTS.image})` },
    { id: 'popular', label: 'Popular', icon: Star },
    { id: 'ai', label: 'AI tools', icon: Sparkles },
  ];

  const searchResults = filteredCategories.flatMap((category) => category.tools);

  return (
    <section className="relative">
      <ToolsHeader
        search={search}
        setSearch={setSearch}
        region={region}
      />

      <div className="container mx-auto px-4 lg:px-8 pt-2 md:pt-4">
        {!search && (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3 md:mt-8">
              <div>
                <h2 className="text-2xl font-bold md:text-[1.9rem]">Popular tools</h2>
                <p className="mt-1.5 text-[15px] text-muted-foreground">Start with the workflows people open most.</p>
              </div>
              <Link href="/tools" className="btn-surface group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold hover:text-primary">
                View all tools
                <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <PopularToolsMiniGrid />
          </>
        )}
      </div>

      <div id="tools-directory" className="container mx-auto px-4 lg:px-8 scroll-mt-20 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="scroll-carousel flex max-w-[calc(100%+8px)] items-center gap-2 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
                className="filter-pill flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold"
              >
                {tab.icon ? <tab.icon className="h-3.5 w-3.5" /> : null}
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'pdf' && (
            <Link
              href="/pdf-tools"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              Open dedicated PDF suite →
            </Link>
          )}
        </div>
      </div>

      {!query && (
        <div className="container mx-auto px-4 pt-8 lg:px-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">Browse by job</h2>
              <p className="mt-1 text-sm text-muted-foreground">Jump straight to the category you need.</p>
            </div>
            <Link href="/tools" className="shrink-0 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Full directory
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {filteredCategories.map((category) => {
              const Icon = category.icon;
              const theme = getCategoryTheme(category.id);
              return (
                <Link
                  key={category.id}
                  href={`/tools/category/${category.id}`}
                  className="uhd-surface group flex min-w-0 flex-col items-start gap-2.5 rounded-xl border border-border bg-card p-3.5 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:gap-3"
                >
                  <span className={`icon-tile-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${theme.iconWrap}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-5 text-foreground transition-colors group-hover:text-primary">
                      {category.name}
                    </span>
                    <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">{category.tools.length} tools</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 lg:px-8 py-10">
        {search && (
          <p role="status" className="mb-5 text-sm font-medium tabular-nums text-muted-foreground">
            {searchResults.length} tools match &quot;{search}&quot;
          </p>
        )}

        {search ? (
          searchResults.length > 0 ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {searchResults.slice(0, 18).map((tool) => (
                <EnhancedToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-input bg-card/60 px-4 py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Search className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="break-words text-lg font-semibold text-foreground">No tools found for &quot;{search}&quot;</p>
              <p className="text-sm text-muted-foreground mt-1">Try a different keyword or reset filters.</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={() => {
                    setSearch('');
                    setActiveTab('all');
                  }}
                  className="btn-premium rounded-lg px-3.5 py-2 text-sm font-semibold"
                >
                  Reset all filters
                </button>
                <Link href="/pdf-tools" className="rounded-lg border border-border px-3.5 py-2 text-sm font-medium hover:border-primary/40 hover:text-primary transition-colors">
                  All {TOOL_COUNTS.pdf} PDF tools
                </Link>
              </div>
            </div>
          )
        ) : (
          <div className="uhd-surface rounded-3xl border border-border bg-card p-5 md:p-8">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold md:text-2xl">Complete tool index</h2>
                <p className="mt-1 text-sm text-muted-foreground">Every tool, grouped so you can scan quickly.</p>
              </div>
              <Link href="/tools" className="shrink-0 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                Open directory
              </Link>
            </div>
            <div className="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredCategories.map((category) => (
                <div key={category.id} className="border-t border-border pt-4">
                  <Link href={`/tools/category/${category.id}`} className="font-display text-sm font-semibold tracking-[-0.01em] text-foreground transition-colors hover:text-primary">
                    {category.name}
                  </Link>
                  <ul className="mt-2 space-y-1.5">
                    {category.tools.slice(0, 6).map((tool) => (
                      <li key={tool.id}>
                        <Link href={`/tools/${tool.slug}`} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                          {tool.name}
                        </Link>
                      </li>
                    ))}
                    {category.tools.length > 6 ? (
                      <li>
                        <Link href={`/tools/category/${category.id}`} className="text-sm font-medium text-primary hover:underline">
                          View all {category.tools.length}
                        </Link>
                      </li>
                    ) : null}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function ToolsSection({ region }: { region?: GeoRegion } = {}) {
  return <ToolsSectionInner region={region} />;
}
