'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Layers, Sparkles } from 'lucide-react';
import { useActiveTool } from '@/hooks/use-active-tool';
import { useToolCatalog } from '@/hooks/use-tool-catalog';
import { getUiDictionary, normalizeUiLocale } from '@/lib/locale-ui';
import { isLocalizedToolSlug, getLocalizedToolName } from '@/lib/localized-tool-index';
import { resolveFileForWorkflowChain, useWorkflowStore, type OutputTelemetry } from '@/store/workflow-store';
import { trackToolEvent } from '@/lib/analytics-events';
import { cn } from '@/lib/utils';

export interface WorkflowChainBarProps {
  visible?: boolean;
  downloaded?: boolean;
  outputOverride?: Partial<OutputTelemetry> | null;
  chainFile?: File | null;
  className?: string;
}

/**
 * Post-processing / post-download 3-card next-step strip rendered inside every tool's
 * completion panel alongside `<AdUnit placement="post-download" />`.
 */
export function WorkflowChainBar({
  visible = true,
  downloaded = false,
  outputOverride,
  chainFile,
  className,
}: WorkflowChainBarProps) {
  const router = useRouter();
  const { activeTool } = useActiveTool();
  const locale = normalizeUiLocale(activeTool?.locale);
  const ui = getUiDictionary(locale);
  const queueChainedFile = useWorkflowStore((s) => s.queueChainedFile);
  const [navigatingSlug, setNavigatingSlug] = useState<string | null>(null);

  const catalog = useToolCatalog(visible);

  if (!visible || !activeTool?.id || !catalog) return null;
  const { getNextStepChain } = catalog;

  // Keep visitors on pages in their own language when possible.
  const localizedChain = locale === 'en' ? [] : getNextStepChain(activeTool.id, isLocalizedToolSlug);
  const nextChain = localizedChain.length > 0 ? localizedChain : getNextStepChain(activeTool.id);
  if (nextChain.length === 0) return null;

  const buildNextHref = (nextSlug: string, chained: boolean) => {
    const base =
      locale !== 'en' && isLocalizedToolSlug(nextSlug)
        ? `/${locale}/tools/${nextSlug}`
        : `/tools/${nextSlug}`;
    return chained ? `${base}?chained=1` : base;
  };

  const handleChainClick = async (nextSlug: string) => {
    setNavigatingSlug(nextSlug);
    trackToolEvent('workflow_chain_click', {
      from_tool: activeTool.id,
      to_tool: nextSlug,
      locale,
    });
    try {
      const file = await resolveFileForWorkflowChain(activeTool.id, outputOverride, nextSlug, chainFile);
      if (file) {
        queueChainedFile(file, activeTool.id, activeTool.name);
      }
      router.push(buildNextHref(nextSlug, true));
    } catch {
      router.push(buildNextHref(nextSlug, false));
    }
  };

  return (
    <div
      data-testid="workflow-chain-bar"
      className={cn(
        '@container workspace-note min-w-0 rounded-2xl p-4',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Layers className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground truncate">
              {ui.result.chainTitle}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {ui.result.chainSubtitle}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          {downloaded ? ui.result.downloadComplete : ui.result.fileReady}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 @xl:grid-cols-3">
        {nextChain.map(({ tool, actionLabel }) => {
          const Icon = tool.icon;
          const isLoading = navigatingSlug === tool.slug;
          const displayName =
            locale !== 'en'
              ? (getLocalizedToolName(locale, tool.slug) ?? tool.name)
              : tool.name;
          return (
            <button
              key={tool.id}
              type="button"
              disabled={navigatingSlug !== null}
              onClick={() => void handleChainClick(tool.slug)}
              className="group flex min-w-0 items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-background/95 px-3 py-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-premium disabled:opacity-60"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/20">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-foreground group-hover:text-primary">
                    {displayName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {isLoading ? ui.result.loadingFile : locale !== 'en' ? ui.result.clickCarryOver : actionLabel}
                  </p>
                </div>
              </div>
              {isLoading ? (
                <Sparkles className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
