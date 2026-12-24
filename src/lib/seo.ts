import { geoRegions } from '@/lib/geo-data';
import { allTools } from '@/lib/tools-data';

export const SITE_URL = 'https://www.pdfpixels.com';
export const DEFAULT_OG_IMAGE_PATH = '/opengraph-image';
export const DEFAULT_OG_IMAGE_URL = `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`;
/** Stable sitemap lastmod for evergreen pages — do not use `new Date()` per request.
 *  Bump this only when evergreen pages (home/tools/use-cases) actually change,
 *  so lastmod stays truthful for crawlers. */
export const SITE_CONTENT_UPDATED = new Date('2026-12-24T00:00:00.000Z');

function trimPhrase(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) {
    return clean.replace(/[,:;—–\-\s]+$/, '').trim();
  }

  let candidate = clean.slice(0, maxLength + 1);
  for (const sep of ['. ', '。', ' — ', ' – ', ' - ', ' | ', '; ', ': ']) {
    const idx = candidate.lastIndexOf(sep);
    if (idx >= Math.floor(maxLength * 0.82) && idx <= maxLength) {
      candidate = candidate.slice(0, sep === '。' ? idx + 1 : idx);
      break;
    }
  }
  if (candidate.length > maxLength) {
    const commaIdx = candidate.lastIndexOf(', ');
    if (commaIdx >= Math.floor(maxLength * 0.88) && commaIdx <= maxLength) {
      candidate = candidate.slice(0, commaIdx);
    }
  }
  if (candidate.length > maxLength) {
    const lastSpace = candidate.lastIndexOf(' ');
    candidate = lastSpace >= Math.floor(maxLength * 0.6) ? candidate.slice(0, lastSpace) : candidate.slice(0, maxLength);
  }

  const openParens = (candidate.match(/\(/g) || []).length;
  const closeParens = (candidate.match(/\)/g) || []).length;
  if (openParens > closeParens) {
    const lastOpen = candidate.lastIndexOf('(');
    if (lastOpen >= Math.floor(maxLength * 0.5)) {
      candidate = candidate.slice(0, lastOpen);
    }
  }

  return candidate
    .replace(/\s+(?:for|and|or|to|with|of|in|on|at|from|by|the|a|an|&)$/i, '')
    .replace(/[,:;—–\-\s]+$/, '')
    .trim();
}

/**
 * Formats a page `<title>` so the final rendered string (including ` | PdfPixels`
 * from the root layout template) stays within Google's 60-character SERP display window.
 */
export function buildSerpTitle(rawTitle: string, maxRendered = 60, brand = 'PdfPixels'): string | { absolute: string } {
  const clean = rawTitle.replace(/\s+/g, ' ').trim();
  const suffix = ` | ${brand}`;
  if (clean.endsWith(suffix)) {
    return { absolute: clean.length <= maxRendered ? clean : trimPhrase(clean.slice(0, -suffix.length), maxRendered) };
  }
  if (clean.length + suffix.length <= maxRendered) {
    return clean;
  }
  if (clean.length <= maxRendered) {
    return { absolute: clean };
  }
  const shortened = trimPhrase(clean, maxRendered);
  if (shortened.length + suffix.length <= maxRendered) {
    return shortened;
  }
  return { absolute: shortened };
}

/**
 * Clamps meta descriptions cleanly at sentence or phrase boundaries (<= 158 chars)
 * so SERP snippets are never truncated mid-word.
 */
export function clampMetaDescription(rawDescription: string, maxLength = 158): string {
  const clean = rawDescription.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const firstSentence = clean.match(/^[\s\S]+?[.!?。](?=\s|$)/)?.[0]?.trim();
  if (firstSentence && firstSentence.length >= 124 && firstSentence.length <= maxLength) {
    return firstSentence;
  }
  let trimmed = trimPhrase(clean, maxLength - 1);
  if (!/[.!?。]$/.test(trimmed)) {
    trimmed = trimmed
      .replace(/\s+(?:with|without|and|or|for)\s+[A-Za-z0-9-]+$/i, '')
      .replace(/\s+(?:with|without|and|or|for|to)$/i, '')
      .trim();
  }
  return /[.!?。]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/**
 * Ensures SERP descriptions satisfy Bing/Google minimum snippet thresholds (>= 124 chars)
 * without exceeding the 158-char SERP display limit.
 */
export function ensureMetaDescription(
  rawDescription: string,
  tail = 'Free online workflow on PdfPixels with zero signup or watermarks.',
  minLength = 124,
  maxLength = 158,
): string {
  const clean = rawDescription.replace(/\s+/g, ' ').trim();
  if (clean.length >= minLength || !tail) {
    return clampMetaDescription(clean, maxLength);
  }
  const hasEndPunct = /[.!?。]$/.test(clean);
  const sep = /。$/.test(clean) ? '' : ' ';
  const base = hasEndPunct ? clean : `${clean}.`;
  return clampMetaDescription(`${base}${sep}${tail}`, maxLength);
}

export function getRobotsMetadata(index = true) {
  return {
    index,
    follow: true,
    'max-video-preview': -1 as const,
    'max-image-preview': 'large' as const,
    'max-snippet': -1 as const,
    googleBot: {
      index,
      follow: true,
      'max-video-preview': -1 as const,
      'max-image-preview': 'large' as const,
      'max-snippet': -1 as const,
    },
  };
}

/** AdSense-review content freeze (commit a17b403). While true, the localized
 *  tool pages, geo hubs, and comparison pages stay noindexed, out of the
 *  sitemap, and out of llms.txt so review crawlers evaluate only primary pages.
 *  Disabled (false) so all Tier 1/Tier 2 geo hubs, localized packs, and
 *  high-intent comparison pages are indexed and monetized via Adsterra. */
export const ADSENSE_REVIEW_MODE = false;

export function organizationId() {
  return `${SITE_URL}/#organization`;
}

export function websiteId() {
  return `${SITE_URL}/#website`;
}

/** Shared hreflang cluster for global and Tier-1/Tier-2 hubs (/in is strictly isolated). */
export function getGeoLanguageAlternates(): Record<string, string> {
  if (ADSENSE_REVIEW_MODE) return {};
  const languages: Record<string, string> = {
    en: SITE_URL,
    'x-default': SITE_URL,
  };
  for (const region of geoRegions) {
    if (region.code === 'in') continue;
    languages[region.locale] = absoluteUrl(`/${region.code}`);
  }
  return languages;
}

/** Sitemap-ready absolute URL hreflang cluster for homepage and non-IN geo hubs. */
export function getGeoSitemapAlternates(): { languages: Record<string, string> } | undefined {
  if (ADSENSE_REVIEW_MODE) return undefined;
  return { languages: getGeoLanguageAlternates() };
}

const homepageFeaturedToolIds = [
  'compress',
  'resize',
  'remove-background',
  'passport-photo',
  'image-to-pdf',
  'pdf-merge',
  'pdf-split',
  'pdf-sign',
  'pdf-to-excel',
  'bank-statement-to-excel',
] as const;

export function absoluteUrl(path = '/') {
  if (!path || path === '/') {
    return SITE_URL;
  }

  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function dedupeKeywords(keywords: string[]) {
  return Array.from(
    new Set(
      keywords
        .map((keyword) => keyword.trim())
        .filter(Boolean)
        .map((keyword) => keyword.toLowerCase())
    )
  );
}

export function getHomepageFeaturedTools() {
  return homepageFeaturedToolIds
    .map((id) => allTools.find((tool) => tool.id === id))
    .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
}

export function getSiteSearchUrlTemplate() {
  return `${SITE_URL}/tools?q={search_term_string}`;
}
