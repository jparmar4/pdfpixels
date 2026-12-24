// Validate rendered search signals after `next build`, without a running server.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(root, '.next/server/app');
const sitemapPath = path.join(app, 'sitemap.xml.body');
assert.ok(existsSync(sitemapPath), 'Run a production build before checking SEO.');
const xml = readFileSync(sitemapPath, 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.ok(urls.length > 100, 'Sitemap is unexpectedly empty or incomplete.');
assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap URLs');

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1].toLowerCase(), m[2]]));
}

function collectJsonLdNodes(value, out = []) {
  if (!value || typeof value !== 'object') return out;
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdNodes(item, out);
    return out;
  }
  if (value['@type']) {
    out.push(value);
  }
  if (Array.isArray(value['@graph'])) {
    collectJsonLdNodes(value['@graph'], out);
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === '@graph' || key === '@context' || key === '@type') continue;
    if (child && typeof child === 'object') {
      collectJsonLdNodes(child, out);
    }
  }
  return out;
}

function hasSchemaType(node, targetTypes) {
  const raw = node?.['@type'];
  if (!raw) return false;
  const list = Array.isArray(raw) ? raw : [raw];
  return list.some((t) => targetTypes.includes(t));
}

function hasValidSchemaImage(image) {
  if (!image) return false;
  if (typeof image === 'string') return image.trim().length > 0;
  if (Array.isArray(image)) return image.length > 0 && image.some((item) => hasValidSchemaImage(item));
  if (typeof image === 'object') return typeof image.url === 'string' && image.url.trim().length > 0;
  return false;
}

