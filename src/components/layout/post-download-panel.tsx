'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AD_PROVIDER } from '@/lib/ads-config';
import { AdUnit } from '@/components/ads/ad-unit';
import { OptimizationVerificationSummary } from '@/components/layout/optimization-verification-summary';
import { WorkflowChainBar } from '@/components/layout/workflow-chain-bar';
import { ToolRatingWidget } from '@/components/layout/tool-rating-widget';
import { useWorkflowStore } from '@/store/workflow-store';

export interface PostDownloadPanelProps {
  className?: string;
  refreshKey?: string | number;
  stacked?: boolean;
  suppressSummary?: boolean;
  suppressChainBar?: boolean;
  originalSize?: number;
  processedSize?: number;
  savedPercent?: number;
  formatLabel?: string;
  dpiLabel?: string;
  fileName?: string;
  /** Output to carry into the next workflow step. */
  chainFile?: File | null;
}

/**
 * Displays verification telemetry, the "Continue Your Workflow" 3-card chain bar,
 * and a single fixed-height `post-download` ad unit positioned cleanly alongside.
 */
export function PostDownloadPanel({
  className,
  refreshKey,
  stacked = false,
  suppressSummary = false,
  suppressChainBar = false,
  originalSize,
  processedSize,
  savedPercent,
  formatLabel,
  dpiLabel,
  fileName,
  chainFile,
}: PostDownloadPanelProps = {}) {
  const downloadCount = useWorkflowStore((s) => s.downloadCount);
  const lastDownloadedUrl = useWorkflowStore((s) => s.lastDownloadedUrl);
  const [baselineState, setBaselineState] = useState<{
    key: string | number | boolean | null | undefined;
    count: number;
  }>({
    key: refreshKey,
    count: 0,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBaselineState({
        key: refreshKey,
        count: useWorkflowStore.getState().downloadCount,
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshKey]);

  const downloadedForRun = Boolean(
    (baselineState.key === refreshKey && downloadCount > baselineState.count) ||
      (refreshKey && lastDownloadedUrl && String(refreshKey) === String(lastDownloadedUrl)),
  );

  const pathname = usePathname();
  const isEmbed = Boolean(pathname?.startsWith('/embed'));
  const resultUrlStr = typeof refreshKey === 'string' ? refreshKey : null;
  const refreshKeyStr = refreshKey !== undefined ? String(refreshKey) : undefined;
  const showAdColumn = AD_PROVIDER !== 'none' && !isEmbed;

  return (
    <div className={cn('w-full space-y-4', !suppressSummary && 'pt-4 mt-3 border-t border-border/40', className)}>
      {!suppressSummary && (
        <OptimizationVerificationSummary
          originalSize={originalSize}
          processedSize={processedSize}
          savedPercent={savedPercent}
          formatLabel={formatLabel}
          dpiLabel={dpiLabel}
          resultUrl={resultUrlStr}
          fileName={fileName}
        />
      )}

      {showAdColumn && (
        <div className="pt-4">
          <AdUnit
            placement="post-download"
            refreshKey={refreshKeyStr}
            wide={!stacked}
          />
        </div>
      )}

      {!suppressChainBar && !isEmbed && (
        <WorkflowChainBar
          visible
          downloaded={downloadedForRun}
          className="!mt-0"
          chainFile={chainFile}
          outputOverride={{ url: resultUrlStr, fileName, originalSize, processedSize, savedPercent }}
        />
      )}
      {!isEmbed && <ToolRatingWidget />}
    </div>
  );
}
