const CACHE = 'oikos-pwa-v5';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './oikos-mark.svg'];

// One-time migration: the previous OIKOS worker had no update prompt.
// Activate this release once so the updater can take over. All later
// releases remain waiting until the user chooses "Update now".
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const previousCaches = await caches.keys();
    const legacyOikosCache = previousCaches.includes('oikos-pwa-v1');
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    if (legacyOikosCache) await self.skipWaiting();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'OIKOS_SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith('earnings-dashboard-') || key.startsWith('oikos-pwa-')) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request);
    if (cached) return cached;

    try {
      const response = await fetch(event.request);
      if (response && response.status === 200) await cache.put(event.request, response.clone());
      return response;
    } catch (error) {
      if (event.request.mode === 'navigate') {
        return (await cache.match('./index.html')) || Response.error();
      }
      throw error;
    }
  })());
});
