/* Offline support. The newest page is used when it arrives quickly. On a slow or missing connection, the saved copy opens instead. */
const CACHE = 'tractor-coach-__VERSION__',
  FILES = ['./', 'manifest.webmanifest', 'tractor-180.png', 'tractor-192.png', 'tractor-512.png'],
  WAIT = 3000;
// 'reload' skips the browser's own cache, so a new version never saves an old page
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  )
);
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(l => Promise.all(l.filter(k => k.startsWith('tractor-coach-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
);
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode !== 'navigate') return e.respondWith(caches.match(r).then(m => m || fetch(r)));
  const live = fetch(r).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put('./', res.clone());
    return res;
  });
  e.waitUntil(live.catch(() => {}));
  e.respondWith(
    (async () => {
      const kept = await caches.match('./');
      if (!kept) return live;
      return Promise.race([
        live.then(
          res => (res.ok ? res : kept),
          () => kept
        ),
        new Promise(f => setTimeout(() => f(kept), WAIT))
      ]);
    })()
  );
});
