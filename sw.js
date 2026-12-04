const CACHE = 'tagasubaybay-1.2.3-1cd340b9c4de';
const FILES = ['./', './index.html', './style.css', './theme.css', './app.js', './core.js', './data.js', './reports.js', './vendor/pdfmake.min.js', './vendor/vfs_fonts.js', './vendor/docx.js', './vendor/exceljs.min.js', './manifest.webmanifest', './assets/icon.svg', './assets/reading-garden.svg', './assets/book-crest.webp', './assets/reading-courtyard.webp', './assets/school-courtyard.webp', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable.png', './version.json'];
self.addEventListener('install', event => {
  // An installed copy may still have fresh HTTP cache entries for the previous release.
  const requests = FILES.map(file => {
    const url = new URL(file, self.registration.scope);
    url.searchParams.set('build', CACHE);
    return new Request(url, { cache: 'reload' });
  });
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)));
});
// Wait for a deliberate update action. An open assessment must not reload.
self.addEventListener('message', event => { if (event.data === 'ACTIVATE_UPDATE') self.skipWaiting(); });
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tagasubaybay-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request, { ignoreSearch: true })).then(hit => hit || fetch(event.request)));
});
