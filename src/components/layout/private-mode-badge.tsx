'use client';

import Link from 'next/link';
import { Lock, MonitorSmartphone, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLiveOnlineStatus } from '@/hooks/use-pro-tool-shortcuts';
import { cn } from '@/lib/utils';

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
  description = 'Your files stay strictly in browser memory and never touch any external server.',
}: PrivateModeBadgeProps) {
  const isOnline = useLiveOnlineStatus();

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
              100% Client-Side Private Mode (Zero Server Upload)
            </span>
            <Badge
              variant="outline"
              className="border-emerald-500/35 bg-background/70 px-1.5 py-0 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <Lock className="mr-1 h-2.5 w-2.5" />
              Zero Retention
            </Badge>
          </div>
          <p className="text-[11px] leading-4 text-muted-foreground">
            {description}{' '}
            <Link href="/privacy#processing-matrix" className="font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800 dark:text-emerald-300">
              Verify full tool map
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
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
          {isOnline
            ? 'Works 100% offline'
            : 'Offline / Airplane Mode — Verified'}
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-background/80 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
          <MonitorSmartphone className="h-3 w-3" />
          Runs Locally
        </span>
      </div>
    </div>
  );
}
