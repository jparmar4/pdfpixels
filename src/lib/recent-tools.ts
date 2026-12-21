export interface RecentToolEntry {
  href: string;
  name: string;
  ts: number;
}

const STORAGE_KEY = 'pp-recent-tools-v1';
const MAX_RECENT_TOOLS = 6;

export function getRecentTools(): RecentToolEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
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
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearRecentTools(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}
