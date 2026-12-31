'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type * as ToolCatalogModule from '@/lib/tool-catalog';
import type { ToolMeta } from '@/lib/tools-data';
import { hardReloadOnceForChunk, isChunkLoadError } from '@/lib/chunk-recovery';

export type ToolCatalog = typeof ToolCatalogModule;

let loaded: ToolCatalog | null = null;
let pending: Promise<ToolCatalog> | null = null;

/** The full tool catalog is only needed for menus, search, and results, so it stays out of the initial bundle. */
export function loadToolCatalog(): Promise<ToolCatalog> {
  pending ??= import('@/lib/tool-catalog').then(
    (mod) => (loaded = mod),
    (error) => {
      pending = null;
      throw error;
    },
  );
  return pending;
}

export function preloadToolCatalog() {
  if (!loaded) loadToolCatalog().catch(() => undefined);
}

/**
 * Returns the catalog once available. With `recover`, a stale chunk after a deploy
 * triggers one reload; leave it off where a reload would discard the user's result.
 */
export function useToolCatalog(enabled = true, recover = false): ToolCatalog | null {
  const [catalog, setCatalog] = useState<ToolCatalog | null>(loaded);
  useEffect(() => {
    if (!enabled || catalog) return;
    let active = true;
    const load = () => {
      loadToolCatalog().then(
        (mod) => {
          if (active) setCatalog(mod);
        },
        (error) => {
          if (!active) return;
          // Offline is not a stale deploy: reloading would only lose the user's work.
          if (!navigator.onLine) window.addEventListener('online', load, { once: true });
          else if (recover && isChunkLoadError(error)) hardReloadOnceForChunk();
        },
      );
    };
    load();
    return () => {
      active = false;
      window.removeEventListener('online', load);
    };
  }, [enabled, catalog, recover]);
  return catalog;
}

/** Warms the catalog on the first interaction so result panels render without waiting. */
export function usePreloadToolCatalogOnInteraction() {
  useEffect(() => {
    if (loaded) return;
    const events = ['pointerdown', 'keydown', 'dragenter', 'drop', 'paste', 'change'] as const;
    const stop = () => events.forEach((e) => window.removeEventListener(e, start, true));
    function start() {
      stop();
      preloadToolCatalog();
    }
    events.forEach((e) => window.addEventListener(e, start, { capture: true, passive: true }));
    return stop;
  }, []);
}

export interface NavCounts {
  total: number;
  pdf: number;
  image: number;
  workflows: number;
}

const NavCountsContext = createContext<NavCounts | null>(null);

/** Server-computed counts, so menus can show them before the catalog arrives. */
export function NavCountsProvider({ counts, children }: { counts: NavCounts; children: ReactNode }) {
  return <NavCountsContext.Provider value={counts}>{children}</NavCountsContext.Provider>;
}

export function useNavCounts(catalog: ToolCatalog | null): NavCounts | null {
  const counts = useContext(NavCountsContext);
  if (counts) return counts;
  return catalog ? { total: catalog.TOOL_COUNTS.total, pdf: catalog.TOOL_COUNTS.pdf, image: catalog.TOOL_COUNTS.image, workflows: 0 } : null;
}

export const ToolMetaContext = createContext<ToolMeta | null>(null);

/** Metadata for the current tool: provided by the server on tool pages, loaded lazily elsewhere. */
export function useToolMeta(id: string | undefined): ToolMeta | undefined {
  const provided = useContext(ToolMetaContext);
  const hit = provided && provided.id === id ? provided : undefined;
  const catalog = useToolCatalog(Boolean(id) && !hit);
  if (!id) return undefined;
  return hit ?? catalog?.getToolById(id);
}
