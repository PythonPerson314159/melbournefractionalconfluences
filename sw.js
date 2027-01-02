const CACHE_NAME = 'fraccon-cache-v2';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/ModesticSans-Bold.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(FILES_TO_CACHE.map(
        (url) => new Request(url, { cache: 'reload' })
      ))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n !== CACHE_NAME)
             .map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Pages: network first, saved copy if offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((c) => c.put(req, copy))
            );
          }
          return res;
        })
        .catch(() => caches.match(req)
          .then((r) => r || caches.match('/index.html')))
    );
    return;
  }

  // Everything else: saved copy first
  event.respondWith(
    caches.match(req).then((r) => r || fetch(req))
  );
});
