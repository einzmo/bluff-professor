// Bluff Professor service worker: installable, and plays offline once the game has been opened.
const CACHE = 'bluff-professor-v1';
const CORE = ['./', 'index.html', 'three.min.js', 'claims.json', 'voice/manifest.json', 'favicon.svg', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  // voice clips and the 3D library never change under the same name: cache first
  if (/\/voice\/[0-9a-f]+\.mp3$/.test(url.pathname) || url.pathname.endsWith('three.min.js')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; })));
    return;
  }
  // everything else: fresh from the network, cached copy when offline
  e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))));
});
