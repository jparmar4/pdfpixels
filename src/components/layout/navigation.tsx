'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  FileText,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Upload,
  Workflow,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Tool } from '@/lib/tools-data';
import { preloadToolCatalog, useNavCounts, useToolCatalog, type ToolCatalog } from '@/hooks/use-tool-catalog';
import { useAppStore } from '@/store/app-store';
import { normalizeDisplayText } from '@/lib/display-text';
import { RecentFilesVaultTrigger } from '@/components/layout/recent-files-drawer';
import { BrandMark } from '@/components/layout/brand-mark';
import {
  getChromeDictionary,
  localeCategoryHref,
  localeHubHref,
  localeToolHref,
  localeToolName,
} from '@/lib/locale-chrome';
import { getChromeExtra } from '@/lib/locale-chrome-extra';

type SearchFilter = 'all' | 'pdf' | 'image' | 'popular';

function findTools(catalog: ToolCatalog | null, query: string, filter: SearchFilter): Tool[] {
  if (!catalog) return [];
  const { allTools, allPdfTools, allImageTools, searchTools } = catalog;
  if (!query.trim()) {
    if (filter === 'all') return [];
    const pool = filter === 'pdf' ? allPdfTools : filter === 'image' ? allImageTools : allTools.filter((t) => t.popular);
    return pool.slice(0, 20);
  }
  const matched = searchTools(query);
  if (filter === 'all') return matched.slice(0, 20);
  if (filter === 'popular') return matched.filter((t) => t.popular).slice(0, 20);
  const pdfIds = new Set(allPdfTools.map((t) => t.id));
  return matched.filter((t) => pdfIds.has(t.id) === (filter === 'pdf')).slice(0, 20);
}

