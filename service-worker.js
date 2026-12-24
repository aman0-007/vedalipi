const CACHE_NAME = 'vedalipi-v4';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './css/fonts.css',
  './css/base.css',
  './css/layout.css',
  './css/editor.css',
  './css/keyboard.css',
  './css/transliteration.css',
  './css/panels.css',
  './css/responsive.css',
  './css/print.css',
  './js/app.js',
  './js/editor/editor.js',
  './js/editor/search.js',
  './js/editor/selection.js',
  './js/files/document-library.js',
  './js/files/file-manager.js',
  './js/files/text-format.js',
  './js/keyboard/keyboard.js',
  './js/keyboard/layout.js',
  './js/settings.js',
  './js/storage.js',
  './js/transliteration/caret-position.js',
  './js/transliteration/phonetic-engine.js',
  './js/transliteration/suggestion-popup.js',
  './js/ui/documents-panel.js',
  './js/ui/find-bar.js',
  './js/ui/menu.js',
  './js/ui/pinch.js',
  './js/ui/print.js',
  './js/ui/settings-panel.js',
  './js/ui/shortcuts.js',
  './js/ui/toolbar.js',
  './js/data/devanagari.js',
  './js/data/vedic-svara.js',
  './fonts/noto-serif-devanagari-devanagari-wght-normal.woff2',
  './fonts/noto-serif-devanagari-latin-wght-normal.woff2',
  './fonts/noto-serif-devanagari-latin-ext-wght-normal.woff2',
  './fonts/inter-latin-wght-normal.woff2',
  './fonts/jetbrains-mono-latin-wght-normal.woff2'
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

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (new URL(event.request.url).origin === self.location.origin) {
    event.respondWith(networkFirst(event));
  }
});
