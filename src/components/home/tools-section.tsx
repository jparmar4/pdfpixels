'use client';

import { useDeferredValue, useEffect, useState, useMemo } from 'react';
import { Clock, FileImage, FileText, Files, Globe, Lock, Minimize2, PenLine, Search, ShieldCheck, Sparkles, Star, X } from 'lucide-react';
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
    { label: 'Summarize PDF', href: '/tools/summarize-pdf' },
    { label: 'Create PDF Form', href: '/tools/create-pdf-form' },
    { label: 'Edit PDF', href: '/tools/edit-pdf' },
    { label: 'Sign PDF', href: '/tools/sign-pdf' },
    { label: 'Remove background', href: '/tools/remove-image-background' },
  ];

  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div className="absolute inset-0 hero-grid" aria-hidden="true" />
      <div className="absolute inset-0 hero-spot" aria-hidden="true" />

      <div className="relative z-10 container mx-auto px-4 py-12 md:py-16 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
          <div className="hero-rise max-w-2xl">
            <p className="uhd-surface mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-soft">
              Private PDF &amp; image studio
            </p>
            {region ? (
              <>
                <h2 id="home-hero-title" className="text-4xl font-bold tracking-tight leading-[1.05] md:text-5xl">
                  Tools people in <span className="text-primary">{region.name}</span> use most
                </h2>
                <p id="home-hero-summary" className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                  Compress, convert, and edit files in seconds. Fast, free, and {region.localCopy}.
                </p>
              </>
            ) : (
              <>
                <h1 id="home-hero-title" className="text-balance text-[2.35rem] font-bold tracking-tight leading-[1.04] text-foreground sm:text-5xl lg:text-[3.55rem]">
                  Free online PDF &amp; image tools that just <span className="text-primary">work</span>
                </h1>
                <p id="home-hero-summary" className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                  {TOOL_COUNTS.totalPlus} free tools to compress, convert, edit, and secure your PDFs and images. Drop a file, pick a tool, and download a clean result.
                </p>
              </>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-muted-foreground">
              {trustItems.map((item) => (
                <span key={item.label} className="inline-flex max-w-full items-center gap-2">
                  <item.icon className="h-4 w-4 shrink-0 text-primary" />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>

          <HeroIllustration />
        </div>

        <div className="hero-rise mt-10 max-w-3xl" style={{ animationDelay: '0.08s' }}>
          <SmartFileRouter />

          <form
            action="/tools"
            method="get"
            role="search"
            toolname="search_pdfpixels_tools"
            tooldescription="Search free online PDF and image tools on PdfPixels by keyword, file format, or workflow task"
            onSubmit={(e) => e.preventDefault()}
            className="relative group z-20 mt-4"
          >
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
            </div>
            <input
              type="search"
              name="q"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${TOOL_COUNTS.totalPlus} tools — try “compress pdf”`}
              aria-label="Search tools"
              aria-controls="tools-directory"
              autoComplete="off"
              spellCheck={false}
              className="uhd-surface block w-full rounded-2xl border border-border bg-card py-3.5 pl-14 pr-12 text-base font-medium leading-5 shadow-soft placeholder:text-muted-foreground/70 transition-all duration-300 hover:border-primary/25 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute inset-y-0 right-0 pr-5 flex items-center text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            <span className="font-medium text-muted-foreground">Popular:</span>
            {quickLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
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
    </section>
  );
}

function PopularToolsMiniGrid() {
  const items = [
    { title: 'Compress PDF', href: '/tools/compress-pdf', desc: 'Reduce PDF file size while keeping text sharp.', icon: Minimize2, chip: 'Secure processing', tone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300' },
    { title: 'Merge PDF', href: '/tools/merge-pdf', desc: 'Combine multiple PDFs into one clean file.', icon: Files, chip: 'Runs in browser', tone: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300' },
    { title: 'Compress Image', href: '/tools/compress-image', desc: 'Shrink JPG, PNG, and WebP without a muddy look.', icon: FileImage, chip: 'Secure processing', tone: 'bg-sky-500/12 text-sky-600 dark:text-sky-300' },
    { title: 'Remove Background', href: '/tools/remove-image-background', desc: 'Cut out backgrounds and export a transparent PNG.', icon: Sparkles, chip: 'Private', tone: 'bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-300' },
    { title: 'PDF to Word', href: '/tools/pdf-to-word', desc: 'Turn PDF pages into an editable Word document.', icon: FileText, chip: 'Secure processing', tone: 'bg-violet-500/12 text-violet-600 dark:text-violet-300' },
    { title: 'Sign PDF', href: '/tools/sign-pdf', desc: 'Draw, type, or place a signature on any PDF.', icon: PenLine, chip: 'Private', tone: 'bg-rose-500/12 text-rose-600 dark:text-rose-300' },
  ];

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <TiltCard key={item.href} max={8} scale={1.02}>
          <Link
            href={item.href}
            className="uhd-surface group flex h-full items-start gap-4 rounded-[1.35rem] border border-border bg-card p-5 shadow-soft transition-all duration-300 hover:border-primary/25"
          >
            <div className={`icon-tile-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${item.tone}`}>
              <item.icon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                {item.title}
              </p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.desc}</p>
              <span className="mt-3 inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                {item.chip}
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
    <section className="bg-background">
      <ToolsHeader
        search={search}
        setSearch={setSearch}
        region={region}
      />

      <div className="container mx-auto px-4 lg:px-8 pt-2 md:pt-4">
        {!search && (
          <>
            <div className="flex items-center justify-between gap-3 mt-8">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight md:text-[1.85rem]">Popular tools</h2>
                <p className="mt-1 text-sm text-muted-foreground">Start with the workflows people open most.</p>
              </div>
              <Link href="/tools" className="text-sm font-medium text-primary hover:underline underline-offset-4">
                View all tools
              </Link>
            </div>
            <PopularToolsMiniGrid />
          </>
        )}
      </div>

      <div id="tools-directory" className="container mx-auto px-4 lg:px-8 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="scroll-carousel flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'btn-premium text-white'
                    : 'border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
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
              <h2 className="text-2xl font-semibold tracking-tight">Browse by job</h2>
              <p className="mt-1 text-sm text-muted-foreground">Jump straight to the category you need.</p>
            </div>
            <Link href="/tools" className="text-sm font-semibold text-primary hover:underline">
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
                  className="uhd-surface group flex items-center gap-3 rounded-[1.25rem] border border-border bg-card px-3.5 py-3.5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift-md"
                >
                  <span className={`icon-tile-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${theme.iconWrap}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground group-hover:text-primary">
                      {category.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">{category.tools.length} tools</span>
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
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Search className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-lg font-semibold text-muted-foreground">No tools found for &quot;{search}&quot;</p>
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
          <div className="rounded-[1.75rem] border border-border bg-card p-5 shadow-soft md:p-7">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Complete tool index</h2>
                <p className="mt-1 text-sm text-muted-foreground">Every tool, grouped so you can scan quickly.</p>
              </div>
              <Link href="/tools" className="text-sm font-semibold text-primary hover:underline">
                Open directory
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredCategories.map((category) => (
                <div key={category.id}>
                  <Link href={`/tools/category/${category.id}`} className="text-sm font-semibold text-foreground hover:text-primary">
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
