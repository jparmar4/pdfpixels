'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FileImage, FileText, LayoutGrid, Search, Sparkles, Star, X } from 'lucide-react';
import { TOOL_COUNTS, toolCategories, allTools, searchTools, type Tool, type ToolCategory } from '@/lib/tools-data';
import { EnhancedToolCard } from '@/components/layout/category-section';
import { normalizeDisplayText } from '@/lib/display-text';
import { getCategoryTheme } from '@/lib/category-theme';

type DirectoryTab = 'all' | 'pdf' | 'image' | 'popular' | 'ai';

const QUICK_LINKS = [
  { label: 'Compress PDF', href: '/tools/compress-pdf' },
  { label: 'Merge PDF', href: '/tools/merge-pdf' },
  { label: 'Split PDF', href: '/tools/split-pdf' },
  { label: 'PDF to Word', href: '/tools/pdf-to-word' },
  { label: 'PDF to Excel', href: '/tools/pdf-to-excel' },
  { label: 'Sign PDF', href: '/tools/sign-pdf' },
  { label: 'Compress Image', href: '/tools/compress-image' },
  { label: 'Remove Background', href: '/tools/remove-image-background' },
];

function matchesTab(tool: Tool, tab: DirectoryTab) {
  if (tab === 'all') return true;
  if (tab === 'popular') return Boolean(tool.popular);
  if (tab === 'ai') return Boolean(tool.isAI || tool.processing === 'ai');
  if (tab === 'pdf') return tool.category.startsWith('pdf') || ['image-to-pdf', 'scan-to-pdf', 'csv-to-pdf'].includes(tool.id);
  return !tool.category.startsWith('pdf') && !['image-to-pdf', 'scan-to-pdf', 'csv-to-pdf'].includes(tool.id);
}