function extractJsonLd(html, route) {
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const nodes = [];
  for (let i = 0; i < blocks.length; i++) {
    const raw = blocks[i][1].trim();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      assert.fail(`${route}: invalid JSON-LD in <script> #${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
    }
    collectJsonLdNodes(parsed, nodes);
  }
  return { scriptCount: blocks.length, nodes };
}

function readSignals(file, route) {
  const html = readFileSync(file, 'utf8');
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => attributes(m[0]));
  const metas = [...html.matchAll(/<meta\b[^>]*>/g)].map((m) => attributes(m[0]));
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch?.[1] ?? '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").trim();
  const htmlLang = html.match(/<html[^>]*\blang="([^"]*)"/i)?.[1] ?? '';
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const jsonLd = extractJsonLd(html, route);
  return {
    title,
    htmlLang,
    h1Count,
    canonical: links.find((link) => link.rel === 'canonical')?.href,
    noindex: metas.some((meta) => /^(robots|googlebot)$/i.test(meta.name ?? '') && /\bnoindex\b/i.test(meta.content ?? '')),
    maxImagePreviewLarge: metas.some((meta) => (meta.name ?? '').toLowerCase() === 'robots' && /max-image-preview:large/i.test(meta.content ?? '')),
    ogImage: metas.find((meta) => (meta.property ?? '').toLowerCase() === 'og:image')?.content,
    description: metas.find((meta) => (meta.name ?? '').toLowerCase() === 'description')?.content ?? '',
    languages: links.filter((link) => link.rel === 'alternate' && link.hreflang),
    jsonLd,
    hasAdMarkup: html.includes('aria-label="Sponsored content"') || html.includes('adsbygoogle') || html.includes('bauval.org'),
  };
}

const pages = new Map();
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.html')) {
      const route = '/' + path.relative(app, file).replaceAll('\\', '/').replace(/\.html$/, '').replace(/^index$/, '');
      pages.set(route, readSignals(file, route));
    }
  }
}
walk(app);

const seenTitles = new Map();
for (const url of urls) {
  const route = new URL(url).pathname;
  const page = pages.get(route);
  assert.ok(page, `Sitemap URL has no rendered page: ${url}`);
  assert.ok(!page.noindex, `Noindexed URL in sitemap: ${url}`);
  assert.equal(page.canonical, url, `Sitemap URL must be self-canonical: ${url}`);
  assert.ok(page.maxImagePreviewLarge, `Sitemap URL missing max-image-preview:large (Google Discover): ${url}`);
  assert.ok(page.ogImage, `Sitemap URL missing og:image: ${url}`);
  assert.equal(page.h1Count, 1, `Sitemap URL must have exactly one <h1> (found ${page.h1Count}): ${url}`);
  assert.ok(page.title.length > 0, `Sitemap URL missing <title>: ${url}`);
  assert.ok(!seenTitles.has(page.title), `Duplicate <title> "${page.title}" on ${url} and ${seenTitles.get(page.title)}`);
  seenTitles.set(page.title, url);
  const description = page.description
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
  assert.ok(description.length >= 150 && description.length <= 160, `Sitemap URL meta description must be 150-160 chars (found ${description.length}): ${url}`);
}

// Verify SSR <html lang="..."> on non-English Tier-1/2 regional hubs
const EXPECTED_HTML_LANG = {
  '/de': 'de',
  '/at': 'de',
  '/ch': 'de',
  '/fr': 'fr',
  '/es': 'es',
  '/mx': 'es',
  '/pt': 'pt',
  '/jp': 'ja',
  '/nl': 'nl',
  '/be': 'nl',
  '/it': 'it',
  '/se': 'sv',
  '/no': 'nb',
  '/dk': 'da',
};
for (const [route, expectedLang] of Object.entries(EXPECTED_HTML_LANG)) {
  const page = pages.get(route);
  assert.ok(page, `Regional route missing from build: ${route}`);
  assert.equal(page.htmlLang, expectedLang, `${route}: expected SSR <html lang="${expectedLang}">, got "${page.htmlLang}"`);
}

const robotsBodyPath = path.join(app, 'robots.txt.body');
assert.ok(existsSync(robotsBodyPath), 'robots.txt.body missing from build');
const robotsTxt = readFileSync(robotsBodyPath, 'utf8');
assert.ok(!robotsTxt.includes('Disallow: /_next/'), 'robots.txt must not block /_next/');
assert.ok(!/^Content-Signal:/m.test(robotsTxt), 'robots.txt must not include Content-Signal directives that Bing flags as errors');
assert.ok(!/^Host:/m.test(robotsTxt), 'robots.txt must not include Host, which Bing flags as an error');
assert.ok(/User-Agent: GPTBot\nAllow: \//.test(robotsTxt), 'robots.txt must allow GPTBot');
assert.ok(!/User-Agent: GPTBot\nDisallow: \//.test(robotsTxt), 'robots.txt must not block GPTBot');

const openApiBodyPath = path.join(app, 'openapi.json.body');
assert.ok(existsSync(openApiBodyPath), 'openapi.json.body missing from build');
assert.equal(JSON.parse(readFileSync(openApiBodyPath, 'utf8')).openapi, '3.1.0', 'Invalid openapi.json');

let alternates = 0;
for (const [route, page] of pages) {
  for (const link of page.languages) {
    const target = pages.get(new URL(link.href).pathname);
    assert.ok(target, `${route}: missing hreflang target ${link.href}`);
    assert.ok(!target.noindex, `${route}: noindexed hreflang target ${link.href}`);
    assert.equal(target.canonical, link.href, `${route}: noncanonical hreflang target`);
    assert.ok(target.languages.some((back) => back.href === page.canonical), `${route}: missing reciprocal hreflang from ${link.href}`);
    alternates++;
  }
}

// During the review freeze, translated pages still need their own metadata.
const english = pages.get('/tools/compress-pdf');
const german = pages.get('/de/tools/compress-pdf');
assert.ok(english && german, 'Expected English and translated compressor pages');
assert.equal(german.canonical, 'https://www.pdfpixels.com/de/tools/compress-pdf');
if (german.noindex) {
  assert.equal(english.languages.length, 0, 'Review mode must omit translated hreflang');
  assert.equal(german.languages.length, 0, 'Review mode must omit translated hreflang');
  assert.equal(pages.get('/')?.languages.length, 0, 'Review mode must omit geo hreflang');
}

// Verify representative pages emit valid parseable JSON-LD blocks
const REPRESENTATIVE_JSONLD_ROUTES = [
  '/',
  '/tools/compress-pdf',
  '/blog/compress-pdf-to-100kb-online-free',
  '/research/pdf-size-limits-2026',
  '/research/compression-benchmark-2026',
  '/compare/pdfpixels-vs-ilovepdf-compress-pdf',
  '/templates/blank-invoice-template',
  '/us',
  '/de',
];
const ARTICLE_TYPES = ['Article', 'BlogPosting', 'ScholarlyArticle'];
for (const route of REPRESENTATIVE_JSONLD_ROUTES) {
  const page = pages.get(route);
  assert.ok(page, `Representative route missing from build: ${route}`);
  assert.ok(page.jsonLd.scriptCount > 0, `Representative route missing JSON-LD scripts: ${route}`);
  assert.ok(page.jsonLd.nodes.length > 0, `Representative route has zero JSON-LD nodes: ${route}`);
}
for (const articleRoute of [
  '/blog/compress-pdf-to-100kb-online-free',
  '/research/pdf-size-limits-2026',
  '/research/compression-benchmark-2026',
  '/compare/pdfpixels-vs-ilovepdf-compress-pdf',
  '/templates/blank-invoice-template',
]) {
  const page = pages.get(articleRoute);
  assert.ok(
    page.jsonLd.nodes.some((node) => hasSchemaType(node, ARTICLE_TYPES)),
    `Representative article route missing Article/BlogPosting/ScholarlyArticle JSON-LD node: ${articleRoute}`,
  );
}

// Verify all Article/BlogPosting/ScholarlyArticle nodes on /blog/*, /research/*, /templates/* include image and dateModified
let verifiedArticleNodes = 0;
for (const [route, page] of pages) {
  if (route.startsWith('/embed/')) {
    assert.ok(!page.hasAdMarkup, `${route}: /embed/* route must never render ad markup`);
  }
  if (route.startsWith('/blog/') || route.startsWith('/research/') || route.startsWith('/templates/')) {
    for (const node of page.jsonLd.nodes) {
      if (hasSchemaType(node, ARTICLE_TYPES)) {
        assert.ok(hasValidSchemaImage(node.image), `${route}: ${JSON.stringify(node['@type'])} JSON-LD node missing image`);
        assert.ok(
          typeof node.dateModified === 'string' && !Number.isNaN(new Date(node.dateModified).getTime()),
          `${route}: ${JSON.stringify(node['@type'])} JSON-LD node missing valid dateModified`,
        );
        verifiedArticleNodes++;
      }
    }
  }
}
assert.ok(verifiedArticleNodes > 0, 'Expected at least one Article/BlogPosting/ScholarlyArticle JSON-LD node in /blog/*, /research/*, /templates/*');

console.log(`SEO passed: ${urls.length} sitemap URLs, ${pages.size} rendered pages, ${alternates} hreflang links, ${verifiedArticleNodes} article JSON-LD nodes.`);
