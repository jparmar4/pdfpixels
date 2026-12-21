'use client';

import React, { useEffect, useState } from 'react';
import { Check, Download, Keyboard, MonitorSmartphone, Server, Share2, ShieldCheck, Sparkles, Star, Wand2, Wifi, WifiOff, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useLiveOnlineStatus } from '@/hooks/use-pro-tool-shortcuts';
import { normalizeDisplayText } from '@/lib/display-text';
import { getToolById } from '@/lib/tools-data';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary } from '@/lib/locale-ui';
import { isToolPinned, SAVED_TOOLS_EVENT, togglePinnedTool } from '@/lib/recent-tools';
import { ToolHeaderRatingPill } from '@/components/layout/tool-rating-widget';

interface ToolPageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon | React.ReactNode;
  onReset: () => void;
  isAI?: boolean;
  emoji?: string;
  children?: React.ReactNode;
}

export function ToolPageHeader({
  title,
  description,
  icon,
  isAI = false,
  emoji,
  children,
}: ToolPageHeaderProps) {
  const activeTool = useActiveTool().activeTool;
  const activeToolId = activeTool?.id;
  const ui = getUiDictionary(activeTool?.locale);
  const isLocalized = Boolean(activeTool?.locale && activeTool.locale !== 'en');
  const isOnline = useLiveOnlineStatus();
  const [pinned, setPinned] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const isIconComponentType =
    typeof icon === 'function' ||
    (typeof icon === 'object' && icon !== null && '$$typeof' in (icon as { $$typeof?: unknown }));

  const safeTitle = normalizeDisplayText(isLocalized && activeTool?.name ? activeTool.name : title);
  const safeDescription = normalizeDisplayText(isLocalized && activeTool?.description ? activeTool.description : description);
  const tool = activeToolId ? getToolById(activeToolId) : undefined;
  const toolHref = tool?.slug ? `/tools/${tool.slug}` : '';

  useEffect(() => {
    if (!toolHref) return;
    const syncPinned = () => setPinned(isToolPinned(toolHref));
    syncPinned();
    window.addEventListener(SAVED_TOOLS_EVENT, syncPinned);
    window.addEventListener('storage', syncPinned);
    return () => {
      window.removeEventListener(SAVED_TOOLS_EVENT, syncPinned);
      window.removeEventListener('storage', syncPinned);
    };
  }, [toolHref]);

  const handleTogglePin = () => {
    if (!toolHref) return;
    const nowPinned = togglePinnedTool(toolHref, safeTitle);
    setPinned(nowPinned);
    toast.success(nowPinned ? `Pinned "${safeTitle}" for 1-click access` : `Removed "${safeTitle}" from pinned tools`);
  };

  const handleShareTool = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `${safeTitle} — PdfPixels`, text: safeDescription, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast.success('Tool link copied — share with your team!');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore user-cancelled share sheet
    }
  };
  const lowerText = `${tool?.id || ''} ${safeTitle} ${safeDescription} ${title}`.toLowerCase();
  const toolIdLower = (tool?.id || '').toLowerCase();
  const isTextOutputTool =
    toolIdLower.includes('ocr') ||
    toolIdLower.includes('to-text') ||
    toolIdLower === 'pdf-word-counter';
  const processingMeta = tool?.processing === 'client'
    ? { label: ui.header.browserNative, icon: MonitorSmartphone, tone: 'text-success' }
    : tool?.processing === 'ai' || isAI
      ? { label: ui.header.aiEnhanced, icon: Wand2, tone: 'text-violet-600 dark:text-violet-300' }
      : { label: ui.header.serverOptimized, icon: Server, tone: 'text-info' };
  const outputValue = isTextOutputTool
    ? ui.header.extractedText
    : toolIdLower === 'pdf-to-word'
      ? 'Word (.docx)'
      : toolIdLower === 'pdf-to-excel' || toolIdLower.includes('statement-to-excel') || toolIdLower === 'qbo-ofx-qfx-to-excel-csv'
        ? 'Excel (.xlsx) / CSV'
        : toolIdLower === 'pdf-to-pptx'
          ? 'PowerPoint (.pptx)'
          : toolIdLower === 'pdf-to-csv'
            ? 'CSV file'
            : toolIdLower === 'pdf-to-jpg' || toolIdLower === 'pdf-to-png'
              ? ui.header.optimizedImage
              : lowerText.includes('pdf')
                ? ui.header.exportReadyPdf
                : ui.header.optimizedImage;
  const workflowMeta = [
    {
      label: ui.header.inputLabel,
      value: lowerText.includes('pdf') && !lowerText.includes('image to pdf')
        ? ui.header.pdfFiles
        : lowerText.includes('signature')
          ? ui.header.signatureOrImage
          : ui.header.imageFiles,
    },
    {
      label: ui.header.engineLabel,
      value: processingMeta.label,
    },
    {
      label: ui.header.outputLabel,
      value: outputValue,
    },
  ];
  const ProcessingIcon = processingMeta.icon;

  return (
    <div className="relative mb-4 md:mb-5 overflow-hidden rounded-2xl md:rounded-[2rem] border border-border/50 bg-card/85 p-4 sm:p-5 shadow-premium backdrop-blur-sm">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.12),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(124,58,237,0.1),transparent_28%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_26%)] pointer-events-none" />
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent" />
      <div className="pointer-events-none absolute -right-16 top-10 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-4 md:gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="space-y-3.5 md:space-y-5">
          {/* Breadcrumb lives server-side on the page (app/tools/[slug]/page.tsx). */}

          <div className="flex items-start gap-3 md:gap-4">
            <div className="flex h-12 w-12 md:h-16 md:w-16 shrink-0 items-center justify-center rounded-2xl md:rounded-[1.35rem] border border-primary/20 bg-gradient-to-br from-primary to-violet-600 shadow-lg shadow-primary/30 transition-transform duration-300 hover:scale-105 hover:-rotate-2">
              {emoji ? (
                <span className="text-xl md:text-2xl">{emoji}</span>
              ) : React.isValidElement(icon) ? (
                icon
              ) : isIconComponentType ? (
                (() => {
                  const IconComponent = icon as LucideIcon;
                  return <IconComponent className="h-6 w-6 md:h-8 md:w-8 text-white" />;
                })()
              ) : null}
            </div>

            <div className="space-y-2 md:space-y-3">
              <div className="flex flex-wrap items-center gap-2 md:gap-2.5">
                <h1 className="tool-hero-title text-2xl sm:text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                  {safeTitle}
                </h1>
                {isAI ? (
                  <Badge className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-600 dark:text-violet-300">
                    {ui.header.aiPowered}
                  </Badge>
                ) : null}
                {tool?.badge ? (
                  <Badge className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
                    {tool.badge}
                  </Badge>
                ) : null}
                {toolHref ? (
                  <div className="inline-flex flex-wrap items-center gap-1.5">
                    <ToolHeaderRatingPill toolSlug={tool?.slug} />
                    <button
                      type="button"
                      onClick={handleTogglePin}
                      aria-pressed={pinned}
                      aria-label={pinned ? `Unpin ${safeTitle}` : `Pin ${safeTitle} for quick access`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        pinned
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-border/60 bg-background/75 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${pinned ? 'fill-current' : ''}`} />
                      {pinned ? 'Pinned' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShareTool()}
                      aria-label={`Share ${safeTitle} link`}
                      className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/75 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {copiedLink ? <Check className="h-3 w-3 text-emerald-500" /> : <Share2 className="h-3 w-3" />}
                      {copiedLink ? 'Copied' : 'Share'}
                    </button>
                  </div>
                ) : null}
              </div>

              <p className="tool-hero-description max-w-3xl text-sm font-medium leading-6 text-muted-foreground md:text-base">
                {safeDescription}
              </p>

              <div className="flex flex-wrap gap-2.5 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5">
                  <Zap className="h-3.5 w-3.5 text-info" />
                  {ui.header.fastWorkflow}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  {ui.header.privateProcessing}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/75 px-3 py-1.5">
                  <ProcessingIcon className={`h-3.5 w-3.5 ${processingMeta.tone}`} />
                  {processingMeta.label}
                </span>
                {tool?.processing === 'client' && (
                  <span
                    data-testid="header-offline-proof"
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${
                      isOnline
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                    {isOnline ? ui.header.offlineProofOnline : ui.header.offlineProofActive}
                  </span>
                )}
              </div>

              <div className="hidden md:flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground pt-0.5">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground/80">
                  <Keyboard className="h-3.5 w-3.5 text-primary" />
                  {ui.header.shortcuts}
                </span>
                <kbd className="rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px]">Ctrl/⌘+O</kbd>
                <span>{ui.header.openLabel}</span>
                <span aria-hidden="true">·</span>
                <kbd className="rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px]">Ctrl/⌘+S</kbd>
                <span>{ui.header.saveLabel}</span>
                <span aria-hidden="true">·</span>
                <kbd className="rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px]">Space</kbd>
                <span>{ui.header.compareLabel}</span>
                <span aria-hidden="true">·</span>
                <kbd className="rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
                <span>{ui.header.resetLabel}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {workflowMeta.map((item) => (
              <div key={item.label} className="rounded-xl sm:rounded-[1.25rem] border border-border/60 bg-background/75 p-2 sm:p-3 shadow-soft min-w-0">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-muted-foreground truncate">{item.label}</p>
                <p className="mt-1 sm:mt-2 text-xs sm:text-sm font-semibold text-foreground truncate">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 w-full max-w-sm rounded-[1.5rem] border border-border/60 bg-background/75 p-4 shadow-soft xl:w-auto">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">{ui.header.recommendedFlow}</p>
          <div className="mt-3 space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-card/70 px-3 py-2">
              <span>{ui.header.step1}</span>
              <ShieldCheck className="h-4 w-4 text-success" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-card/70 px-3 py-2">
              <span>{ui.header.step2}</span>
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-card/70 px-3 py-2">
              <span>{ui.header.step3}</span>
              <Download className="h-4 w-4 text-info" />
            </div>
          </div>

          {children ? <div className="mt-4 flex flex-wrap items-center gap-3">{children}</div> : null}
        </div>
      </div>
    </div>
  );
}
