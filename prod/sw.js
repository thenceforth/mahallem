/* Mahallemiz — uygulama kabuğu önbelleği */
const CACHE = 'mahallemiz-shell-v82';
const SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
'/theme-init.js', '/app-events.js', '/app-complaints.js', '/app-jobs.js', '/app-business.js', '/app-ops.js', '/app-bizops.js', '/app-sitefinance.js', '/app-sitepanel.js', '/app-institution.js', '/app-profile.js', '/app-messages.js', '/app-auth.js', '/app-feed.js', '/app-bizsite.js', '/app-applies.js', '/app-bizlist.js', '/app-account.js', '/app-dm.js', '/app-team.js', '/app-tips.js', '/app-siteexport.js', '/app-postx.js',
  '/diag.js',
  '/config.js',
  '/qr.js',
  '/manifest.json',
  '/icons/icon-192.png?v=3',
  '/icons/icon-512.png?v=3',
  '/icons/icon-maskable-512.png?v=3',
  '/icons/apple-touch-icon.png?v=3',
  '/favicon.svg?v=3',
  '/brand/logo-mark.svg',
  '/brand/logo-mark-64.png',
  '/brand/brand.js?v=1'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(SHELL);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (url.pathname.startsWith('/rest/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/storage/')) return;
  if (url.pathname.startsWith('/admin')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) caches.open(CACHE).then(function (cache) { cache.put(request, response.clone()); });
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match('/index.html') || caches.match('/');
        });
      })
    );
    return;
  }

  if (['style', 'script', 'image', 'font'].indexOf(request.destination) >= 0) {
    event.respondWith(
      caches.match(request).then(function (cached) {
        const network = fetch(request).then(function (response) {
          if (response && response.ok) caches.open(CACHE).then(function (cache) { cache.put(request, response.clone()); });
          return response;
        }).catch(function () { return cached; });
        return cached || network;
      })
    );
  }
});

/* Web push */
self.addEventListener('push', function (event) {
  var payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (e) { payload = { title: 'Mahallemiz', body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(payload.title || 'Mahallemiz', {
    body: payload.body || '',
    icon: '/icons/icon-192.png?v=3',
    badge: '/icons/icon-192.png?v=3',
    data: { url: payload.url || 'https://mahallemiz.net/' },
    tag: payload.tag || 'mahallemiz'
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || 'https://mahallemiz.net/';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf('mahallemiz.net') >= 0) {
        list[i].navigate(target);
        return list[i].focus();
      }
    }
    if (clients.openWindow) return clients.openWindow(target);
  }));
});
