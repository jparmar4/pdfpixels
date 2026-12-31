'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, MonitorSmartphone, Server, Share2, ShieldCheck, Star, Wand2, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useLiveOnlineStatus } from '@/hooks/use-pro-tool-shortcuts';
import { normalizeDisplayText } from '@/lib/display-text';
import { useToolMeta } from '@/hooks/use-tool-catalog';
import { getOfflineDeps } from '@/lib/offline-tools';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary, resolveUiLocale } from '@/lib/locale-ui';
import { getChromeDictionary } from '@/lib/locale-chrome';
import { usePathname } from 'next/navigation';
import { isToolPinned, SAVED_TOOLS_EVENT, togglePinnedTool } from '@/lib/recent-tools';
import { ToolHeaderRatingPill } from '@/components/layout/tool-rating-widget';

interface ToolPageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon | React.ReactNode;
  onReset: () => void;
  isAI?: boolean;
  emoji?: string;
  /** For pages outside the tool catalog that process in the browser. */
  localOnly?: boolean;
  children?: React.ReactNode;
}

export function ToolPageHeader({
  title,
  description,
  icon,
  isAI = false,
  emoji,
  localOnly = false,
  children,
}: ToolPageHeaderProps) {
  const activeTool = useActiveTool().activeTool;
  const activeToolId = activeTool?.id;
  const pathname = usePathname();
  // The page-provided locale is identical on server and client, so prefer it.
  const uiLocale = resolveUiLocale(activeTool?.locale || pathname);
  const ui = getUiDictionary(uiLocale);
  const isLocalized = uiLocale !== 'en';
  const isOnline = useLiveOnlineStatus();
  const [pinned, setPinned] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const isIconComponentType =
    typeof icon === 'function' ||
    (typeof icon === 'object' && icon !== null && '$$typeof' in (icon as { $$typeof?: unknown }));

  const safeTitle = normalizeDisplayText(isLocalized && activeTool?.name ? activeTool.name : title);
  const safeDescription = normalizeDisplayText(isLocalized && activeTool?.description ? activeTool.description : description);
  const tool = useToolMeta(activeToolId);
  const toolHref = tool?.slug ? `/tools/${tool.slug}` : '';
  const chrome = getChromeDictionary(uiLocale);
  const badgeLabel =
    tool?.badge === 'Popular'
      ? chrome.popular
      : tool?.badge === 'AI'
        ? ui.header.aiPowered
        : tool?.badge;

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
    toast.success(nowPinned ? ui.header.pinToast(safeTitle) : ui.header.unpinToast(safeTitle));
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
      toast.success(ui.header.shareToast);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore user-cancelled share sheet
    }
  };
  const lowerText = `${tool?.id || ''} ${safeTitle} ${safeDescription} ${title}`.toLowerCase();
  const toolIdLower = (tool?.id || '').toLowerCase();
  const isTextOutputTool =
    (toolIdLower.includes('ocr') && toolIdLower !== 'pdf-ocr') ||
    toolIdLower.includes('to-text') ||
    toolIdLower === 'pdf-word-counter';
  const processingMeta = tool?.slug === 'image-to-text'
    ? { label: 'Browser OCR', icon: MonitorSmartphone, tone: 'text-success' }
    : tool?.slug === 'html-to-pdf'
      ? { label: 'Browser + URL fetch', icon: MonitorSmartphone, tone: 'text-success' }
      : tool?.processing === 'client' || localOnly
    ? { label: ui.header.browserNative, icon: MonitorSmartphone, tone: 'text-success' }
    : tool?.isAI || isAI
      ? { label: ui.header.aiEnhanced, icon: Wand2, tone: 'text-primary' }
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
            : toolIdLower === 'pdf-to-html'
              ? 'HTML file'
              : toolIdLower === 'pdf-to-markdown'
                ? 'Markdown (.md)'
                : toolIdLower === 'summarize-pdf'
                  ? ui.header.extractedText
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
    <div className="uhd-surface relative mb-5 overflow-hidden rounded-2xl border border-border bg-card px-4 py-5 before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(ellipse_45%_120%_at_0%_0%,var(--gradient-glow),transparent_70%)] before:opacity-60 sm:px-6">
      <div className="relative z-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Icon + Title + concise description + single-line metadata strip */}
        <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
          <div className="icon-tile-3d flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-[14px] sm:rounded-2xl text-white">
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
              <h1 className="tool-hero-title text-[1.4rem] sm:text-[1.85rem] font-bold text-foreground leading-tight">
                {safeTitle}
              </h1>
              {isAI ? (
                <Badge className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                  {ui.header.aiPowered}
                </Badge>
              ) : null}
              {badgeLabel ? (
                <Badge className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
                  {badgeLabel}
                </Badge>
              ) : null}
            </div>

            <p className="tool-hero-description line-clamp-2 max-w-2xl text-[13px] sm:text-sm leading-5 sm:leading-6 text-muted-foreground">
              {safeDescription}
            </p>

            {/* Compact single-row metadata strip */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 text-[11px] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-sunken px-2.5 py-0.5">
                <ProcessingIcon className={`h-3 w-3 ${processingMeta.tone}`} />
                {processingMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-sunken px-2.5 py-0.5 text-foreground/85">
                <span>{inputLabelValue}</span>
                <ArrowRight className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                <span>{outputValue}</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border bg-sunken px-2.5 py-0.5">
                <ShieldCheck className="h-3 w-3 text-success" />
                {ui.header.privateProcessing}
              </span>
              {tool?.processing === 'client' && getOfflineDeps(tool.id) && (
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
                  aria-label={pinned ? ui.header.unpinAria(safeTitle) : ui.header.pinAria(safeTitle)}
                  className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                    pinned
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'btn-surface'
                  }`}
                >
                  <Star className={`h-3 w-3 ${pinned ? 'fill-current' : ''}`} />
                  {pinned ? ui.header.pinnedLabel : ui.header.pinLabel}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareTool()}
                  aria-label={ui.header.shareAria(safeTitle)}
                  className="btn-surface inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold"
                >
                  {copiedLink ? <Check className="h-3 w-3 text-emerald-500" /> : <Share2 className="h-3 w-3" />}
                  {copiedLink ? ui.header.copiedLabel : ui.header.shareLabel}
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
