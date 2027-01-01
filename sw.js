'use strict';
// Online: altijd de nieuwste versie ophalen. Offline: de bewaarde versie tonen.
const CACHE = 'centje-v67';
const SHELL = ['./', './css/app.css', './css/blokje.css', './css/ontwerp.css', './js/lenis.min.js', './js/iconen.js', './js/zijbalk.js', './js/balk.js', './js/plannen.js', './js/kaarten.js', './js/app.js', './fonts/geist-latin-wght-normal.woff2', './fonts/geist-latin-ext-wght-normal.woff2', './fonts/geist-extra-wght-normal.woff2', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg'];
// Verkeer van Firebase (inloggen en database) nooit via de cache laten lopen
const SKIP = /(^|\.)(googleapis\.com|firebaseapp\.com|google\.com|googleusercontent\.com)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (SKIP.test(url.hostname) || url.pathname.startsWith('/__/')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : undefined))
  );
});
