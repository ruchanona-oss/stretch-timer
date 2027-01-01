// Serve from cache so the app opens offline; refresh the cache in the background for next launch.
const CACHE = 'stretch-timer-v11';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('stretch-timer-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) return cache.put(e.request, res.clone()).then(() => res);
      return res;
    });
    if (!cached) return fresh;
    if (e.request.mode === 'navigate') {
      try { const response = await fresh; return response.ok ? response : cached; }
      catch { return cached; }
    }
    e.waitUntil(fresh.catch(() => {}));
    return cached;
  }));
});
