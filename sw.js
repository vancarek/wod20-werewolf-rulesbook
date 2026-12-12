/* Service worker: strona działa offline po pierwszym otwarciu.
   Po każdej zmianie strony podbij V tutaj ORAZ "?v=" przy style.css
   i app.js w index.html (ta sama liczba), żeby telefony pobrały nową wersję. */
const V = '7';
const VERSION = 'w20-v' + V;
const PAGE = 'index.html';
const ASSETS = [
  PAGE,
  'css/style.css?v=' + V,
  'js/app.js?v=' + V,
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

// cache: 'reload' – pobierz z sieci z pominięciem pamięci podręcznej
// przeglądarki (GitHub Pages trzyma pliki 10 min), inaczej do nowej
// wersji mogłyby trafić stare pliki.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !isFont) return;

  // Strona: najpierw sieć (zawsze aktualna treść), z pamięci tylko offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(PAGE, copy));
          }
          return res;
        })
        .catch(() => caches.open(VERSION).then((c) => c.match(PAGE)))
    );
    return;
  }

  // Pliki z numerem wersji (?v=) i reszta: najpierw pamięć, w tle odświeżenie.
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
