'use client';

import { useDeferredValue, useEffect, useState, useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Clock, FileImage, Files, Minimize2, Search, ShieldCheck, Sparkles, Star, Wrench, X, Zap } from 'lucide-react';
import Link from 'next/link';
import { CategorySection } from '@/components/layout/category-section';
import { TOOL_COUNTS, toolCategories, ToolCategory, searchTools, searchPdfTools } from '@/lib/tools-data';
import { clearRecentTools, getPinnedTools, getRecentTools, SAVED_TOOLS_EVENT, type PinnedToolEntry, type RecentToolEntry } from '@/lib/recent-tools';
import { TypingText } from './typing-text';
import { SmartFileRouter } from './smart-file-router';
import { GeoRegion } from '@/lib/geo-data';

function ToolsHeader({
  search,
  setSearch,
  region,
  onSelectTab,
}: {
  search: string;
  setSearch: (val: string) => void;
  region?: GeoRegion;
  onSelectTab?: (tab: 'all' | 'pdf' | 'image') => void;
}) {
  const handleTabClick = (tab: 'all' | 'pdf' | 'image') => {
    onSelectTab?.(tab);
    const el = document.getElementById('tools-directory');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const trustItems = [
    { icon: Zap, label: 'No signup' },
    { icon: ShieldCheck, label: 'Private & secure' },
    { icon: Wrench, label: `${TOOL_COUNTS.totalPlus} free tools` },
    { icon: Clock, label: 'Results in seconds' },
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
    { label: 'Bank Statement to Excel', href: '/tools/bank-statement-to-excel' },
    { label: 'Sign PDF', href: '/tools/sign-pdf' },
    { label: 'Remove background', href: '/tools/remove-image-background' },
  ];

  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-accent/60 via-background to-background">
      <div className="absolute inset-0 hero-grid" aria-hidden="true" />
      <div className="absolute inset-0 hero-spot" aria-hidden="true" />
      <div className="pointer-events-none absolute top-16 left-[8%] hidden h-2 w-2 rounded-full bg-primary/40 animate-float lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute top-32 right-[12%] hidden h-1.5 w-1.5 rounded-full bg-violet-400/50 animate-float float-badge-2 lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-24 left-[18%] hidden h-1.5 w-1.5 rounded-full bg-sky-400/50 animate-float float-badge-3 lg:block" aria-hidden="true" />

      <div className="relative z-10 container mx-auto px-4 lg:px-8 py-14 md:py-20 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="hero-rise">
            {region ? (
              <>
                <h2 id="home-hero-title" className="text-4xl md:text-5xl font-bold tracking-tight mb-3 leading-[1.08]">
                  Tools people in <span className="gradient-text">{region.name}</span> use most
                </h2>
                <p id="home-hero-summary" className="text-base md:text-lg mb-8 max-w-2xl mx-auto leading-relaxed text-muted-foreground">
                  Compress, convert, and edit files in seconds. Fast, free, and {region.localCopy}.
                </p>
              </>
            ) : (
              <>
                <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground shadow-soft backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5 text-primary animate-sparkle" />
                  The complete PDF &amp; image toolkit — free forever
                </p>
                <h1 id="home-hero-title" className="text-balance text-4xl md:text-5xl lg:text-[3.4rem] font-bold tracking-tight mb-3 leading-[1.06]">
                  Free online PDF &amp; image tools that <span className="gradient-text whitespace-nowrap">just work</span>
                </h1>
                <p id="home-hero-summary" className="text-base md:text-lg mb-5 max-w-2xl mx-auto leading-relaxed text-muted-foreground">
                  Compress, convert, edit, and sign files in seconds — right in your browser.
                </p>
                <p className="text-base md:text-lg mb-8 font-medium text-foreground">
                  Try <TypingText />
                </p>
              </>
            )}
          </div>

          <form
            action="/tools"
            method="get"
            role="search"
            toolname="search_pdfpixels_tools"
            tooldescription="Search free online PDF and image tools on PdfPixels by keyword, file format, or workflow task"
            onSubmit={(e) => e.preventDefault()}
            className="hero-rise relative max-w-2xl mx-auto group z-20"
            style={{ animationDelay: '0.08s' }}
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
              className="block w-full pl-14 pr-12 py-4 border border-border rounded-2xl leading-5 bg-card shadow-premium placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all duration-300 text-base font-medium hover:shadow-lift-md hover:border-primary/25"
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

          <div className="hero-rise" style={{ animationDelay: '0.12s' }}>
            <SmartFileRouter />
          </div>

          <div className="hero-rise" style={{ animationDelay: '0.16s' }}>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px]">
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
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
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
                        className="inline-flex items-center rounded-full border border-primary/25 bg-primary/5 px-3 py-1 font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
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

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/pdf-tools"
                className="btn-premium inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
              >
                Explore PDF tools
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => handleTabClick('image')}
                className="icon-btn-premium inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-soft hover:border-primary/40 hover:text-primary"
              >
                Image tools
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium text-muted-foreground">
              {trustItems.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <item.icon className="h-4 w-4 text-primary/70" />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PopularToolsMiniGrid() {
  const items = [
    { title: 'Compress PDF', href: '/tools/compress-pdf', desc: 'Reduce file size fast', icon: Minimize2, chip: 'icon-violet' },
    { title: 'Merge PDF', href: '/tools/merge-pdf', desc: 'Combine multiple PDFs', icon: Files, chip: 'icon-blue' },
    { title: 'Compress Image', href: '/tools/compress-image', desc: 'Shrink JPG, PNG & WebP', icon: FileImage, chip: 'icon-emerald' },
    { title: 'Remove BG', href: '/tools/remove-image-background', desc: 'AI background removal', icon: Sparkles, chip: 'icon-violet', badge: 'AI' },
  ];

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mt-6 md:mt-8">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="group card-shine relative flex items-start gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift-md"
        >
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.chip} transition-transform duration-300 group-hover:scale-105`}>
            <item.icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
              {item.title}
              {item.badge ? (
                <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] ${item.badge === 'New' ? 'badge-secure' : 'badge-ai'}`}>
                  {item.badge}
                </span>
              ) : (
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-label="Popular" />
              )}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{item.desc}</p>
          </div>
        </Link>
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
  const [showAllCategories, setShowAllCategories] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('search') ?? params.get('q') ?? '';
    const tabParam = params.get('tab') ?? params.get('category') ?? '';
    if (qParam) setSearch(qParam);
    if (tabParam === 'pdf' || tabParam === 'pdf-tools') setActiveTab('pdf');
    else if (tabParam === 'image' || tabParam === 'image-tools') setActiveTab('image');
  }, []);

  // Defer heavy category filtering so typing stays responsive (INP).
  const deferredSearch = useDeferredValue(search);
  const query = deferredSearch.trim().toLowerCase();

  const filteredCategories = useMemo<ToolCategory[]>(() => {
    // 1. Filter by category tab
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

    // 2. Filter by search query using multi-term ranked search algorithm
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

  return (
    <section className="bg-background">
      <ToolsHeader
        search={search}
        setSearch={setSearch}
        region={region}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSearch('');
        }}
      />

      <div className="container mx-auto px-4 lg:px-8 pt-2 md:pt-4">
        {!search && (
          <>
            <div className="flex items-center justify-between gap-3 mt-6">
              <h2 className="text-lg md:text-xl font-semibold tracking-tight">Popular right now</h2>
              <Link href="/tools" className="text-sm font-medium text-primary hover:underline underline-offset-4">
                View all tools
              </Link>
            </div>
            <PopularToolsMiniGrid />
          </>
        )}
      </div>

      {/* Directory Category Filter Tabs */}
      <div id="tools-directory" className="container mx-auto px-4 lg:px-8 pt-4">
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

      <div className="container mx-auto px-4 lg:px-8 py-8 space-y-6">
        {search && (
          <p role="status" className="text-sm font-medium tabular-nums text-muted-foreground">
            {filteredCategories.reduce((acc, c) => acc + c.tools.length, 0)} tools match &quot;{search}&quot;
          </p>
        )}

        {(activeTab === 'all' && !query && !showAllCategories
          ? filteredCategories.slice(0, 4)
          : filteredCategories
        ).map((category) => (
          <CategorySection key={category.id} category={category} maxItems={activeTab === 'all' && !query ? 3 : 6} />
        ))}

        {activeTab === 'all' && !query && !showAllCategories && filteredCategories.length > 4 && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              type="button"
              onClick={() => setShowAllCategories(true)}
              className="btn-premium inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold"
            >
              Show all {filteredCategories.length} categories ({TOOL_COUNTS.totalPlus} tools)
            </button>
            <Link
              href="/tools"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary"
            >
              Open full tools directory <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}

        {filteredCategories.length === 0 && (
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
        )}
      </div>
    </section>
  );
}

export function ToolsSection({ region }: { region?: GeoRegion } = {}) {
  return <ToolsSectionInner region={region} />;
}
