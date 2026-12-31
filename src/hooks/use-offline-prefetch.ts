'use client';

import { useEffect } from 'react';
import { getOfflineDeps } from '@/lib/offline-tools';
import { useAppStore } from '@/store/app-store';
import type { PrefetchStage } from '@/lib/offline-prefetch';

const ENGAGE = ['pointerdown', 'keydown', 'dragenter', 'paste'] as const;
const FILE_CHOSEN = ['change', 'drop', 'paste'] as const;
/** Keeps prefetching clear of the initial page load. */
const IDLE_DELAY_MS = 6000;

/**
 * Fetches a client tool's lazy code in stages: a modest set when a desktop page
 * is idle, the rest on first interaction, and larger assets once a file is chosen.
 */
export function useOfflinePrefetch(toolId: string | undefined) {
  useEffect(() => {
    const deps = getOfflineDeps(toolId);
    if (!deps) return;
    let timer: number | undefined;
    let core = false;
    let extras = false;

    const load = (stage: PrefetchStage) => {
      if (!navigator.onLine) return false;
      import('@/lib/offline-prefetch').then((m) => m.prefetchOfflineDeps(deps, stage)).catch(() => undefined);
      return true;
    };
    const startIdle = () => { if (!core) load('idle'); };
    const startCore = () => { core ||= load('engaged'); };
    const startExtras = () => {
      if (extras || !load('file')) return;
      core = extras = true;
      stop();
    };
    const onFile = (e: Event) => {
      if (e.type === 'change' && (e.target as HTMLInputElement | null)?.type !== 'file') return;
      startExtras();
    };
    function schedule() {
      timer = window.setTimeout(() => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(startIdle, { timeout: 4000 });
        else startIdle();
      }, IDLE_DELAY_MS);
    }
    const opts = { capture: true, passive: true };
    ENGAGE.forEach((e) => window.addEventListener(e, startCore, opts));
    FILE_CHOSEN.forEach((e) => window.addEventListener(e, onFile, opts));
    // Covers sample and chained files, which fire no input event.
    const unsubscribe = useAppStore.subscribe((s) => { if (s.uploadedFile) startExtras(); });
    function stop() {
      window.clearTimeout(timer);
      window.removeEventListener('load', schedule);
      ENGAGE.forEach((e) => window.removeEventListener(e, startCore, true));
      FILE_CHOSEN.forEach((e) => window.removeEventListener(e, onFile, true));
      unsubscribe();
    }

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const mobile = window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;
    if (!mobile && !connection?.saveData && !/2g|3g/.test(connection?.effectiveType ?? '')) {
      if (document.readyState === 'complete') schedule();
      else window.addEventListener('load', schedule, { once: true });
    }
    return stop;
  }, [toolId]);
}
