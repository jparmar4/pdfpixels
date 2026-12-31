#!/usr/bin/env node
/**
 * Submit updated sitemap URLs in batches to IndexNow (Bing, Yandex, ChatGPT Search).
 *
 * Usage:
 *   node scripts/submit-indexnow.mjs                 # submits URLs from the live sitemap
 *   node scripts/submit-indexnow.mjs --dry-run       # inspect batches without making HTTP requests
 *   node scripts/submit-indexnow.mjs --local         # use the local build's sitemap instead
 *   node scripts/submit-indexnow.mjs --redirects     # also submit consolidated URLs that now 301
 *   node scripts/submit-indexnow.mjs --since=2026-11-01
 *   node scripts/submit-indexnow.mjs --filter=/tools/,/blog/,/workflows,/benchmarks
 *   node scripts/submit-indexnow.mjs --batch-size=100
 */

import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SITE_URL = 'https://www.pdfpixels.com';
const DEFAULT_INDEXNOW_KEY = 'a3f81c6d9b2e47f5a0c4d8e6b1f3a7c9';
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const BING_FALLBACK_ENDPOINT = 'https://www.bing.com/indexnow';

function loadEnvFiles() {
  for (const filename of ['.env', '.env.local']) {
    const filePath = path.join(ROOT_DIR, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    live: true,
    redirects: false,
    writeKey: false,
    since: null,
    filters: [],
    batchSize: 100,
    endpoint: INDEXNOW_ENDPOINT,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--live') opts.live = true;
    else if (arg === '--local') opts.live = false;
    else if (arg === '--redirects') opts.redirects = true;
    else if (arg === '--write-key') opts.writeKey = true;
    else if (arg.startsWith('--since=')) opts.since = arg.slice('--since='.length).trim();
    else if (arg.startsWith('--filter=')) {
      opts.filters = arg
        .slice('--filter='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--batch-size=')) {
      const n = Number.parseInt(arg.slice('--batch-size='.length), 10);
      if (Number.isFinite(n) && n >= 1 && n <= 10000) {
        opts.batchSize = n;
      }
    } else if (arg.startsWith('--endpoint=')) {
      opts.endpoint = arg.slice('--endpoint='.length).trim();
    }
  }

  return opts;
}

function fetchText(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { timeout: 30000 }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} while fetching ${url}`));
          return;
        }
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve(body));
      })
      .on('error', reject);
  });
}

function postJson(url, payload, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const { hostname, pathname, search } = new URL(url);
    const req = https.request(
      {
        hostname,
        path: `${pathname}${search}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(data),
        },
        timeout: 30000,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        let responseBody = '';
        res.on('data', (chunk) => {
          if (responseBody.length < 2048) responseBody += chunk;
        });
        res.on('end', () => {
          if ([307, 308].includes(status) && location && redirectsLeft > 0) {
            resolve(postJson(new URL(location, url).toString(), payload, redirectsLeft - 1));
          } else {
            resolve({ status, location, body: responseBody.trim() });
          }
        });
      },
    );

    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error(`Timeout posting to ${url}`)));
    req.write(data);
    req.end();
  });
}

function parseSitemapEntries(xml) {
  const entries = [];
  const blockMatches = xml.matchAll(/<url>([\s\S]*?)<\/url>/g);
  for (const match of blockMatches) {
    const block = match[1];
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    if (!loc) continue;
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? null;
    entries.push({ loc, lastmod });
  }
  return entries;
}

async function readGeneratedSitemap(liveOnly, siteUrl) {
  const localPaths = [
    path.join(ROOT_DIR, '.next', 'server', 'app', 'sitemap.xml.body'),
    path.join(ROOT_DIR, 'public', 'sitemap.xml'),
  ];

  if (!liveOnly) {
    for (const candidate of localPaths) {
      if (fs.existsSync(candidate)) {
        return {
          source: path.relative(ROOT_DIR, candidate),
          xml: fs.readFileSync(candidate, 'utf8'),
        };
      }
    }
  }

  const remoteUrl = `${siteUrl}/sitemap.xml`;
  return {
    source: remoteUrl,
    xml: await fetchText(remoteUrl),
  };
}

function ensureVerificationFile(key, writeKey) {
  const publicDir = path.join(ROOT_DIR, 'public');
  const keyFilePath = path.join(publicDir, `${key}.txt`);
  if (!fs.existsSync(keyFilePath)) {
    if (!writeKey) {
      throw new Error(
        `Missing IndexNow verification file: public/${key}.txt. Pass --write-key or create it first.`,
      );
    }
    fs.writeFileSync(keyFilePath, `${key}\n`, 'utf8');
    console.log(`Created public/${key}.txt`);
    return;
  }

  const content = fs.readFileSync(keyFilePath, 'utf8').trim();
  if (content !== key) {
    if (!writeKey) {
      throw new Error(
        `IndexNow key mismatch in public/${key}.txt (found "${content}", expected "${key}").`,
      );
    }
    fs.writeFileSync(keyFilePath, `${key}\n`, 'utf8');
    console.log(`Updated public/${key}.txt`);
  }
}

