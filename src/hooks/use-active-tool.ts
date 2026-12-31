'use client';

import { createContext, useContext, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useAppStore, type ActiveTool } from '@/store/app-store';
import { localeFromPathname, normalizeUiLocale } from '@/lib/ui-locale';

/**
 * Per-request initial tool, provided by ToolPageClient from page props.
 * Lets workspaces SSR their full UI (dropzone + header) without writing to
 * the global Zustand singleton during prerender, so concurrent SSRs cannot
 * cross-pollinate state. After mount, the store takes over via useLayoutEffect.
 */
export const ToolContext = createContext<ActiveTool | null>(null);

function withLocale(tool: ActiveTool | null, pathname?: string | null): ActiveTool | null {
  if (!tool) return null;
  const locale = localeFromPathname(pathname) ?? normalizeUiLocale(tool.locale);
  // Keep object identity stable: workspaces use `activeTool` in effect deps.
  return locale === 'en' || locale === tool.locale ? tool : { ...tool, locale };
}

/**
 * Drop-in replacement for `useAppStore()` in tool workspaces: identical API,
 * but `activeTool` is hydrated from ToolContext during SSR/prerender.
 * Pathname is read with usePathname so localized workspaces keep the page
 * language on both the server render and the client hydration pass.
 */
export function useActiveTool() {
  const store = useAppStore();
  const override = useContext(ToolContext);
  const pathname = usePathname();
  const tool = override ?? store.activeTool;
  const activeTool = useMemo(() => withLocale(tool, pathname), [tool, pathname]);
  return { ...store, activeTool };
}
