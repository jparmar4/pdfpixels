'use client';

import Link from 'next/link';
import { Lock, MonitorSmartphone, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLiveOnlineStatus } from '@/hooks/use-pro-tool-shortcuts';
import { useActiveTool } from '@/hooks/use-active-tool';
import { getUiDictionary } from '@/lib/locale-ui';
import { cn } from '@/lib/utils';
import { getOfflineDeps } from '@/lib/offline-tools';

interface PrivateModeBadgeProps {
  className?: string;
  description?: string;
}

/**
 * Visible badge highlighting 100% client-side browser-native execution with
 * zero server upload and live `navigator.onLine` offline-proof indicator.
 */
export function PrivateModeBadge({
  className,
  description,
}: PrivateModeBadgeProps) {
  const isOnline = useLiveOnlineStatus();
  const { activeTool } = useActiveTool();
  const ui = getUiDictionary(activeTool?.locale);
  const copy = ui.privateMode;

  return (
    <div
      data-testid="client-private-mode-badge"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2 text-left',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-300">
              {copy.title}
            </span>
            <Badge
              variant="outline"
              className="border-emerald-500/35 bg-background/70 px-1.5 py-0 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <Lock className="mr-1 h-2.5 w-2.5" />
              {copy.zeroRetention}
            </Badge>
          </div>
          <p className="text-[11px] leading-4 text-muted-foreground">
            {description || copy.defaultDescription}{' '}
            <Link href="/privacy#processing-matrix" className="font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800 dark:text-emerald-300">
              {copy.verifyMap}
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {getOfflineDeps(activeTool?.id) && (
        <span
          data-testid="offline-proof-pill"
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold',
            isOnline
              ? 'border-emerald-500/30 bg-background/85 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300',
          )}
        >
          {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {isOnline ? copy.offlineReady : copy.offlineActive}
        </span>
        )}
        <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-background/80 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
          <MonitorSmartphone className="h-3 w-3" />
          {copy.runsLocally}
        </span>
      </div>
    </div>
  );
}
