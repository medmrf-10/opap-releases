const CACHE_NAME = 'opap-store-v19';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css?v=19',
  './app.js?v=19',
  './manifest.webmanifest',
  './latest.json',
  './fonts/readex-pro-variable.woff2',
  './icons/store.svg',
  './icons/icon-192.png',
  './icons/icon-maskable-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/musicop.svg',
  './icons/videoop.svg',
  './icons/galleryop.svg',
  './icons/pdfop.svg',
  './icons/markop.svg',
  './icons/fileop.svg',
  './icons/agentop.svg',
  './icons/cutop.svg',
  './icons/dailyop.svg',
  './icons/translatop.svg',
  './icons/alarmop.svg',
  './icons/systemop.svg',
  './icons/cleanop.svg',
  './icons/calendarop.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Network-first for dynamic catalog and core UI assets
  if (
    url.hostname === 'api.github.com' ||
    url.pathname.endsWith('/latest.json') ||
    url.pathname.endsWith('/releases.json') ||
    url.pathname.endsWith('/app.js') ||
    url.pathname.endsWith('/styles.css') ||
    url.pathname.endsWith('/manifest.webmanifest') ||
    url.pathname.endsWith('.svg')
  ) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
