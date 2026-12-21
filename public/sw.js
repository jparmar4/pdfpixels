// PdfPixels Offline & Asset Service Worker (Chunk-safe Network-First HTML)
const STATIC_CACHE = 'pdfpixels-static-v3';
const PRECACHE_URLS = [
  '/icon-192.png',
  '/icon-512.png',
  '/logo.svg',
  '/pdf.worker.min.mjs',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE)
          .map((oldKey) => caches.delete(oldKey)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Immutable Next.js build chunks & vendored pdf.js assets: Cache-First
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/pdfjs/') ||
    url.pathname === '/pdf.worker.min.mjs'
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const fresh = await fetch(req);
        if (fresh.ok) {
          cache.put(req, fresh.clone()).catch(() => undefined);
        }
        return fresh;
      }),
    );
    return;
  }

  // HTML navigations: Always Network-First (bypass stale HTTP cache) to avoid
  // mismatched webpack chunk manifests after deployments.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((fresh) => {
          if (fresh.ok) {
            const copy = fresh.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put(req, copy))
              .catch(() => undefined);
          }
          return fresh;
        })
        .catch(async () => {
          const cache = await caches.open(STATIC_CACHE);
          return (await cache.match(req)) || (await cache.match('/')) || Response.error();
        }),
    );
  }
});
