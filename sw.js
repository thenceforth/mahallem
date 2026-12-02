/* Mahallem service worker — uygulama kabuğunu önbelleğe alır.
   Sürüm her yayında artırılır; eski önbellekler activate'te silinir. */
var CACHE = 'mahallem-v81';
var CORE = [
  './', 'index.html', 'manifest.webmanifest',
  'styles.css?v=81', 'sites.js?v=81', 'app.js?v=81', 'data.js?v=81', 'kaynaklar.js?v=81', 'vendor/qrcode.js?v=81',
  'favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'og.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
      return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* canlı eczane API'si önbelleğe alınmaz */

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
      return r;
    }).catch(function () { return caches.match('index.html'); }));
    return;
  }

  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return r;
    });
  }));
});
