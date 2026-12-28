const V = 'narz-v5', FILES = ['./', 'index.html', 'logic.js', 'zest.js', 'dysk.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'skrypt-google.txt'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('narz-v') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin !== location.origin || r.method !== 'GET') return;
  const k = r.mode === 'navigate' ? './' : r;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok) { const y = x.clone(); caches.open(V).then(c => c.put(k, y)); } return x; }).catch(() => caches.open(V).then(c => c.match(k))));
});
