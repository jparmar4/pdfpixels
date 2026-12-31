'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdUnit } from '@/components/ads/ad-unit';
import { AD_PROVIDER, recordDownloadSuccess } from '@/lib/ads-config';
import { OptimizationVerificationSummary } from './optimization-verification-summary';
import { WorkflowChainBar } from './workflow-chain-bar';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary } from '@/lib/locale-ui';

export function ToolResultBar({
  error,
  downloadUrl,
  downloadName,
  summary,
  onDownload,
  originalSize,
  processedSize,
}: {
  error?: string | null;
  downloadUrl?: string | null;
  downloadName?: string;
  summary?: string | null;
  onDownload?: () => void;
  originalSize?: number;
  processedSize?: number;
}) {
  const { activeTool } = useActiveTool();
  const ui = getUiDictionary(activeTool?.locale);
  const [downloadedUrl, setDownloadedUrl] = useState<string | null>(null);
  const hasDownloaded = Boolean(downloadUrl && downloadedUrl === downloadUrl);

  const pathname = usePathname();
  const isEmbed = Boolean(pathname?.startsWith('/embed'));

  if (!error && !downloadUrl && !summary) return null;

  const showAdColumn = AD_PROVIDER !== 'none' && !isEmbed;

  return (
    <div className="space-y-3" role="status" aria-live="polite">
      {error ? (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          {error}
        </p>
      ) : null}
      {summary ? <p className="text-sm font-medium text-foreground">{summary}</p> : null}
      {downloadUrl ? (
        <div className="space-y-4">
          {/* Primary Download CTA always sits first above the sponsored slot for zero-misclick UX */}
          <div className="result-panel-premium flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center">
            <Button asChild className="btn-premium h-12 w-full sm:w-auto sm:min-w-[200px] rounded-xl text-[15px] font-semibold">
              <a
                href={downloadUrl}
                download={downloadName || true}
                onClick={(event) => {
                  setDownloadedUrl(downloadUrl);
                  const payload = {
                    url: downloadUrl,
                    fileName: downloadName,
                    originalSize,
                    processedSize,
                  };
                  recordDownloadSuccess(payload);
                  if (!onDownload) {
                    return;
                  }
                  event.preventDefault();
                  onDownload();
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                {ui.result.download}
              </a>
            </Button>
          </div>

          <OptimizationVerificationSummary
            resultUrl={downloadUrl}
            fileName={downloadName}
            originalSize={originalSize}
            processedSize={processedSize}
          />

          {showAdColumn && (
            <div className="min-w-0 w-full">
              <AdUnit placement="post-download" refreshKey={downloadUrl} eager />
            </div>
          )}

          {!isEmbed && (
            <WorkflowChainBar
              visible
              downloaded={hasDownloaded}
              className="!mt-0"
              outputOverride={{ url: downloadUrl, fileName: downloadName }}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
