'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, CheckCircle2, Download, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { normalizeDisplayText } from '@/lib/display-text';
import { cn } from '@/lib/utils';
import { AdUnit } from '@/components/ads/ad-unit';
import { AD_PROVIDER, recordDownloadSuccess } from '@/lib/ads-config';
import { OptimizationVerificationSummary } from './optimization-verification-summary';
import { WorkflowChainBar } from './workflow-chain-bar';
import { useWorkflowStore } from '@/store/workflow-store';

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
  downloadLabel = 'Download',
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
    <div className="relative overflow-hidden rounded-[1.75rem] border border-success/25 bg-success/[0.06] p-6 shadow-premium dark:bg-success/[0.12]">
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-success/50 to-transparent" />

      <div className="relative z-10 space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                {normalizeDisplayText(title)}
              </h3>
              <p className="text-sm leading-6 text-muted-foreground">
                {normalizeDisplayText(description)}
              </p>
              {primaryMeta ? <p className="text-xs font-medium uppercase tabular-nums tracking-[0.14em] text-muted-foreground">{normalizeDisplayText(primaryMeta)}</p> : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <span className="inline-flex items-center gap-2 rounded-full border border-success/20 bg-background/80 px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-success" />
              Ready to download
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/80 px-3 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-info" />
              Securely processed
            </span>
          </div>
        </div>

        {/* Optimization & Verification Summary + Continue Your Workflow paired beside the post-download AdUnit */}
        <div className={cn('grid gap-4 lg:items-start', showAdColumn && 'lg:grid-cols-[minmax(0,1fr)_minmax(300px,336px)]')}>
          <div className="min-w-0 space-y-4">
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
          {showAdColumn && (
            <div className="min-w-0 w-full">
              <AdUnit placement="post-download" refreshKey={runKey !== undefined ? String(runKey) : undefined} eager />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            onClick={handleDownloadClick}
            className="btn-premium h-12 flex-1 gap-2 rounded-2xl font-bold"
            size="lg"
          >
            <Download className="h-4 w-4" />
            {normalizeDisplayText(downloadLabel)}
          </Button>
          {nextActions.length > 0 && !isEmbed ? (
            <div className="flex flex-1 flex-wrap gap-2">
              {nextActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-border/60 bg-background/80 px-4 text-sm font-semibold text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-premium active:translate-y-0"
                >
                  {normalizeDisplayText(action.label)}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
