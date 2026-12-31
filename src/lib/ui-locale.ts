// Locale helpers, kept apart from the dictionaries so shared code stays small.
export type UiLocale = 'en' | 'de' | 'fr' | 'jp' | 'es' | 'pt' | 'it' | 'nl';

export function normalizeUiLocale(locale?: string | null): UiLocale {
  const value = (locale || '').trim().toLowerCase();
  if (value === 'ja' || value === 'jp' || value.startsWith('ja-')) return 'jp';
  if (value === 'pt' || value.startsWith('pt-')) return 'pt';
  if (value === 'de' || value.startsWith('de-')) return 'de';
  if (value === 'fr' || value.startsWith('fr-')) return 'fr';
  if (value === 'es' || value.startsWith('es-')) return 'es';
  if (value === 'it' || value.startsWith('it-')) return 'it';
  if (value === 'nl' || value.startsWith('nl-')) return 'nl';
  return 'en';
}

const PATH_UI_LOCALES = new Set<UiLocale>(['de', 'fr', 'jp', 'es', 'pt', 'it', 'nl']);

/** Region hubs that reuse an existing UI language pack. */
const REGION_UI_LOCALES: Record<string, UiLocale> = {
  mx: 'es',
  at: 'de',
  ch: 'de',
  be: 'nl',
};

/** Locale implied by a URL path, when the first segment is a site locale or localized region hub. */
export function localeFromPathname(pathname?: string | null): UiLocale | undefined {
  const first = (pathname || '').split('/').filter(Boolean)[0];
  if (!first) return undefined;
  if (PATH_UI_LOCALES.has(first as UiLocale)) return first as UiLocale;
  return REGION_UI_LOCALES[first];
}

function localeFromDocumentLang(): UiLocale | undefined {
  if (typeof document === 'undefined') return undefined;
  const lang = document.documentElement.lang;
  if (!lang || lang === 'en' || lang.toLowerCase().startsWith('en-')) return undefined;
  const normalized = normalizeUiLocale(lang);
  return normalized === 'en' ? undefined : normalized;
}

/** Locale implied by the current URL, when the first path segment is a site locale. */
export function localeFromBrowserPath(): UiLocale | undefined {
  if (typeof window === 'undefined') return undefined;
  return localeFromPathname(window.location.pathname);
}

/**
 * Resolve UI locale for client chrome.
 * Next.js rewrites can make usePathname() disagree between SSR and hydration,
 * so fall back to the browser URL and the document lang set by the locale layout.
 */
export function resolveUiLocale(pathname?: string | null): UiLocale {
  if (typeof window !== 'undefined') {
    return (
      localeFromPathname(window.location.pathname) ??
      localeFromPathname(pathname) ??
      localeFromDocumentLang() ??
      'en'
    );
  }
  return localeFromPathname(pathname) ?? 'en';
}

/**
 * Dictionary locale for tool chrome.
 * Prefer an explicit locale from the page/tool so SSR and hydration match.
 */
export function resolveDictionaryLocale(locale?: string | null): UiLocale {
  return normalizeUiLocale(locale);
}
