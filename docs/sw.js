const CACHE_NAME = 'opap-store-v26';
const APPS = ['musicop','videoop','galleryop','pdfop','markop','fileop','agentop','cutop','dailyop','translatop','alarmop','systemop','cleanop','calendarop','darsop','aluop','warch'];
const APP_SHELL = [
  './','./index.html','./styles.css','./app.js','./manifest.webmanifest','./v2/catalog.json','./latest.json',
  './fonts/readex-pro-variable.woff2','./icons/store.svg','./icons/icon-192.png','./icons/icon-maskable-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png',
  ...APPS.map((k) => `./icons/${k}.svg`)
];
const cleanKey = (req) => { const u = new URL(typeof req === 'string' ? req : req.url); u.search = ''; u.hash = ''; return u.toString(); };

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(APP_SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const u = new URL(request.url);
  if (u.origin !== self.location.origin) return;
  const key = cleanKey(request);
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => { if (r && r.status === 200) { const cl = r.clone(); caches.open(CACHE_NAME).then((c) => c.put('./index.html', cl)); } return r; }).catch(() => caches.match('./index.html', { ignoreSearch: true })));
    return;
  }
  if (/\/(v2\/catalog\.json|latest\.json|app\.js|styles\.css|manifest\.webmanifest)$/.test(u.pathname)) {
    e.respondWith(fetch(request).then((r) => { if (r && r.status === 200) { const cl = r.clone(); caches.open(CACHE_NAME).then((c) => c.put(key, cl)); } return r; }).catch(() => caches.match(key, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(key, { ignoreSearch: true }).then((c) => c || fetch(request).then((r) => { if (r && r.status === 200) { const cl = r.clone(); caches.open(CACHE_NAME).then((ca) => ca.put(key, cl)); } return r; })));
});
