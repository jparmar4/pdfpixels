'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, CheckCircle2, Download, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { normalizeDisplayText } from '@/lib/display-text';
import { AdUnit } from '@/components/ads/ad-unit';
import { AD_PROVIDER, recordDownloadSuccess } from '@/lib/ads-config';
import { OptimizationVerificationSummary } from './optimization-verification-summary';
import { WorkflowChainBar } from './workflow-chain-bar';
import { useWorkflowStore } from '@/store/workflow-store';
import { getUiDictionary, localeFromPathname } from '@/lib/locale-ui';

interface NextAction {
  label: string;
  href: string;
}

interface ResultCardProps {
  title: string;
  description: string;
  onDownload: () => void;
  downloadLabel?: string;
  primaryMeta?: string;
  nextActions?: NextAction[];
  originalSize?: number;
  processedSize?: number;
  savedPercent?: number;
  formatLabel?: string;
  dpiLabel?: string;
  privacyStatus?: string;
  resultUrl?: string | null;
  resultFileName?: string;
}

export function ResultCard({
  title,
  description,
  onDownload,
  downloadLabel,
  primaryMeta,
  nextActions = [],
  originalSize,
  processedSize,
  savedPercent,
  formatLabel,
  dpiLabel,
  privacyStatus,
  resultUrl,
  resultFileName,
}: ResultCardProps) {
  const pathname = usePathname();
  const ui = getUiDictionary(localeFromPathname(pathname));
  const resolvedDownloadLabel = downloadLabel ?? ui.result.download;
  const isEmbed = Boolean(pathname?.startsWith('/embed'));
  const showAdColumn = AD_PROVIDER !== 'none' && !isEmbed;
  const latestOutput = useWorkflowStore((s) => s.latestOutput);
  const effectiveUrl = resultUrl ?? latestOutput?.url ?? null;
  const runKey = `${effectiveUrl || ''}|${primaryMeta || ''}|${processedSize ?? ''}`;
  const [downloadedRunKey, setDownloadedRunKey] = useState<string | null>(null);
  const hasDownloaded = downloadedRunKey === runKey;

  const handleDownloadClick = () => {
    setDownloadedRunKey(runKey);
    recordDownloadSuccess({
      url: effectiveUrl,
      fileName: resultFileName,
      originalSize,
      processedSize,
      savedPercent,
      formatLabel,
      dpiLabel,
      privacyStatus,
    });
    onDownload();
  };

  return (
    <div className="result-panel-premium relative overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-success/50 to-transparent" />

      <div className="relative z-10 space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="icon-tile-solid tile-emerald flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                {normalizeDisplayText(title)}
              </h3>
              <p className="text-sm leading-6 text-muted-foreground">
                {normalizeDisplayText(description)}
              </p>
              {primaryMeta ? <p className="text-xs font-semibold uppercase tabular-nums tracking-[0.08em] text-muted-foreground">{normalizeDisplayText(primaryMeta)}</p> : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            <span className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-card px-3 py-1.5 shadow-(--elev-sm)">
              <Sparkles className="h-3.5 w-3.5 text-success" />
              {ui.result.readyToDownload}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 shadow-(--elev-sm)">
              <ShieldCheck className="h-3.5 w-3.5 text-info" />
              {ui.result.securelyProcessed}
            </span>
          </div>
        </div>

        {/* Primary Download & Next Actions placed first for zero-scroll UX and zero misclicks */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            onClick={handleDownloadClick}
            className="btn-premium h-12 flex-1 gap-2 rounded-xl text-[15px] font-semibold"
            size="lg"
          >
            <Download className="h-4 w-4" />
            {normalizeDisplayText(resolvedDownloadLabel)}
          </Button>
          {nextActions.length > 0 && !isEmbed ? (
            <div className="flex flex-1 flex-wrap gap-2">
              {nextActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="btn-surface inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold hover:text-primary"
                >
                  {normalizeDisplayText(action.label)}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <OptimizationVerificationSummary
          originalSize={originalSize}
          processedSize={processedSize}
          savedPercent={savedPercent}
          formatLabel={formatLabel}
          dpiLabel={dpiLabel}
          privacyStatus={privacyStatus}
          resultUrl={effectiveUrl}
          fileName={resultFileName}
        />

        {/* Wide high-CPM post-download banner (728x90 when >=728px, 320x50 otherwise — zero overflow) */}
        {showAdColumn && (
          <div className="pt-4">
            <AdUnit placement="post-download" refreshKey={runKey !== undefined ? String(runKey) : undefined} wide />
          </div>
        )}

        {!isEmbed && (
          <WorkflowChainBar
            visible
            downloaded={hasDownloaded}
            className="!mt-0"
            outputOverride={{
              url: effectiveUrl,
              fileName: resultFileName,
              originalSize,
              processedSize,
              savedPercent,
            }}
          />
        )}
      </div>
    </div>
  );
}
