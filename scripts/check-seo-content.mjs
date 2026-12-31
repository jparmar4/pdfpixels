// SEO consistency checks that run without a production build: npm run test:seo-content
import { registerHooks } from 'node:module';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..');
registerHooks({
  resolve(specifier, context, next) {
    let target;
    if (specifier.startsWith('@/')) target = path.join(root, 'src', specifier.slice(2));
    else if (specifier.startsWith('.') && /\.tsx?$/.test(context.parentURL || '')) target = fileURLToPath(new URL(specifier, context.parentURL));
    if (target) {
      for (const ext of ['', '.ts', '.tsx', '/index.ts']) {
        if (/\.(tsx?|js)$/.test(target + ext) && existsSync(target + ext)) return { url: pathToFileURL(target + ext).href, shortCircuit: true };
      }
    }
    if (specifier === 'next/server') return next('next/server.js', context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('file://') && /\.tsx?$/.test(url) && !url.includes('node_modules')) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
      });
      return { format: 'module', shortCircuit: true, source: outputText };
    }
    return next(url, context);
  },
});
const load = (file) => import(pathToFileURL(path.join(root, file)).href);

const { buildSerpTitle, ensureMetaDescription } = await load('src/lib/seo.ts');
const { buildLocalizedMetaDescription, repeatedMetaTopics } = await load('src/lib/meta-description-i18n.ts');
const { buildExamSeo } = await load('src/lib/exam-seo.ts');
const { buildToolSeoMetadata } = await load('src/lib/tool-seo.ts');
const localized = await load('src/lib/localized-tools.ts');
const { INDIAN_EXAM_PRESETS } = await load('src/lib/indian-exams-data.ts');
const { allTools, getToolBySlug } = await load('src/lib/tools-data.ts');
const { toolContentMap } = await load('src/lib/tool-content-data.ts');
const { useCasePages } = await load('src/lib/use-cases.ts');
const { glossaryTerms } = await load('src/lib/glossary.ts');
const blog = await load('src/config/blog.ts');
const { CONSOLIDATED_PAGES, NOINDEX_PAGES } = await load('src/lib/consolidated-pages.ts');
const { getAllInternalLinks } = await load('src/lib/internal-links.ts');
const { getVerifiedFactPaths, getVerifiedFacts } = await load('src/lib/verified-facts.ts');
const { buildLlmsTxt, buildLlmsFullTxt } = await load('src/lib/llms-content.ts');
const { default: sitemap } = await load('src/app/sitemap.ts');
const { GET: robots } = await load('src/app/robots.txt/route.ts');
const { default: nextConfig } = await load('next.config.ts');

const assertLength = (label, d) => assert.ok(d.length >= 150 && d.length <= 160, `${label}: description is ${d.length} chars: ${d}`);
const titles = new Map();
const assertTitle = (label, raw) => {
  const built = buildSerpTitle(raw);
  const title = typeof built === 'string' ? `${built} | PdfPixels` : built.absolute;
  assert.ok(!titles.has(title), `Duplicate title "${title}" on ${label} and ${titles.get(title)}`);
  titles.set(title, label);
};

