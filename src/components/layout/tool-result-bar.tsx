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
          <div className={`grid gap-4 lg:items-start${showAdColumn ? ' lg:grid-cols-[minmax(0,1fr)_minmax(300px,336px)]' : ''}`}>
            <div className="min-w-0 space-y-4">
              <OptimizationVerificationSummary
                resultUrl={downloadUrl}
                fileName={downloadName}
                originalSize={originalSize}
                processedSize={processedSize}
              />
              {!isEmbed && (
                <WorkflowChainBar
                  visible
                  downloaded={hasDownloaded}
                  className="!mt-0"
                  outputOverride={{ url: downloadUrl, fileName: downloadName }}
                />
              )}
            </div>
            {showAdColumn && (
              <div className="min-w-0 w-full">
                <AdUnit placement="post-download" refreshKey={downloadUrl} eager />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild className="btn-premium h-11 rounded-xl">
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
        </div>
      ) : null}
    </div>
  );
}
