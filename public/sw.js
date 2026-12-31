/**
 * Sorella Picnics Service Worker v1.1
 * Strategy:
 *  - Static assets (CSS, JS, images): Cache-first with background revalidation
 *  - Navigation (HTML): Network-first, fall back to offline.html
 *  - Firebase / Google APIs: Network-only (never cache private data)
 *  - Everything else: Network-first
 */

const CACHE_NAME = 'sorella-v1-fast-reload-010';
const OFFLINE_URL = '/offline.html';

// Assets to pre-cache on install. Every entry must exist — cache.addAll() is
// atomic, so one 404 disables the whole offline cache.
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/offline.html',
  '/reservation.html',
  '/account.html',
  '/reset-password.html',
  '/bookings.html',
  '/track.html',
  '/install.html',
  '/styles.css',
  '/home.css',
  '/app.js',
  '/home.js',
  '/manifest.json',
  '/manifest.webmanifest',
  '/firebase-config.js',
  '/js/site-search.js',
  '/js/app-update.js',
  '/js/utakah-install-sdk.js',
  '/js/utakah-media.js',
  '/sorella-logo.svg',
  '/mainimage.jpg',
  '/icon-192.svg',
  '/icon-512.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png'
];

// Hostnames that should NEVER be cached (Firebase, Google Identity)
const NETWORK_ONLY_HOSTS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebaselogging-pa.googleapis.com',
  'firebase.googleapis.com',
  'www.googleapis.com',
  'firebaseinstallations.googleapis.com'
];

// â”€â”€â”€ Install â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(PRECACHE_URLS.map(function(url){ return cache.add(url).catch(function(e){ console.warn('[SW] precache skip', url, e); }); }));
    })
  );
  // Activate immediately without waiting for old SW to be discarded
  self.skipWaiting();
});

// â”€â”€â”€ Activate â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => {
      // Take control of all open clients immediately
      self.clients.claim();
      // Notify open clients that an update is available
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'SW_UPDATED', version: CACHE_NAME });
        });
      });
    })
  );
});

// â”€â”€â”€ Message â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'GET_VERSION' && event.source) {
    event.source.postMessage({ type: 'SW_VERSION', version: CACHE_NAME });
  }
});

// â”€â”€â”€ Fetch â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache non-GET requests
  if (request.method !== 'GET') return;

  // Network-only: Firebase and Google APIs
  if (NETWORK_ONLY_HOSTS.some((host) => url.hostname.includes(host))) {
    event.respondWith(fetch(request));
    return;
  }

  // Network-only: admin pages (never serve from cache to avoid auth bypass)
  if (url.pathname.startsWith('/admin')) {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // Navigation requests: serve cached page immediately, then refresh it
  // in the background. This makes repeat visits and reloads much faster.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const refresh = fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        }).catch(() => null);

        // A cached page is shown immediately; first visits use the network.
        if (cached) {
          event.waitUntil(refresh);
          return cached;
        }

        return refresh.then((response) => response || caches.match(OFFLINE_URL));
      })
    );
    return;
  }

  // Static assets: Cache-first with background revalidation (stale-while-revalidate)
  if (
    url.pathname.match(/\.(css|js|png|jpg|jpeg|gif|webp|ico|svg|woff2|woff|ttf)$/)
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => {
        return cache.match(request).then((cached) => {
          const networkFetch = fetch(request).then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          }).catch(() => null);

          return cached || networkFetch;
        });
      })
    );
    return;
  }

  // Default: Network-first
  event.respondWith(
    fetch(request)
      .then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      })
      .catch(() => {
        return caches.match(request).then((cached) => {
          return cached || caches.match(OFFLINE_URL);
        });
      })
  );
});

