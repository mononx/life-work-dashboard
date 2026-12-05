/* ==========================================================================
   Life & Work Dashboard — Offline-Ready Service Worker (PWA)
   Network-first for app shell (fresh updates online, instant offline fallback)
   ========================================================================== */

const CACHE_NAME = 'lwd-app-cache-v6';
const FONT_CACHE_NAME = 'lwd-font-cache-v1';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './css/styles.css',
  './js/utils.js',
  './js/store.js',
  './js/crypto.js',
  './js/sync.js',
  './js/report.js',
  './js/heatmap.js',
  './js/data/k8s-bank.js',
  './js/data/k8s-cheatsheets.js',
  './js/command.js',
  './js/modals.js',
  './js/views/overview.js',
  './js/views/tasks.js',
  './js/views/records.js',
  './js/views/habits.js',
  './js/views/notes.js',
  './js/views/reminders.js',
  './js/views/okr.js',
  './js/views/k8s.js',
  './js/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME && key !== FONT_CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  // Never cache GitHub API / Gist raw content requests
  if (url.hostname === 'api.github.com' || url.hostname === 'gist.githubusercontent.com') {
    return;
  }

  // Google Fonts: Cache-first with background fill
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (res) {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          }).catch(function () {
            return cached;
          });
        });
      })
    );
    return;
  }

  // Same-origin app shell & assets: Network-first, fallback to cache when offline
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
      })
    );
  }
});