export function Navigation({ lang = 'en' }: { lang?: string }) {
  const chrome = getChromeDictionary(lang);
  const hubHref = localeHubHref(lang);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<SearchFilter>('all');
  const [scrolled, setScrolled] = useState(false);
  const [activeMegaCategory, setActiveMegaCategory] = useState<string | null>(null);
  const { setTheme, resolvedTheme } = useTheme();
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    setThemeReady(true);
  }, []);

  const isDark = themeReady && resolvedTheme === 'dark';
  const [searchFocused, setSearchFocused] = useState(false);
  const megaTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchDialogRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const setActiveTool = useAppStore((state) => state.setActiveTool);

  const catalog = useToolCatalog(searchOpen || mobileMenuOpen || activeMegaCategory !== null, searchOpen || mobileMenuOpen);
  const counts = useNavCounts(catalog);
  const TOOL_COUNTS = counts ?? { total: 0, pdf: 0, image: 0, workflows: 0 };
  const toolCategories = catalog?.toolCategories ?? [];
  const pdfToolGroups = catalog?.pdfToolGroups ?? [];
  const featuredTools = useMemo(() => catalog?.allTools.filter((tool) => tool.popular).slice(0, 6) ?? [], [catalog]);
  const searchResults = useMemo(() => findTools(catalog, searchQuery, searchFilter), [catalog, searchQuery, searchFilter]);


  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleDarkMode = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const targetTag = (event.target as HTMLElement).tagName;
      const isTypingTarget = ['INPUT', 'TEXTAREA'].includes(targetTag);

      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') || (event.key === '/' && !isTypingTarget)) {
        event.preventDefault();
        setSearchOpen(true);
        setSearchFocused(true);
        setTimeout(() => searchRef.current?.focus(), 50);
      }

      if (event.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
        setSearchFocused(false);
        setActiveMegaCategory(null);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchFilter('all');
    setSearchFocused(false);
  };

  // Keep Tab/Shift+Tab inside the search dialog so keyboard users cannot tab
  // out into the page behind the modal (WCAG 2.1.2 / 2.4.3).
  const handleSearchKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    const dialog = searchDialogRef.current;
    if (!dialog) return;
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleSearch = (query: string) => setSearchQuery(query);
  const handleFilterSelect = (filter: SearchFilter) => setSearchFilter(filter);

  const handleToolSelect = (tool: Tool) => {
    setActiveTool({
      id: tool.id,
      name: normalizeDisplayText(tool.name),
      description: normalizeDisplayText(tool.description),
    });
    closeSearch();
    setMobileMenuOpen(false);
    setActiveMegaCategory(null);
  };

  const openMega = (categoryId: string) => {
    if (megaTimeout.current) clearTimeout(megaTimeout.current);
    setActiveMegaCategory(categoryId);
  };

  const closeMega = () => {
    megaTimeout.current = setTimeout(() => setActiveMegaCategory(null), 140);
  };

  const dismissMega = () => {
    if (megaTimeout.current) clearTimeout(megaTimeout.current);
    setActiveMegaCategory(null);
  };

  const handleHomeLink = () => {
    if (window.location.pathname !== '/') {
      router.push('/');
      return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className={`sticky top-0 z-50 w-full pointer-events-none transition-all duration-300 ${scrolled ? 'pt-0' : 'pt-0'}`}>
        <div className="mx-auto w-full pointer-events-auto">
          <div onPointerEnter={preloadToolCatalog} onFocus={preloadToolCatalog} className={`site-header-bar mx-auto flex w-full items-center justify-between gap-2 px-4 py-3.5 sm:px-6 lg:px-8 ${scrolled ? 'is-scrolled' : ''}`}>
            <Link
              href={hubHref}
              className="group flex flex-shrink-0 items-center gap-2.5"
              onClick={(event) => {
                if (window.location.pathname === hubHref || window.location.pathname === '/') {
                  event.preventDefault();
                  useAppStore.getState().reset();
                  handleHomeLink();
                }
              }}
            >
              <BrandMark className="h-9 w-9 transition-transform duration-300 group-hover:scale-[1.04]" />
              <div className="font-display text-[1.2rem] font-bold tracking-[-0.04em] text-foreground leading-none">
                PdfPixels
              </div>
            </Link>

            {/* Center Desktop Navigation */}
            <nav aria-label={getChromeExtra(lang).primaryNav} className="hidden lg:flex min-w-0 flex-1 items-center justify-center gap-1">
              <div
                className="relative group shrink-0"
                onMouseEnter={() => openMega('pdf-tools')}
                onMouseLeave={closeMega}
                onFocus={() => openMega('pdf-tools')}
                onBlur={closeMega}
              >
                <Link
                  href={lang === 'en' ? '/tools' : hubHref}
                  onClick={dismissMega}
                  aria-haspopup="true"
                  aria-expanded={activeMegaCategory === 'pdf-tools'}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    activeMegaCategory === 'pdf-tools' ? 'text-primary' : 'text-foreground/80 hover:text-foreground'
                  }`}
                >
                  {chrome.tools}
                  <ChevronRight className={`h-3.5 w-3.5 rotate-90 opacity-70 ${activeMegaCategory === 'pdf-tools' ? 'text-primary' : ''}`} />
                </Link>
              </div>

              <Link href={lang === 'en' ? '/pdf-tools' : hubHref} className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
                {chrome.pdfTools}
              </Link>
              <Link href={lang === 'en' ? '/tools?tab=image' : hubHref} className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
                {chrome.imageTools}
              </Link>
              <Link href="/about" className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
                {chrome.about}
              </Link>
              <Link href="/blog" className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
                {chrome.blog}
              </Link>
            </nav>

            {/* Right Actions */}
            <div className="flex flex-shrink-0 items-center gap-1.5">
              <RecentFilesVaultTrigger lang={lang} />

              <button
                type="button"
                aria-label={chrome.searchAria}
                className="hidden h-10 items-center gap-2 rounded-lg border border-border bg-sunken pl-3 pr-2 text-sm font-medium text-muted-foreground shadow-(--field-shadow) transition-colors hover:border-primary/40 hover:text-foreground md:inline-flex"
                onClick={() => {
                  setSearchOpen(true);
                  setSearchFocused(true);
                  setTimeout(() => searchRef.current?.focus(), 50);
                }}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                {chrome.search}
                <kbd className="ml-2 rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">Ctrl K</kbd>
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={chrome.searchAria}
                className="h-10 w-10 text-muted-foreground hover:text-foreground max-sm:w-[38px] md:hidden"
                onClick={() => {
                  setSearchOpen(true);
                  setSearchFocused(true);
                  setTimeout(() => searchRef.current?.focus(), 50);
                }}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </Button>

              <button
                type="button"
                onClick={toggleDarkMode}
                data-theme-toggle=""
                className="btn-surface inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                aria-label={isDark ? chrome.lightMode : chrome.darkMode}
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <Link
                href="/privacy"
                className="hidden h-10 items-center gap-1.5 rounded-lg border border-primary/25 bg-accent px-3.5 text-sm font-semibold text-accent-foreground shadow-(--control-shadow) transition-colors hover:border-primary/50 active:translate-y-px sm:inline-flex"
              >
                <ShieldCheck className="h-4 w-4" />
                {chrome.privateByDesign}
              </Link>

              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-lg border border-border bg-card shadow-(--control-shadow) max-sm:ml-1 max-sm:w-10 lg:hidden text-foreground"
                onClick={() => setMobileMenuOpen((current) => !current)}
                aria-label={chrome.toggleMenu}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          <div className={`mx-auto w-full transition-all duration-300 ${scrolled ? 'mt-3 max-w-[80rem] px-4 sm:px-8' : 'mt-0 px-4 sm:px-6 lg:px-8'}`}>
            {/* Tool pages render their breadcrumb server-side (see app/tools/[slug]/page.tsx)
                so it is present in the HTML without JS and mirrors the JSON-LD. */}

            {activeMegaCategory === 'pdf-tools' && catalog ? (
              <div
                id="mega-menu-pdf-tools"
                role="group"
                aria-label="All PDF tools"
                onMouseEnter={() => openMega('pdf-tools')}
                onMouseLeave={closeMega}
                className="hidden lg:block pb-4 animate-in fade-in slide-in-from-top-2 duration-200"
              >
                <div className="nav-menu-panel mt-2 rounded-2xl border p-4 xl:p-5">
                  <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-6">
                    <div className="flex flex-col justify-between rounded-xl border border-border bg-sunken bg-[radial-gradient(ellipse_100%_60%_at_0%_0%,var(--gradient-glow),transparent_70%)] p-5">
                      <div>
                        <div className="icon-tile-solid mb-4 flex h-11 w-11 items-center justify-center rounded-[13px]">
                          <FileText className="h-5 w-5" />
                        </div>
                        <h3 className="text-lg font-extrabold text-foreground">{chrome.pdfSuiteTitle}</h3>
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          {chrome.pdfSuiteBody(TOOL_COUNTS.pdf)}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <span className="rounded-full border border-border/60 bg-card px-2 py-0.5 text-primary">{TOOL_COUNTS.pdf} {chrome.tools}</span>
                          <span className="rounded-full border border-border/60 bg-card px-2 py-0.5 text-success">{chrome.freeLabel}</span>
                          <span className="rounded-full border border-border/60 bg-card px-2 py-0.5 text-info">{chrome.noSignup}</span>
                        </div>
                      </div>
                      <div className="mt-5 border-t border-border/40 pt-4">
                        <Link
                          href={lang === 'en' ? '/pdf-tools' : hubHref}
                          onClick={dismissMega}
                          className="btn-premium flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-center text-[13px] font-semibold leading-tight"
                        >
                          {chrome.viewAllPdfTools(TOOL_COUNTS.pdf)}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="grid content-start gap-x-5 gap-y-6 py-1 sm:grid-cols-2 lg:max-h-[min(64vh,calc(100dvh-10rem))] lg:overflow-y-auto lg:overflow-x-hidden lg:pl-1 lg:pr-4 lg:[scrollbar-gutter:stable] xl:grid-cols-4">
                      {pdfToolGroups.map((group) => (
                        <div key={group.id} className="min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2 border-b border-border px-2 pb-2">
                            <h4 className="text-[11px] font-semibold uppercase text-muted-foreground">
                              {group.name}
                            </h4>
                            <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
                              {group.tools.length}
                            </span>
                          </div>
                          <div className="space-y-0.5">
                            {group.tools.map((tool) => (
                              <Link
                                key={tool.id}
                                href={localeToolHref(lang, tool.slug)}
                                onClick={() => handleToolSelect(tool)}
                                className="group flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] leading-5 transition-colors hover:bg-accent hover:text-primary focus-visible:-outline-offset-2"
                              >
                                <span className="min-w-0 truncate font-medium text-foreground group-hover:text-primary">
                                  {normalizeDisplayText(localeToolName(lang, tool.slug, tool.name))}
                                </span>
                                {tool.badge && (
                                  <span className="shrink-0 rounded-full bg-muted px-1.5 py-1 text-[10px] font-medium leading-none text-muted-foreground group-hover:bg-card">
                                    {tool.badge}
                                  </span>
                                )}
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {mobileMenuOpen ? (
              <div
                id="mobile-menu"
                className="overflow-hidden border-t border-border/30 lg:hidden animate-in fade-in slide-in-from-top-2 duration-200"
              >
                <div className="space-y-5 py-4">
                  <div className="grid gap-2 sm:grid-cols-4">
                    <Button asChild className="btn-premium h-11 rounded-2xl shadow-primary/20">
                      <Link href={lang === 'en' ? '/pdf-tools' : hubHref} onClick={() => setMobileMenuOpen(false)}>
                        <FileText className="mr-2 h-4 w-4" />
                        {chrome.allPdfTools(TOOL_COUNTS.pdf)}
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-2xl">
                      <Link href="/workflows" onClick={() => setMobileMenuOpen(false)}>
                        <Workflow className="mr-2 h-4 w-4 text-primary" />
                        {chrome.businessWorkflows(TOOL_COUNTS.workflows)}
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-2xl">
                      <Link href={lang === 'en' ? '/tools' : hubHref} onClick={() => setMobileMenuOpen(false)}>
                        {chrome.browseCategories}
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-2xl">
                      <Link href="/blog" onClick={() => setMobileMenuOpen(false)}>
                        <BookOpen className="mr-2 h-4 w-4" />
                        {chrome.blog}
                      </Link>
                    </Button>
                  </div>

                  {/* Featured Mobile PDF Suite Card */}
                  <div className="rounded-2xl border border-primary/25 bg-card bg-[linear-gradient(160deg,var(--gradient-glow),transparent_60%)] p-4 shadow-soft">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-[12rem] flex-1">
                        <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-primary" />
                          {chrome.pdfSuiteTitle}
                        </p>
                        <p className="text-xs text-muted-foreground">{chrome.pdfSuiteBody(TOOL_COUNTS.pdf)}</p>
                      </div>
                      <Link
                        href={lang === 'en' ? '/pdf-tools' : hubHref}
                        onClick={() => setMobileMenuOpen(false)}
                        className="btn-premium shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold"
                      >
                        {chrome.viewAllPdfTools(TOOL_COUNTS.pdf)} →
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={localeToolHref(lang, 'compress-pdf')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-xl border border-border/50 bg-background/80 p-2.5 text-xs font-semibold text-foreground hover:text-primary transition-colors text-center"
                      >
                        {localeToolName(lang, 'compress-pdf', 'Compress PDF')}
                      </Link>
                      <Link
                        href={localeToolHref(lang, 'merge-pdf')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-xl border border-border/50 bg-background/80 p-2.5 text-xs font-semibold text-foreground hover:text-primary transition-colors text-center"
                      >
                        {localeToolName(lang, 'merge-pdf', 'Merge PDF')}
                      </Link>
                      <Link
                        href={localeToolHref(lang, 'pdf-to-word')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-xl border border-border/50 bg-background/80 p-2.5 text-xs font-semibold text-foreground hover:text-primary transition-colors text-center"
                      >
                        {localeToolName(lang, 'pdf-to-word', 'PDF to Word')}
                      </Link>
                      <Link
                        href={localeToolHref(lang, 'sign-pdf')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-xl border border-border/50 bg-background/80 p-2.5 text-xs font-semibold text-foreground hover:text-primary transition-colors text-center"
                      >
                        {localeToolName(lang, 'sign-pdf', 'Sign PDF')}
                      </Link>
                    </div>
                  </div>

                  {toolCategories.map((category) => (
                    <div key={category.id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-foreground">{normalizeDisplayText(category.name)}</p>
                          <p className="text-xs text-muted-foreground">{category.tools.length} {chrome.tools}</p>
                        </div>
                        <Link
                          href={localeCategoryHref(lang, category.id)}
                          onClick={() => setMobileMenuOpen(false)}
                          className="text-xs font-semibold uppercase tracking-[0.16em] text-primary"
                        >
                          {chrome.browseCategories}
                        </Link>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {category.tools.map((tool) => (
                          <Link
                            key={tool.id}
                            href={localeToolHref(lang, tool.slug)}
                            onClick={() => handleToolSelect(tool)}
                            className="flex items-center gap-3 rounded-xl border border-border bg-sunken px-3 py-3 text-left active:bg-accent"
                          >
                            <div className="icon-tile-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <tool.icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-foreground">{normalizeDisplayText(localeToolName(lang, tool.slug, tool.name))}</p>
                              <p className="truncate text-xs text-muted-foreground">{normalizeDisplayText(tool.description)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
        </div>
      </div>
    </header>

    {searchOpen ? (
      <div
        className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh] animate-in fade-in duration-200"
      >
        <button type="button" className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={closeSearch} aria-label={chrome.closeSearch} />

        <div
          ref={searchDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={chrome.searchAria}
          onKeyDown={handleSearchKeyDown}
          className={`relative w-full max-w-3xl overflow-hidden rounded-2xl border bg-popover shadow-premium transition-all duration-300 animate-in fade-in zoom-in-95 slide-in-from-top-4 ${searchFocused ? 'border-primary/40 shadow-primary/10' : 'border-border/50'}`}
        >
          {/* Gradient border animation when focused */}
          {searchFocused && (
            <div
              className="pointer-events-none absolute inset-0 rounded-[2rem]"
                  style={{
                    padding: '2px',
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.4), rgba(139,92,246,0.3), rgba(217,70,239,0.2), rgba(6,182,212,0.3), rgba(99,102,241,0.4))',
                    backgroundSize: '300% 300%',
                    animation: 'gradientShift 4s ease infinite',
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    borderRadius: '2rem',
                  }}
                />
              )}

              <div className="border-b border-border/40 bg-background/70 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Search className="h-4 w-4" />
                  </div>
                  <input
                    ref={searchRef}
                    type="text"
                    value={searchQuery}
                    onChange={(event) => handleSearch(event.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    placeholder={chrome.searchPlaceholder}
                    aria-label={chrome.searchPlaceholder}
                    className="flex-1 border-none bg-transparent text-base font-semibold outline-none placeholder:text-muted-foreground/70"
                    autoFocus
                  />
                  <span className="hidden rounded-full border border-border/60 bg-background/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground sm:inline-flex">
                    ESC
                  </span>
                </div>
              </div>

              {/* Quick Search Category Filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border/30 bg-muted/20 px-5 py-2.5 no-scrollbar">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">Filter:</span>
                <button
                  type="button"
                  onClick={() => handleFilterSelect('all')}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    searchFilter === 'all'
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-background/80 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All ({TOOL_COUNTS.total})
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterSelect('pdf')}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    searchFilter === 'pdf'
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-background/80 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  📄 {chrome.pdfTools} ({TOOL_COUNTS.pdf})
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterSelect('image')}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    searchFilter === 'image'
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-background/80 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  🖼️ {chrome.imageTools} ({TOOL_COUNTS.image})
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterSelect('popular')}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    searchFilter === 'popular'
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-background/80 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  ⭐ {chrome.popular}
                </button>
              </div>

              <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div className="max-h-[60vh] overflow-y-auto p-3">
                  {searchResults.length > 0 ? (
                    <div className="space-y-2">
                      {searchResults.map((tool) => (
                        <Link
                          key={tool.id}
                          href={localeToolHref(lang, tool.slug)}
                          onClick={() => handleToolSelect(tool)}
                          className="flex w-full items-center gap-3 rounded-[1.35rem] border border-transparent px-3 py-3 text-left transition-colors hover:border-primary/20 hover:bg-primary/5"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <tool.icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-semibold text-foreground">{normalizeDisplayText(localeToolName(lang, tool.slug, tool.name))}</p>
                              {tool.badge ? <span className="rounded-full border border-border/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{tool.badge}</span> : null}
                            </div>
                            <p className="truncate text-sm text-muted-foreground">{normalizeDisplayText(tool.description)}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground/60" />
                        </Link>
                      ))}
                    </div>
                  ) : searchQuery.length > 0 && catalog ? (
                    <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                        <Search className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{chrome.noToolsFound}</p>
                        <p className="text-sm text-muted-foreground">{chrome.noToolsHint}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-5 p-2">
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{chrome.popularStarts}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {featuredTools.map((tool) => (
                            <Link
                              key={tool.id}
                              href={localeToolHref(lang, tool.slug)}
                              onClick={() => handleToolSelect(tool)}
                              className="flex items-center gap-3 rounded-[1.2rem] border border-border/50 bg-background/75 px-3 py-3 text-left"
                            >
                              <div className="icon-tile-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <tool.icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">{normalizeDisplayText(localeToolName(lang, tool.slug, tool.name))}</p>
                                <p className="truncate text-xs text-muted-foreground">{normalizeDisplayText(tool.description)}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-border/40 bg-background/65 p-4 lg:border-l lg:border-t-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{chrome.quickActions}</p>
                  <div className="mt-3 space-y-2">
                    <Link href={localeToolHref(lang, 'compress-pdf')} onClick={closeSearch} className="flex items-center justify-between rounded-[1.2rem] border border-border/50 bg-card/75 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/30 hover:text-primary">
                      {chrome.compressPdf}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link href={localeToolHref(lang, 'image-to-pdf')} onClick={closeSearch} className="flex items-center justify-between rounded-[1.2rem] border border-border/50 bg-card/75 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/30 hover:text-primary">
                      {chrome.imageToPdf}
                      <Upload className="h-4 w-4" />
                    </Link>
                  </div>

                  <div className="mt-5 rounded-[1.35rem] border border-border/50 bg-card/75 p-4">
                    <p className="text-sm font-semibold text-foreground">{chrome.whyTeams}</p>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                      <li>{chrome.whyQuality}</li>
                      <li>{chrome.whyFast}</li>
                      <li>{chrome.whyClean}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
    </>
  );
}
