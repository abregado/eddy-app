// Keeps a copy of the app on the device so that it opens without a connection.
// The publish workflow replaces 'dev' with the commit id. Do not edit this line by hand.
const VERSION = 'dev';

// Every file in web/ must be listed here. The publish workflow checks it.
const FILES = [
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/config.js',
  './js/demo.js',
  './js/describe.js',
  './js/devices.js',
  './js/events.js',
  './js/icons.js',
  './js/pdf.js',
  './js/pull.js',
  './js/report.js',
  './js/stats.js',
  './js/store.js',
  './js/sync.js',
  './js/text.js',
  './js/widgets.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
];

// The path is part of the name: all sites of one GitHub user share the same cache storage.
const PREFIX = 'eddy:' + new URL(self.registration.scope).pathname + ':';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  );
});

// The app asks for this when the user taps "Load" on the update notice.
self.addEventListener('message', (event) => {
  if (event.data === 'update') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(answer(request));
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  const key = request.mode === 'navigate' ? './index.html' : request;
  const cached = await cache.match(key, { ignoreSearch: true });
  // Published: the saved copy first. During development: the network first, so edits show at once.
  if (VERSION !== 'dev' && cached) return cached;
  try {
    return await fetch(request);
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
}
