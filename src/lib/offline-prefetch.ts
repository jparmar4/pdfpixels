import type { OfflineDep } from '@/lib/offline-tools';

/** Must match STATIC_CACHE in public/sw.js. */
const STATIC_CACHE = 'pdfpixels-static-v3';
// Keep the .js extension: the production host serves .mjs as text/plain,
// which browsers refuse to run as a module worker.
const PDF_WORKER = '/pdf.worker.min.js';
const STANDARD_FONTS = ['LiberationSans-Regular.ttf', 'LiberationSans-Bold.ttf', 'FoxitFixed.pfb', 'FoxitSerif.pfb', 'FoxitSymbol.pfb'];
const JP_CMAPS = ['UniJIS-UCS2-H', 'UniJIS-UTF16-H', '90ms-RKSJ-H', 'Adobe-Japan1-UCS2'];

/** Puts an asset in the cache the service worker serves from. */
async function cacheAssets(urls: string[]) {
  if (typeof caches === 'undefined' || !navigator.serviceWorker?.controller) return;
  const cache = await caches.open(STATIC_CACHE);
  for (const url of urls) {
    if (await cache.match(url)) continue;
    await cache.add(url).catch(() => undefined);
  }
}

async function warmPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  const res = await fetch(PDF_WORKER);
  if (!res.ok) throw new Error('pdf.js worker unavailable');
  const blobUrl = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'text/javascript' }));
  let src = PDF_WORKER;
  // Callers reset workerSrc before each use, so answer from memory while offline.
  Object.defineProperty(pdfjs.GlobalWorkerOptions, 'workerSrc', {
    configurable: true,
    get: () => (navigator.onLine || src !== PDF_WORKER ? src : blobUrl),
    set: (value: string) => { src = value; },
  });
}

/**
 * Code only. Fonts for non-Latin scripts and fontkit are large and rarely
 * needed, so they load on demand.
 */
const LOADERS: Record<OfflineDep, () => Promise<unknown>> = {
  pdfLib: () => import('pdf-lib'),
  pdfOps: () => import('@/lib/client-pdf-ops'),
  pdfText: () => import('@/lib/pdf-unicode-text'),
  pdfLayout: () => Promise.all([import('@/lib/pdf-page-rotation'), import('@/lib/pdf-place-page'), import('@/lib/pdf-flatten')]),
  pdfjs: warmPdfJs,
  clientText: () => import('@/lib/client-pdf-text'),
  redact: () => import('@/lib/client-pdf-redact'),
  audit: () => import('@/lib/audit-trail-pdf'),
  zip: () => import('jszip'),
  enhance: () => import('@/lib/pdf-enhance-client'),
  imageMeta: () => import('@/lib/image-metadata'),
  sample: () => import('@/lib/sample-files'),
};

/** Larger assets, fetched only after the visitor has chosen a file. */
const EXTRAS: Partial<Record<OfflineDep, () => Promise<unknown>>> = {
  pdfjs: () => cacheAssets([
    ...STANDARD_FONTS.map((f) => `/pdfjs/standard_fonts/${f}`),
    ...(/^ja\b/i.test(document.documentElement.lang || navigator.language) ? JP_CMAPS.map((c) => `/pdfjs/cmaps/${c}.bcmap`) : []),
  ]),
  enhance: () => cacheAssets(['openjpeg', 'jbig2', 'qcms_bg'].map((w) => `/pdfjs/wasm/${w}.wasm`)),
};

const started = new Map<string, Promise<unknown>>();

function once(key: string, load: () => Promise<unknown>) {
  let job = started.get(key);
  if (!job) {
    job = load().catch((error) => {
      started.delete(key);
      throw error;
    });
    started.set(key, job);
  }
  return job;
}

export type PrefetchStage = 'idle' | 'engaged' | 'file';

/** About 400 KB compressed, so it waits until the visitor engages. */
const ENGAGED_ONLY = new Set<OfflineDep>(['pdfjs']);

export async function prefetchOfflineDeps(deps: OfflineDep[], stage: PrefetchStage) {
  const unique = [...new Set(deps)].filter((dep) => stage !== 'idle' || !ENGAGED_ONLY.has(dep));
  await Promise.allSettled(unique.map((dep) => once(dep, LOADERS[dep])));
  if (stage !== 'file') return;
  await Promise.allSettled(unique.map((dep) => {
    const extra = EXTRAS[dep];
    return extra && once(`${dep}:extra`, extra);
  }));
}
