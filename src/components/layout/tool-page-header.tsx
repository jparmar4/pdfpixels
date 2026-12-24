'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, MonitorSmartphone, Server, Share2, ShieldCheck, Star, Wand2, Wifi, WifiOff } from 'lucide-react';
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
            : toolIdLower === 'pdf-to-jpg' || toolIdLower === 'pdf-to-png' || toolIdLower === 'pdf-to-image'
              ? ui.header.optimizedImage
              : lowerText.includes('pdf')
                ? ui.header.exportReadyPdf
                : ui.header.optimizedImage;
  const inputLabelValue = lowerText.includes('pdf') && !lowerText.includes('image to pdf')
    ? ui.header.pdfFiles
    : lowerText.includes('signature')
      ? ui.header.signatureOrImage
      : ui.header.imageFiles;
  const ProcessingIcon = processingMeta.icon;

  return (
    <div className="relative mb-5 overflow-hidden rounded-[1.5rem] border border-border bg-card px-4 py-5 shadow-soft sm:px-6">
      <div className="relative z-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Icon + Title + concise description + single-line metadata strip */}
        <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
          <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,#3b82f6,#1d4ed8)] text-white shadow-[0_12px_28px_-14px_rgba(29,78,216,0.95)]">
            {emoji ? (
              <span className="text-lg sm:text-xl">{emoji}</span>
            ) : React.isValidElement(icon) ? (
              icon
            ) : isIconComponentType ? (
              (() => {
                const IconComponent = icon as LucideIcon;
                return <IconComponent className="h-5 w-5 sm:h-6 sm:w-6 text-white" />;
              })()
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="tool-hero-title text-2xl sm:text-[1.85rem] font-extrabold tracking-tight text-foreground leading-tight">
                {safeTitle}
              </h1>
              {isAI ? (
                <Badge className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-violet-600 dark:text-violet-300">
                  {ui.header.aiPowered}
                </Badge>
              ) : null}
              {tool?.badge ? (
                <Badge className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
                  {tool.badge}
                </Badge>
              ) : null}
            </div>

            <p className="tool-hero-description line-clamp-2 max-w-2xl text-xs sm:text-sm font-medium leading-5 text-muted-foreground">
              {safeDescription}
            </p>

            {/* Compact single-row metadata strip */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/55 bg-background/80 px-2.5 py-0.5">
                <ProcessingIcon className={`h-3 w-3 ${processingMeta.tone}`} />
                {processingMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border/55 bg-background/80 px-2.5 py-0.5 text-foreground/85">
                <span>{inputLabelValue}</span>
                <ArrowRight className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                <span>{outputValue}</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border/55 bg-background/80 px-2.5 py-0.5">
                <ShieldCheck className="h-3 w-3 text-success" />
                {ui.header.privateProcessing}
              </span>
              {tool?.processing === 'client' && (
                <span
                  data-testid="header-offline-proof"
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                    isOnline
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {isOnline ? ui.header.offlineProofOnline : ui.header.offlineProofActive}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Rating pill + Pin/Share actions + optional workspace controls */}
        {(toolHref || children) && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0 lg:justify-end">
            {toolHref ? (
              <>
                <ToolHeaderRatingPill toolSlug={tool?.slug} />
                <button
                  type="button"
                  onClick={handleTogglePin}
                  aria-pressed={pinned}
                  aria-label={pinned ? `Unpin ${safeTitle}` : `Pin ${safeTitle} for quick access`}
                  className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                    pinned
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-border/60 bg-background/80 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <Star className={`h-3 w-3 ${pinned ? 'fill-current' : ''}`} />
                  {pinned ? 'Pinned' : 'Pin'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareTool()}
                  aria-label={`Share ${safeTitle} link`}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-border/60 bg-background/80 px-3 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {copiedLink ? <Check className="h-3 w-3 text-emerald-500" /> : <Share2 className="h-3 w-3" />}
                  {copiedLink ? 'Copied' : 'Share'}
                </button>
              </>
            ) : null}
            {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
          </div>
        )}
      </div>
    </div>
  );
}