export function ToolsClient() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<DirectoryTab>('all');
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || params.get('search') || '';
    const cat = params.get('category') || params.get('tab') || '';
    if (q) setSearchQuery(q);
    if (cat === 'pdf' || cat === 'pdf-tools') setActiveTab('pdf');
    else if (cat === 'image' || cat === 'image-tools') setActiveTab('image');
    else if (cat === 'popular') setActiveTab('popular');
    else if (cat === 'ai') setActiveTab('ai');
    else if (cat && toolCategories.some((category) => category.id === cat)) setActiveCategory(cat);
  }, []);

  const visibleCategories = useMemo<ToolCategory[]>(() => {
    const query = searchQuery.trim();
    const matched = query ? searchTools(query) : allTools;
    const allowed = new Set(matched.filter((tool) => matchesTab(tool, activeTab)).map((tool) => tool.slug));

    return toolCategories
      .map((category) => ({
        ...category,
        tools: category.tools.filter((tool) => allowed.has(tool.slug)),
      }))
      .filter((category) => category.tools.length > 0)
      .filter((category) => activeCategory === 'all' || category.id === activeCategory);
  }, [searchQuery, activeTab, activeCategory]);

  const resultCount = visibleCategories.reduce((total, category) => total + category.tools.length, 0);

  const tabs: Array<{ id: DirectoryTab; label: string }> = [
    { id: 'all', label: `All tools (${TOOL_COUNTS.total})` },
    { id: 'pdf', label: `PDF (${TOOL_COUNTS.pdf})` },
    { id: 'image', label: `Image (${TOOL_COUNTS.image})` },
    { id: 'popular', label: 'Popular' },
    { id: 'ai', label: 'AI' },
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="absolute inset-0 hero-grid" aria-hidden="true" />
        <div className="absolute inset-0 hero-spot" aria-hidden="true" />
        <div className="relative z-10 container mx-auto px-4 py-10 lg:px-8 md:py-14">
          <div className="max-w-3xl">
            <p className="eyebrow-pill">Tool directory</p>
            <h1 className="mt-5 text-balance text-4xl font-bold leading-[1.1] text-foreground md:text-5xl">
              Find the right PDF or image tool
            </h1>
            <p id="direct-answer" className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              PdfPixels has {TOOL_COUNTS.total} free PDF and image tools, grouped by job. Search, jump to a category, or start with a popular workflow. No signup and no watermark.
            </p>
          </div>

          <form role="search" className="relative mt-8 max-w-3xl" onSubmit={(event) => event.preventDefault()}>
            <Search className="pointer-events-none absolute left-5 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search tools — compress, merge, word…"
              aria-label="Search tools"
              className="search-field block h-14 w-full rounded-xl pl-14 pr-12 text-base font-medium"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-2 my-auto flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-5 w-5" />
              </button>
            ) : null}
          </form>

          <div className="chip-row mt-4 flex flex-wrap items-center gap-1.5 text-[13px]">
            <span className="mr-1 font-semibold text-foreground/80">Start here:</span>
            {QUICK_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="chip-link">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="sticky top-16 z-30 border-b border-border bg-[color-mix(in_srgb,var(--background)_90%,transparent)] shadow-[0_10px_24px_-22px_rgba(16,24,40,0.4)] backdrop-blur-md">
        <div className="container mx-auto flex flex-col gap-2 px-4 py-3 lg:px-8">
          <div className="scroll-carousel flex items-center gap-2 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setActiveCategory('all');
                }}
                aria-pressed={activeTab === tab.id}
                className="filter-pill inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold"
              >
                {tab.id === 'popular' ? <Star className="mr-1.5 inline h-3.5 w-3.5" /> : null}
                {tab.id === 'ai' ? <Sparkles className="mr-1.5 inline h-3.5 w-3.5" /> : null}
                {tab.id === 'pdf' ? <FileText className="mr-1.5 inline h-3.5 w-3.5" /> : null}
                {tab.id === 'image' ? <FileImage className="mr-1.5 inline h-3.5 w-3.5" /> : null}
                {tab.id === 'all' ? <LayoutGrid className="mr-1.5 inline h-3.5 w-3.5" /> : null}
                {tab.label}
              </button>
            ))}
          </div>
          <div className="scroll-carousel -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeCategory === 'all' ? 'border-primary/30 bg-accent text-accent-foreground' : 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              Every category
            </button>
            {toolCategories
              .filter((category) => matchesTabCategory(category, activeTab))
              .map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(activeCategory === category.id ? 'all' : category.id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeCategory === category.id
                      ? 'border-primary/40 bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'
                  }`}
                >
                  {normalizeDisplayText(category.name)}
                  <span className="ml-1.5 font-normal tabular-nums">{category.tools.filter((tool) => matchesTab(tool, activeTab)).length}</span>
                </button>
              ))}
          </div>
        </div>
      </div>

      <section className="container mx-auto space-y-6 px-4 py-8 lg:px-8">
        <p role="status" className="text-sm font-medium text-muted-foreground">
          {resultCount} {resultCount === 1 ? 'tool' : 'tools'}
          {searchQuery ? ` matching “${searchQuery}”` : ''}
        </p>

        {visibleCategories.length > 0 ? (
          visibleCategories.map((category) => (
            <section key={category.id} id={category.id} className="scroll-mt-48 rounded-3xl border border-border bg-card p-4 sm:p-5 md:p-7">
              <div className="mb-5 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold md:text-2xl">{normalizeDisplayText(category.name)}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getCategoryTheme(category.id).chip}`}>
                      {category.tools.length}
                    </span>
                  </div>
                  <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{normalizeDisplayText(category.description)}</p>
                </div>
                <Link href={`/tools/category/${category.id}`} className="btn-surface inline-flex h-9 shrink-0 items-center self-start rounded-lg px-3.5 text-[13px] font-semibold hover:text-primary sm:self-auto">
                  Open category
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {category.tools.map((tool) => (
                  <EnhancedToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </section>
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-border py-16 text-center">
            <Search className="mx-auto h-7 w-7 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold">No tools found</h2>
            <p className="mt-1 text-sm text-muted-foreground">Try another word, or reset the filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveTab('all');
                setActiveCategory('all');
              }}
              className="btn-premium mt-5 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Show every tool
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function matchesTabCategory(category: ToolCategory, tab: DirectoryTab) {
  return category.tools.some((tool) => matchesTab(tool, tab));
}
