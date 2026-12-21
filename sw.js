// RIKO offline helper: keeps a copy of the app on the device so it opens with no connection.
// When you upload a new version of RIKO, change VERSION so devices fetch the update.
const VERSION = 'rico-v111';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'MartianMono-Latin.woff2', 'MartianMono-LatinExt.woff2',
  'icon-180-v2.png', 'icon-192-v2.png', 'icon-512-v2.png', 'icon-1024-v2.png', 'icon-maskable-512-v2.png', 'favicon-32-v2.png', 'p6bank.js', 'guard.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Pages: try the network first so updates arrive, fall back to the saved copy offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  // Everything else: use the saved copy, refresh it in the background when online.
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
