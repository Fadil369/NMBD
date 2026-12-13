// NMBD Service Worker — Tier 1 PWA
// Offline-first caching for the movement portal

const CACHE_NAME = 'nmbd-v2';
const OFFLINE_URL = '/NMBD/';
const ASSETS = [
  '/NMBD/',
  '/NMBD/index.html',
  '/NMBD/manifest.json',
  '/NMBD/logo.png',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Inter:wght@400;500;600;700&family=Noto+Sans+Ethiopic:wght@400;500;600;700&family=Tajawal:wght@400;500;700&display=swap'
];

// Install: cache core assets
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return cache.addAll(ASSETS.map(function (url) {
          return new Request(url, { mode: 'no-cors' });
        })).catch(function (err) {
          console.log('NMBD SW install cache partial:', err);
        });
      })
      .then(function () { return self.skipWaiting(); })
  );
});

// Activate: clean old caches
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) { return key !== CACHE_NAME; }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Fetch: network-first with cache fallback for navigation; cache-first for static assets
self.addEventListener('fetch', function (event) {
  const url = new URL(event.request.url);

  // Navigation requests -> network first, fall back to offline shell
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(function (response) {
          return response;
        })
        .catch(function () {
          return caches.match(OFFLINE_URL);
        })
    );
    return;
  }

  // Static assets -> cache first
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        try {
          if (response.status === 200 && (url.pathname.startsWith('/NMBD/') || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, clone); });
          }
        } catch (e) {}
        return response;
      }).catch(function () {
        return caches.match('/NMBD/logo.png');
      });
    })
  );
});

// Handle push (future: newsletter notifications)
self.addEventListener('push', function (event) {
  if (!event.data) return;
  const data = event.data.json() || {};
  const options = {
    body: data.body || 'تحديث جديد من الحركة الوطنية',
    icon: '/NMBD/logo.png',
    badge: '/NMBD/logo.png',
    dir: 'rtl',
    lang: 'ar',
    tag: 'nmbd-notification'
  };
  event.waitUntil(self.registration.showNotification(data.title || 'NMBD', options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(clients.openWindow('/NMBD/'));
});
