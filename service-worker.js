const CACHE_NAME = 'vedalipi-v2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './css/base.css',
  './css/layout.css',
  './css/editor.css',
  './css/keyboard.css',
  './css/transliteration.css',
  './css/responsive.css',
  './js/app.js',
  './js/editor/editor.js',
  './js/editor/selection.js',
  './js/files/draft-store.js',
  './js/files/file-manager.js',
  './js/keyboard/keyboard.js',
  './js/transliteration/caret-position.js',
  './js/transliteration/phonetic-engine.js',
  './js/transliteration/suggestion-popup.js',
  './js/ui/shortcuts.js',
  './js/ui/toolbar.js',
  './js/data/devanagari.js',
  './js/data/vedic-svara.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Bypass the HTTP cache so a new version never installs old files
      cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// App files: network first, so deployed updates show up; cache only when offline
async function networkFirst(event) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok) {
      event.waitUntil(cache.put(request, response.clone()));
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request)
      || (request.mode === 'navigate' && await cache.match('./index.html'));
    if (cached) return cached;
    throw err;
  }
}

// Fonts are immutable: cache first
async function cacheFirst(event) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    event.waitUntil(cache.put(request, response.clone()));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(event));
  } else if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(event));
  }
});
