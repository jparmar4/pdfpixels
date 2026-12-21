'use client';

import { useEffect, useState } from 'react';
import { Clock, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ServerProgressHintProps {
  active: boolean;
  progress: number;
  engineLabel: string;
  typicalRange?: string;
  className?: string;
}

/**
 * Reassuring stage + elapsed-seconds status line shown while slow server engines
 * (Ghostscript, LibreOffice, Tesseract OCR) process multi-page uploads after
 * byte transfer reaches 70%.
 */
export function ServerProgressHint({
  active,
  progress,
  engineLabel,
  typicalRange = '3–15s',
  className,
}: ServerProgressHintProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!active) {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;

  const pct = Math.round(progress);
  const stageText =
    pct < 68
      ? `Uploading securely over TLS… (${pct}%)`
      : pct < 88
        ? elapsed >= 10
          ? `${engineLabel} — large or scanned files can take up to 35s…`
          : `Running ${engineLabel} on server…`
        : 'Finalizing & verifying output file…';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="server-progress-hint"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/[0.06] px-3 py-2 text-[11px] font-medium text-foreground',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 min-w-0">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate sm:whitespace-normal">{stageText}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold tabular-nums text-muted-foreground">
        <Clock className="h-3 w-3" />
        {elapsed}s · est. {typicalRange}
      </span>
    </div>
  );
}
