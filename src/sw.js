/* Offline support. The newest page is used when there is a connection, and the saved copy when there isn't. */
const CACHE = 'tractor-coach-__VERSION__', FILES = ['./', 'manifest.webmanifest', 'tractor-180.png', 'tractor-192.png', 'tractor-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('tractor-coach-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); } return res; }).catch(() => caches.match('./')));
  } else e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
