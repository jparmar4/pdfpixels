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
      <section className="relative overflow-hidden border-b border-border/50 bg-background">
        <div className="absolute inset-0 hero-grid" aria-hidden="true" />
        <div className="absolute inset-0 hero-spot" aria-hidden="true" />
        <div className="relative z-10 container mx-auto px-4 py-10 lg:px-8 md:py-14">
          <div className="max-w-3xl">
            <p className="inline-flex items-center rounded-full border border-primary/15 bg-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-soft">Tool directory</p>
            <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Find the right PDF or image tool
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              {TOOL_COUNTS.total} free tools, grouped by job. Search, jump to a category, or start with a popular workflow.
            </p>
          </div>

          <form role="search" className="relative mt-8 max-w-3xl" onSubmit={(event) => event.preventDefault()}>
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search tools — compress, merge, word, bank statement, background…"
              aria-label="Search tools"
              className="block w-full rounded-2xl border border-border bg-card py-3.5 pl-14 pr-12 text-base font-medium shadow-soft placeholder:text-muted-foreground/70 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 flex items-center pr-5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-5 w-5" />
              </button>
            ) : null}
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            <span className="font-medium text-muted-foreground">Start here:</span>
            {QUICK_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="sticky top-16 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="container mx-auto flex flex-col gap-3 px-4 py-3 lg:px-8">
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
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold ${
                  activeTab === tab.id ? 'btn-premium text-white' : 'border border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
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
          <div className="scroll-carousel flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                activeCategory === 'all' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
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
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    activeCategory === category.id
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'
                  }`}
                >
                  {normalizeDisplayText(category.name)}
                  <span className="ml-1.5 tabular-nums opacity-70">{category.tools.filter((tool) => matchesTab(tool, activeTab)).length}</span>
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
            <section key={category.id} id={category.id} className="scroll-mt-36 rounded-[1.75rem] border border-border bg-card p-5 shadow-soft md:p-7">
              <div className="mb-5 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-tight md:text-2xl">{normalizeDisplayText(category.name)}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getCategoryTheme(category.id).chip}`}>
                      {category.tools.length}
                    </span>
                  </div>
                  <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{normalizeDisplayText(category.description)}</p>
                </div>
                <Link href={`/tools/category/${category.id}`} className="text-sm font-semibold text-primary hover:underline">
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
