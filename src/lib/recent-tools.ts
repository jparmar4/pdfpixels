export interface RecentToolEntry {
  href: string;
  name: string;
  ts: number;
}

export interface PinnedToolEntry {
  href: string;
  name: string;
}

const RECENT_STORAGE_KEY = 'pp-recent-tools-v1';
const PINNED_STORAGE_KEY = 'pp-pinned-tools-v1';
const MAX_RECENT_TOOLS = 6;
const MAX_PINNED_TOOLS = 8;
export const SAVED_TOOLS_EVENT = 'pp-saved-tools-change';

function notifySavedToolsChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SAVED_TOOLS_EVENT));
  }
}

export function getRecentTools(): RecentToolEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentToolEntry =>
          Boolean(item) &&
          typeof item.href === 'string' &&
          item.href.startsWith('/tools/') &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0 &&
          typeof item.ts === 'number',
      )
      .slice(0, MAX_RECENT_TOOLS);
  } catch {
    return [];
  }
}

export function recordRecentTool(href: string, name: string): void {
  if (typeof window === 'undefined') return;
  if (!href.startsWith('/tools/') || !name.trim()) return;
  try {
    const existing = getRecentTools().filter((item) => item.href !== href);
    const updated: RecentToolEntry[] = [
      { href, name: name.trim(), ts: Date.now() },
      ...existing,
    ].slice(0, MAX_RECENT_TOOLS);
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
    notifySavedToolsChange();
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearRecentTools(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY);
    notifySavedToolsChange();
  } catch {
    // Ignore storage restrictions
  }
}

export function getPinnedTools(): PinnedToolEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is PinnedToolEntry =>
          Boolean(item) &&
          typeof item.href === 'string' &&
          item.href.startsWith('/tools/') &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0,
      )
      .slice(0, MAX_PINNED_TOOLS);
  } catch {
    return [];
  }
}

export function isToolPinned(href: string): boolean {
  return getPinnedTools().some((item) => item.href === href);
}

export function togglePinnedTool(href: string, name: string): boolean {
  if (typeof window === 'undefined') return false;
  if (!href.startsWith('/tools/') || !name.trim()) return false;
  try {
    const existing = getPinnedTools();
    const alreadyPinned = existing.some((item) => item.href === href);
    const updated = alreadyPinned
      ? existing.filter((item) => item.href !== href)
      : [{ href, name: name.trim() }, ...existing].slice(0, MAX_PINNED_TOOLS);
    window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(updated));
    notifySavedToolsChange();
    return !alreadyPinned;
  } catch {
    return false;
  }
}
