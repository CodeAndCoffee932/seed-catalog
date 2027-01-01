/* Lets the app open with no signal. Files are served from the phone at once,
   then refreshed in the background, so an update appears on the next opening.
   Seeds and photos are NOT kept here; they are in the phone's database. */
const CACHE = 'seed-catalog-v7';
/* The packet reader is large and rarely changes, so it is saved the first time it
   is used and then kept through app updates. Change the name if its files change. */
const READER = 'seed-reader-1';
const FILES = [
  './', 'index.html', 'app.css', 'store.js', 'guide.js', 'planner.js', 'examples.js', 'garden.js', 'scanner.js', 'words.js', 'packet.js',
  'kitchen.js', 'care.js', 'library.js', 'today.js', 'app.js',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-512.png',
  'vendor/zxing/zxing-reader.js', 'vendor/zxing/zxing_reader.wasm',
];
importScripts('examples.js');
for (const photo of Object.values(EXAMPLES).flat()) FILES.push(`examples/${photo.file}`);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Only this app's old caches: other sites on the same address may have their own.
    for (const key of await caches.keys()) {
      if ((key.startsWith('seed-catalog-') && key !== CACHE) || (key.startsWith('seed-reader-') && key !== READER)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (url.href.startsWith(`${self.registration.scope}vendor/ocr/`)) {
    e.respondWith(caches.open(READER).then(async (c) => {
      const kept = await c.match(e.request.url);
      if (kept) return kept;
      const res = await fetch(e.request.url);
      if (res.ok) await c.put(e.request.url, res.clone());
      return res;
    }));
    return;
  }
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request.url, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request.url, { ignoreSearch: true }))
    .then((hit) => hit || fresh));
});