async function submitBatchWithFallback(endpoint, payload) {
  const primary = await postJson(endpoint, payload);
  if (primary.status === 200 || primary.status === 202) {
    return { endpoint, ...primary };
  }

  // Some IndexNow routers 301-redirect batch POST requests; fall back cleanly to Bing's IndexNow endpoint when requested/needed
  if (
    endpoint === INDEXNOW_ENDPOINT &&
    [301, 302, 303, 405].includes(primary.status)
  ) {
    const fallback = await postJson(BING_FALLBACK_ENDPOINT, payload);
    return { endpoint: `${endpoint} -> ${BING_FALLBACK_ENDPOINT}`, ...fallback };
  }

  return { endpoint, ...primary };
}

async function main() {
  loadEnvFiles();
  const opts = parseArgs(process.argv.slice(2));

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const indexNowKey = (process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY).trim();

  if (!/^[a-zA-Z0-9-]{8,128}$/.test(indexNowKey)) {
    throw new Error('INDEXNOW_KEY must contain 8–128 alphanumeric or hyphen characters.');
  }

  ensureVerificationFile(indexNowKey, opts.writeKey);
  const keyLocation = `${siteUrl}/${indexNowKey}.txt`;
  const host = new URL(siteUrl).hostname;

  const { source, xml } = await readGeneratedSitemap(opts.live, siteUrl);
  let entries = parseSitemapEntries(xml);

  if (opts.since) {
    const sinceMs = Date.parse(opts.since);
    if (Number.isNaN(sinceMs)) {
      throw new Error(`Invalid --since date: "${opts.since}"`);
    }
    entries = entries.filter((entry) => {
      if (!entry.lastmod) return false;
      const modMs = Date.parse(entry.lastmod);
      return !Number.isNaN(modMs) && modMs >= sinceMs;
    });
  }

  if (opts.filters.length > 0) {
    entries = entries.filter((entry) => {
      const pathname = new URL(entry.loc).pathname;
      return opts.filters.some((prefix) => pathname.startsWith(prefix));
    });
  }

  // Redirected URLs leave the sitemap, so they have to be announced explicitly.
  const redirected = opts.redirects
    ? [...fs.readFileSync(path.join(ROOT_DIR, 'src', 'lib', 'consolidated-pages.ts'), 'utf8').matchAll(/^\s*'(\/[^']+)':/gm)].map((m) => siteUrl + m[1])
    : [];
  const urls = Array.from(new Set([...entries.map((e) => e.loc), ...redirected])).filter(
    (url) => new URL(url).hostname === host,
  );
  console.log(`IndexNow sitemap source: ${source}`);
  console.log(`Host: ${host} | Key file: ${keyLocation}`);
  console.log(`URLs queued for submission: ${urls.length} (batch size: ${opts.batchSize})\n`);

  if (urls.length === 0) {
    console.log('No URLs matched the selected filters. Nothing submitted.');
    return;
  }

  if (!opts.dryRun) {
    const liveKey = (await fetchText(keyLocation)).trim();
    if (liveKey !== indexNowKey) throw new Error(`Live IndexNow key file does not match: ${keyLocation}`);
  }

  const totalBatches = Math.ceil(urls.length / opts.batchSize);
  let submitted = 0;
  let failed = 0;

  for (let i = 0; i < urls.length; i += opts.batchSize) {
    const batchNumber = Math.floor(i / opts.batchSize) + 1;
    const urlList = urls.slice(i, i + opts.batchSize);
    const payload = {
      host,
      key: indexNowKey,
      keyLocation,
      urlList,
    };

    if (opts.dryRun) {
      submitted += urlList.length;
      console.log(
        `[DRY RUN] Batch ${batchNumber}/${totalBatches}: ${urlList.length} URLs -> ${opts.endpoint} (first: ${urlList[0]})`,
      );
      continue;
    }

    try {
      const res = await submitBatchWithFallback(opts.endpoint, payload);
      if (res.status === 200 || res.status === 202) {
        submitted += urlList.length;
        console.log(
          `✅ Batch ${batchNumber}/${totalBatches}: submitted ${urlList.length} URLs via ${res.endpoint} (HTTP ${res.status})`,
        );
      } else {
        failed += urlList.length;
        console.error(
          `❌ Batch ${batchNumber}/${totalBatches}: HTTP ${res.status} via ${res.endpoint}${res.body ? ` — ${res.body}` : ''}`,
        );
      }
    } catch (err) {
      failed += urlList.length;
      console.error(
        `❌ Batch ${batchNumber}/${totalBatches}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  console.log(`\nSummary: ${submitted} processed, ${failed} failed.`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`❌ ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