// 1. Meta descriptions
let checked = 0;
for (const locale of localized.LOCALIZED_LOCALES) {
  for (const slug of localized.LOCALIZED_TOOL_SLUGS) {
    const copy = localized.getLocalizedTool(locale, slug);
    const d = buildLocalizedMetaDescription(locale, copy.description, [copy.intro]);
    assertLength(`${locale}/${slug}`, d);
    assert.deepEqual(repeatedMetaTopics(locale, d), [], `${locale}/${slug} repeats a claim: ${d}`);
    checked++;
  }
}
for (const exam of INDIAN_EXAM_PRESETS) {
  const { title, description } = buildExamSeo(exam);
  assertLength(exam.slug, description);
  assertTitle(exam.slug, title);
  if (!exam.photoSpec.noUpload) assert.ok(description.includes(`${exam.photoSpec.maxKb} KB`), `${exam.slug} states the photo limit`);
  else assert.ok(exam.sources?.length && exam.signatureSpec, `${exam.slug}: live or print-only photos need a source`);
  if (exam.signatureSpec) assert.ok(description.includes(`${exam.signatureSpec.maxKb} KB`), `${exam.slug} states the signature limit`);
  for (const spec of [exam.photoSpec, exam.signatureSpec].filter(Boolean)) {
    assert.ok(spec.minKb >= 0 && spec.minKb < spec.maxKb, `${exam.slug} has a valid KB range`);
    // Pixel and cm sizes must describe the same shape unless the page shows pixels only.
    if (spec.widthPx && spec.heightPx && !spec.sizeBasis) {
      const drift = Math.abs(spec.widthPx / spec.heightPx / (spec.widthMm / spec.heightMm) - 1);
      assert.ok(drift <= 0.08, `${exam.slug}: pixel and cm sizes disagree`);
    }
  }
  assert.ok(exam.photoSpec.recommendedKb >= exam.photoSpec.minKb && exam.photoSpec.recommendedKb <= exam.photoSpec.maxKb, `${exam.slug} target is in range`);
  for (const source of exam.sources ?? []) assert.ok(source.url.startsWith('https://'), `${exam.slug} source uses https`);
  checked++;
}
for (const tool of allTools) {
  const { title, description } = buildToolSeoMetadata(tool, toolContentMap[tool.slug]?.supportedFormats);
  assertLength(tool.slug, description);
  assertTitle(tool.slug, title);
  checked++;
}
for (const uc of useCasePages) {
  assertLength(uc.slug, ensureMetaDescription(uc.description, 'Free private browser workflow on PdfPixels.'));
  assertTitle(uc.slug, uc.title);
  checked++;
}
const posts = blog.getAllBlogPosts();
for (const post of posts) {
  assertLength(post.slug, ensureMetaDescription(post.metaDescription, 'Step-by-step free workflow, tips, and privacy guide on PdfPixels.'));
  assertTitle(post.slug, post.seoTitle ?? post.title);
  assert.doesNotMatch(post.content, /\(AEO|GEO notes/, `${post.slug} exposes internal SEO labels`);
  checked++;
}

// 2. Sitemap and consolidation
const entries = sitemap();
const paths = new Set(entries.map((e) => new URL(e.url).pathname));
assert.equal(paths.size, entries.length, 'Duplicate sitemap URLs');
const tomorrow = Date.now() + 36 * 3600 * 1000;
for (const e of entries) {
  const t = new Date(e.lastModified).getTime();
  assert.ok(Number.isFinite(t) && t <= tomorrow, `${e.url} has an invalid or future lastmod`);
}
const redirects = await nextConfig.redirects();
const redirectMap = new Map(redirects.filter((r) => !r.has).map((r) => [r.source, r]));
for (const [from, to] of Object.entries(CONSOLIDATED_PAGES)) {
  const r = redirectMap.get(from);
  assert.ok(r, `next.config.ts is missing a redirect for ${from}`);
  assert.equal(r.destination, to, `${from} redirect target`);
  assert.equal(r.statusCode, 301, `${from} should be a 301`);
  assert.ok(!paths.has(from), `${from} is redirected but still in the sitemap`);
  assert.ok(paths.has(to), `${from} redirects to ${to}, which is not in the sitemap`);
}
for (const r of redirects) {
  if (r.has || r.source.includes(':')) continue;
  assert.ok(!paths.has(r.source), `Sitemap lists redirected URL ${r.source}`);
  assert.ok(!CONSOLIDATED_PAGES[r.destination], `${r.source} chains through ${r.destination}`);
  if (CONSOLIDATED_PAGES[r.source]) assert.ok(!redirectMap.has(r.destination), `${r.source} starts a redirect chain`);
}
for (const slug of blog.consolidatedBlogSlugs) assert.ok(redirectMap.has(`/blog/${slug}`), `No redirect for consolidated post ${slug}`);

// 3. Internal links
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const livePostContent = posts.map((p) => p.content).join('\n');
const sources = walk(path.join(root, 'src')).filter((f) => /\.tsx?$/.test(f) && !/consolidated-pages|config[\\/]blog/.test(f));
const haystacks = [['blog content', livePostContent], ...sources.map((f) => [path.relative(root, f), readFileSync(f, 'utf8')])];
for (const from of Object.keys(CONSOLIDATED_PAGES)) {
  const re = new RegExp(`${from}(?![\\w-])`);
  for (const [name, text] of haystacks) assert.ok(!re.test(text), `${name} links to redirected ${from}`);
}
const guides = readFileSync(path.join(root, 'src/components/home/workflow-guides.tsx'), 'utf8');
for (const [, slug] of guides.matchAll(/slug: '([^']+)'/g)) assert.ok(paths.has(`/use-cases/${slug}`), `Homepage guide ${slug} is missing`);
for (const [slug, links] of getAllInternalLinks()) {
  assert.ok(getToolBySlug(slug), `internal-links source ${slug} is not a tool`);
  for (const link of links) {
    assert.ok(paths.has(link.href), `${slug} links to unknown ${link.href}`);
    assert.notEqual(link.href, `/tools/${slug}`, `${slug} links to itself`);
  }
}
for (const term of glossaryTerms) {
  for (const slug of term.relatedTools) {
    assert.ok(getToolBySlug(slug), `glossary ${term.slug} links to unknown tool ${slug}`);
  }
}

for (const p of NOINDEX_PAGES) assert.ok(!paths.has(p), `${p} is noindexed but in the sitemap`);
for (const p of getVerifiedFactPaths()) {
  assert.ok(paths.has(p), `Verified facts attached to unknown page ${p}`);
  for (const s of getVerifiedFacts(p).sources) assert.match(s.url, /^https:\/\//);
}

// 4. Discovery files
const robotsTxt = await (await robots()).text();
assert.match(robotsTxt, /Sitemap: https:\/\/www\.pdfpixels\.com\/sitemap\.xml/);
assert.doesNotMatch(robotsTxt, /^Disallow: \/\s*$/m);
for (const [name, text] of [['llms.txt', buildLlmsTxt()], ['llms-full.txt', buildLlmsFullTxt()]]) {
  for (const [, p] of text.matchAll(/https:\/\/www\.pdfpixels\.com(\/(?:tools|use-cases|blog|compare|glossary|workflows|templates)\/[\w-]+)(?=[)\s])/g)) {
    assert.ok(paths.has(p) || NOINDEX_PAGES.has(p), `${name} links to ${p}, which is not in the sitemap`);
  }
}
const key = readFileSync(path.join(root, 'scripts/submit-indexnow.mjs'), 'utf8').match(/DEFAULT_INDEXNOW_KEY = '(\w+)'/)[1];
assert.equal(readFileSync(path.join(root, 'public', `${key}.txt`), 'utf8').trim(), key, 'IndexNow key file matches');

console.log(`SEO content checks passed: ${checked} descriptions, ${entries.length} sitemap URLs, ${Object.keys(CONSOLIDATED_PAGES).length} consolidated redirects.`);
