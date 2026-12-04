const CACHE = 'tagasubaybay-1.2.3-9136a6032da9';
const FILES = ['./', './index.html', './style.css', './theme.css', './app.js', './core.js', './data.js', './reports.js', './vendor/pdfmake.min.js', './vendor/vfs_fonts.js', './vendor/docx.js', './vendor/exceljs.min.js', './manifest.webmanifest', './assets/icon.svg', './assets/reading-garden.svg', './assets/book-crest.webp', './assets/reading-courtyard.webp', './assets/school-courtyard.webp', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable.png', './version.json'];
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))); });
// Wait for a deliberate update action. An open assessment must not reload.
self.addEventListener('message', event => { if (event.data === 'ACTIVATE_UPDATE') self.skipWaiting(); });
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tagasubaybay-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then(hit => hit || fetch(event.request)));
});
