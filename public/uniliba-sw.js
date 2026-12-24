/**
 * UniLiba service worker — scoped to this app only.
 * Cache names prefixed with `uniliba-` and never touch other origins' data.
 *
 * Strategy:
 * - App shell + static assets: cache-first, updated in the background on new
 *   installs (safe version updates via activate cleanup of old uniliba-* caches).
 * - Lazy reader chunks: cached at runtime (stale-while-revalidate) so offline
 *   reading works after the first online visit.
 * - API/catalogue requests are NOT cached (offline search limitations are
 *   communicated in the UI, not hidden).
 */

const CACHE_NAME = 'uniliba-static-v2';
const RUNTIME_CACHE = 'uniliba-runtime-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(['/', '/index.html']).catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('uniliba-') && k !== CACHE_NAME && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Scope: only handle same-origin requests. Cross-origin provider/catalogue
  // traffic (Gutendex, Open Library, gutenberg.org) passes straight through.
  if (url.origin !== self.location.origin) return;

  // Never cache catalogue API calls or downloaded book blobs.
  if (url.pathname.startsWith('/api/') || url.pathname.includes('blob:')) return;

  // Static assets (lazy reader chunks included): stale-while-revalidate.
  const isAsset =
    url.pathname.startsWith('/assets/') || /\.(js|mjs|css|woff2?|png|jpg|svg|ico|map)$/.test(url.pathname);

  if (isAsset || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req, { ignoreSearch: url.pathname === '/' || url.pathname === '/index.html' });
        const fetchAndCache = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => null);

        // Stale-while-revalidate: serve cached copy if present, but always
        // refresh the cache in the background so updates apply on next load.
        if (cached) {
          event.waitUntil(fetchAndCache);
          return cached;
        }
        const fresh = await fetchAndCache;
        if (fresh) return fresh;
        // Offline and nothing cached: SPA navigation falls back to shell if we have it.
        const shell = await cache.match('/index.html');
        return (
          shell ||
          new Response('Offline and not yet cached. Reconnect once to enable offline mode.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain' },
          })
        );
      }),
    );
  }
});
