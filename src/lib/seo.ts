import { geoRegions } from '@/lib/geo-data';
import { allTools } from '@/lib/tools-data';

export const SITE_URL = 'https://www.pdfpixels.com';
export const DEFAULT_OG_IMAGE_PATH = '/opengraph-image';
export const DEFAULT_OG_IMAGE_URL = `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`;
/** Stable sitemap lastmod for evergreen pages — do not use `new Date()` per request.
 *  Bump this only when evergreen pages (home/tools/use-cases) actually change,
 *  so lastmod stays truthful for crawlers. */
export const SITE_CONTENT_UPDATED = new Date('2026-12-31T00:00:00.000Z');

/** Fixed dates for sections that do not change with every site-wide update. */
export const SECTION_DATES = {
  legal: new Date('2026-02-20T00:00:00.000Z'),
  privacy: new Date('2026-12-31T00:00:00.000Z'),
  contact: new Date('2026-12-24T00:00:00.000Z'),
  templatesPublished: new Date('2026-11-20T00:00:00.000Z'),
  templates: new Date('2026-12-27T00:00:00.000Z'),
  compressionBenchmark: new Date('2026-12-24T00:00:00.000Z'),
  workflowsPublished: new Date('2026-12-05T00:00:00.000Z'),
} as const;

/** Parse "Dec 7, 2026" as a UTC date so lastmod doesn't shift with the server time zone. */
export function parseContentDate(raw: string | undefined, fallback: Date = SITE_CONTENT_UPDATED): Date {
  if (!raw) return fallback;
  const parsed = new Date(/^\d{4}-\d{2}-\d{2}/.test(raw) ? raw : `${raw} UTC`);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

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

/** Bing recommends 150–160 character meta descriptions for full SERP snippets. */
export const META_DESCRIPTION_MIN = 150;
export const META_DESCRIPTION_MAX = 160;

const DANGLING_META_WORDS =
  /\s+(?:with|without|and|or|for|to|of|in|on|at|from|by|the|a|an|&|ohne|und|oder|mit|für|im|sans|et|ou|avec|de|du|des|sin|y|o|con|sem|e|com|senza|né|ni|zonder|en|of|met)$/i;

function joinMetaDescription(base: string, extra: string): string {
  const cleanBase = base.replace(/\s+/g, ' ').trim();
  const cleanExtra = extra.replace(/\s+/g, ' ').trim();
  if (!cleanExtra) return cleanBase;
  if (!cleanBase) return cleanExtra;
  const hasEndPunct = /[.!?。]$/.test(cleanBase);
  const prefix = hasEndPunct ? cleanBase : `${cleanBase}.`;
  const sep = /。$/.test(prefix) ? '' : ' ';
  return `${prefix}${sep}${cleanExtra}`.replace(/\s+/g, ' ').trim();
}

function isMostlyAscii(text: string): boolean {
  return !/[^\u0000-\u007f]/.test(text);
}

function defaultMetaClosers(sample: string, tail: string | string[]): string[] {
  const tails = (Array.isArray(tail) ? tail : [tail]).map((item) => item.trim()).filter(Boolean);
  if (Array.isArray(tail) || !isMostlyAscii(tails.join(' '))) {
    return tails;
  }
  const alreadyFree = /\b(free|no signup|no sign-up|no watermark)\b/i.test(sample);
  return [
    ...tails,
    'Works on phones and computers with no account required.',
    ...(alreadyFree
      ? ['Works in current desktop and mobile browsers.']
      : [
          'Free to use on phones and computers.',
          'No signup or watermark required.',
          'Free online, no signup.',
          'No signup needed.',
          'Free to use.',
        ]),
  ].filter(Boolean);
}

function fitMetaDescription(base: string, closers: string[], minLength: number, maxLength: number): string | null {
  const clean = base.replace(/\s+/g, ' ').trim();
  if (clean.length >= minLength && clean.length <= maxLength) return clean;

  for (const closer of closers) {
    const joined = joinMetaDescription(clean, closer);
    if (joined.length >= minLength && joined.length <= maxLength) {
      return joined;
    }
  }

  for (let i = 0; i < closers.length; i++) {
    for (let j = i + 1; j < closers.length; j++) {
      const joined = joinMetaDescription(joinMetaDescription(clean, closers[i]), closers[j]);
      if (joined.length >= minLength && joined.length <= maxLength) {
        return joined;
      }
    }
  }

  for (let i = 0; i < closers.length; i++) {
    for (let j = i + 1; j < closers.length; j++) {
      for (let k = j + 1; k < closers.length; k++) {
        const joined = joinMetaDescription(
          joinMetaDescription(joinMetaDescription(clean, closers[i]), closers[j]),
          closers[k],
        );
        if (joined.length >= minLength && joined.length <= maxLength) {
          return joined;
        }
      }
    }
  }

  let filled = clean;
  for (let step = 0; step < 6 && filled.length < minLength; step++) {
    const next = closers
      .filter((closer) => !filled.includes(closer.replace(/[.!?。]+$/, '')))
      .map((closer) => joinMetaDescription(filled, closer))
      .filter((joined) => joined.length > filled.length && joined.length <= maxLength)
      .sort((a, b) => b.length - a.length)[0];
    if (!next) break;
    filled = next;
  }
  if (filled.length >= minLength && filled.length <= maxLength) return filled;
  if (filled.length > clean.length && filled.length <= maxLength) return filled;
  return null;
}

/**
 * Clamps meta descriptions cleanly at sentence or phrase boundaries (<= 160 chars)
 * so SERP snippets are never truncated mid-word.
 */
export function clampMetaDescription(rawDescription: string, maxLength = META_DESCRIPTION_MAX): string {
  const clean = rawDescription.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const firstSentence = clean.match(/^[\s\S]+?[.!?。](?=\s|$)/)?.[0]?.trim();
  if (firstSentence && firstSentence.length >= META_DESCRIPTION_MIN && firstSentence.length <= maxLength) {
    return firstSentence;
  }
  let trimmed = trimPhrase(clean, maxLength - 1);
  if (!/[.!?。]$/.test(trimmed)) {
    trimmed = trimmed
      .replace(/\s+(?:with|without|and|or|for)\s+[A-Za-z0-9-]+$/i, '')
      .replace(DANGLING_META_WORDS, '')
      .trim();
  }
  const clamped = /[.!?。]$/.test(trimmed) ? trimmed : `${trimmed}.`;
  if (clamped.length < META_DESCRIPTION_MIN) {
    const fallback = clean.slice(0, maxLength).replace(/\s+\S*$/, '').replace(/[,:;—–\-\s]+$/, '').trim();
    if (fallback.length >= META_DESCRIPTION_MIN) {
      return /[.!?。]$/.test(fallback) ? fallback : `${fallback}.`.slice(0, maxLength);
    }
  }
  return clamped;
}

/**
 * Complete closing sentences for English snippets, grouped by meaning.
 * At most one sentence per group is used, and a group is skipped when the
 * description already says the same thing.
 */
const ENGLISH_META_CLOSER_GROUPS: Array<{ covered: RegExp; options: string[] }> = [
  {
    covered: /\b(free|sign[\s-]?up|account|registration|\$0)\b/i,
    options: [
      'Free to use.',
      'No signup needed.',
      'Free, no signup needed.',
      'Free to use with no signup.',
      'Free to use online with no signup required.',
    ],
  },
  {
    covered: /watermark/i,
    options: [
      'No watermarks.',
      'No watermarks added.',
      'No watermarks on your files.',
      'Your files come out without watermarks.',
    ],
  },
  {
    covered: /\b(phones?|mobile|desktop|computers?|devices?)\b/i,
    options: [
      'Works on mobile.',
      'Works on phones too.',
      'Works on any modern device.',
      'Works on phones and computers.',
      'Works on phones, tablets, and computers.',
      'Works on phones, tablets, and desktop computers.',
    ],
  },
  {
    covered: /\b(install\w*|software)\b/i,
    options: [
      'Nothing to install.',
      'No software to install.',
      'No app or software to install.',
      'Runs in your browser with nothing to install.',
    ],
  },
  {
    covered: /pdfpixels/i,
    options: [
      'Try PdfPixels.',
      'See PdfPixels.',
      'Try it on PdfPixels.',
      'Learn more on PdfPixels.',
      'Find out more on PdfPixels today.',
      'See the full details online at PdfPixels.',
    ],
  },
];

function endMetaSentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

/** Find the best set of whole closing sentences that lands inside the window. */
function padEnglishMeta(base: string, tail: string, minLength: number, maxLength: number): string | null {
  const start = endMetaSentence(base);
  if (start.length > maxLength) return null;
  if (start.length >= minLength) return start;

  const groups: string[][] = [];
  if (tail && !start.includes(tail.replace(/[.!?]+$/, ''))) groups.push([tail]);
  for (const group of ENGLISH_META_CLOSER_GROUPS) {
    if (!group.covered.test(start)) groups.push(group.options);
  }

  let best: string | null = null;
  let bestScore = Infinity;
  const visit = (index: number, text: string, count: number, usedTail: boolean) => {
    if (text.length >= minLength) {
      // Prefer the caller's own tail, then the fewest added sentences.
      const score = (usedTail ? 0 : 10) + count;
      if (score < bestScore) {
        best = text;
        bestScore = score;
      }
      return;
    }
    if (index >= groups.length || count >= 3) return;
    for (let g = index; g < groups.length; g++) {
      const isTail = g === 0 && groups[0][0] === tail;
      const group = ENGLISH_META_CLOSER_GROUPS.find((item) => item.options === groups[g]);
      if (usedTail && group?.covered.test(tail)) continue;
      for (const option of groups[g]) {
        const next = `${text} ${option}`;
        if (next.length <= maxLength) visit(g + 1, next, count + 1, usedTail || isTail);
      }
    }
  };
  visit(0, start, 0, false);
  return best;
}

const TRAILING_META_FILLER =
  /(?:[\s,:;—–&/+-]+|\s+(?:with|without|and|or|nor|for|to|of|in|on|at|from|by|the|a|an|as|into|onto|via|per|than|that|which|while|when|your|our|their|its|is|are|be|can|then|plus|including|across|over|under|between|so|but|if|how|what|each|every|any|all|more|most|both))$/i;

/** Shorten an overlong description at a sentence, clause, or word boundary. */
function shortenEnglishMeta(text: string, limit: number): string[] {
  const out: string[] = [];
  const head = text.slice(0, limit + 1);
  const floor = Math.min(70, Math.floor(limit * 0.55));

  const sentenceEnds = [...head.matchAll(/[.!?](?=\s)/g)].map((m) => m.index! + 1).filter((i) => i >= floor && i <= limit);
  if (sentenceEnds.length) out.push(head.slice(0, sentenceEnds[sentenceEnds.length - 1]));

  const clauseEnds = [...head.matchAll(/(?:[,;:]|\s[—–-])(?=\s)/g)].map((m) => m.index!).filter((i) => i >= floor && i < limit);
  for (const end of clauseEnds.reverse().slice(0, 2)) out.push(head.slice(0, end));

  let cut = head.slice(0, Math.max(0, head.slice(0, limit).lastIndexOf(' ')));
  for (let i = 0; i < 6 && TRAILING_META_FILLER.test(cut); i++) cut = cut.replace(TRAILING_META_FILLER, '');
  out.push(cut);

  return out
    .map((item) => {
      let value = item.trim();
      if ((value.match(/\(/g) || []).length > (value.match(/\)/g) || []).length) {
        value = value.slice(0, value.lastIndexOf('('));
      }
      for (let i = 0; i < 6 && TRAILING_META_FILLER.test(value); i++) value = value.replace(TRAILING_META_FILLER, '');
      return value.trim();
    })
    .filter((item) => item.length >= 40);
}

/** Longer wordings of stock endings, used when only a few characters are missing. */
const ENGLISH_META_EXPANSIONS: Array<[RegExp, string[]]> = [
  [/Free, no signup\.$/, ['Free, no signup needed.', 'Free to use, no signup needed.', 'Free to use with no signup needed.']],
  [/No signup\.$/, ['No signup needed.', 'No signup or account needed.']],
  [/No signup or watermark\.$/, ['No signup needed and no watermark.', 'No signup needed and no watermark added.']],
];

function fitEnglishMeta(clean: string, tail: string, minLength: number, maxLength: number): string | null {
  if (clean.length >= minLength && clean.length <= maxLength) return clean;
  if (clean.length < minLength) {
    const padded = padEnglishMeta(clean, tail, minLength, maxLength);
    if (padded) return padded;
    const ended = endMetaSentence(clean);
    for (const [pattern, replacements] of ENGLISH_META_EXPANSIONS) {
      if (!pattern.test(ended)) continue;
      for (const replacement of replacements) {
        const next = ended.replace(pattern, replacement);
        if (next.length >= minLength && next.length <= maxLength) return next;
      }
    }
    // Swap a short final sentence for a closer that fills the gap.
    const withoutLast = ended.replace(/\s+[^.!?]{1,45}[.!?]$/, '');
    if (withoutLast !== ended && /[.!?]$/.test(withoutLast) && withoutLast.length >= 90) {
      const swapped = padEnglishMeta(withoutLast, tail, minLength, maxLength);
      if (swapped) return swapped;
    }
    const short = ['Try it now.', 'Start now.', 'Try it today.', 'Get started.', 'Try it online.'];
    for (const closer of short) {
      const next = `${ended} ${closer}`;
      if (next.length >= minLength && next.length <= maxLength) return next;
    }
    return null;
  }

  for (const candidate of shortenEnglishMeta(clean, maxLength)) {
    const fitted = padEnglishMeta(candidate, tail, minLength, maxLength);
    if (fitted) return fitted;
  }
  // The shortest closer did not fit: give up a few more words and retry.
  for (const candidate of shortenEnglishMeta(clean, maxLength - 16)) {
    const fitted = padEnglishMeta(candidate, tail, minLength, maxLength);
    if (fitted) return fitted;
  }
  return null;
}

/**
 * Ensures SERP descriptions satisfy Bing's 150–160 character snippet window.
 */
export function ensureMetaDescription(
  rawDescription: string,
  tail: string | string[] = 'Free online workflow on PdfPixels with zero signup or watermarks.',
  minLength = META_DESCRIPTION_MIN,
  maxLength = META_DESCRIPTION_MAX,
): string {
  const clean = rawDescription.replace(/\s+/g, ' ').trim();
  if (typeof tail === 'string' && isMostlyAscii(tail)) {
    const english = fitEnglishMeta(clean, tail.replace(/\s+/g, ' ').trim(), minLength, maxLength);
    if (english) return english;
  }
  const closers = defaultMetaClosers(clean, tail);
  const fitted = fitMetaDescription(clean, closers, minLength, maxLength);
  if (fitted && fitted.length >= minLength) return fitted;
  if (fitted && fitted.length > clean.length) {
    const topped = fitMetaDescription(fitted, closers, minLength, maxLength);
    if (topped && topped.length >= minLength) return topped;
  }

  if (clean.length > maxLength) {
    const clamped = clampMetaDescription(clean, maxLength);
    const refitted = fitMetaDescription(clamped, closers, minLength, maxLength);
    if (refitted) return refitted;
    if (clamped.length >= minLength) return clamped;
  }

  // Last resort: keep a complete closer even if the combined line is slightly under/over,
  // then clamp only when the result still exceeds the SERP window.
  const fallbackCloser = closers[closers.length - 1] || (Array.isArray(tail) ? tail[tail.length - 1] : tail) || '';
  let fallback = joinMetaDescription(clean.length > maxLength ? clampMetaDescription(clean, maxLength) : clean, fallbackCloser);
  if (fallback.length > maxLength) fallback = clampMetaDescription(fallback, maxLength);
  if (fallback.length < minLength && !Array.isArray(tail) && isMostlyAscii(fallback)) {
    const fillers = [
      'Works on phones and computers.',
      'No account required.',
      'Ready in your browser.',
      'Use PdfPixels free online.',
      'Free to use.',
    ];
    for (const filler of fillers) {
      if (fallback.length >= minLength) break;
      if (fallback.includes(filler)) continue;
      const next = joinMetaDescription(fallback, filler);
      if (next.length <= maxLength) fallback = next;
    }
  }
  return fallback;
}

/** Page-specific social metadata; without it a page inherits the homepage og:url and title. */
export function buildPageSocialMetadata(path: string, title: string, description: string) {
  const fullTitle = `${title} | PdfPixels`;
  return {
    openGraph: {
      type: 'website' as const,
      locale: 'en_US',
      url: `${SITE_URL}${path}`,
      siteName: 'PdfPixels',
      title: fullTitle,
      description,
      images: [{ url: DEFAULT_OG_IMAGE_URL, width: 1200, height: 630, alt: fullTitle, type: 'image/png' }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: fullTitle,
      description,
      images: [DEFAULT_OG_IMAGE_URL],
    },
  };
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
