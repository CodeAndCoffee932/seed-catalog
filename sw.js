/* Lets the app open with no signal. Files are served from the phone at once,
   then refreshed in the background, so an update appears on the next opening.
   Seeds and photos are NOT kept here; they are in the phone's database. */
const CACHE = 'seed-catalog-v15';
/* The packet reader is large and rarely changes, so it is saved the first time it
   is used and then kept through app updates. Change the name if its files change. */
const READER = 'seed-reader-1';
/* Example photos are kept apart too, so an update is small and a slow photo can't stop it. */
const PHOTOS = 'seed-photos-1';
const FILES = [
  './', 'index.html', 'app.css', 'store.js', 'plants.js', 'guide.js', 'planner.js', 'examples.js', 'garden.js', 'scanner.js', 'words.js', 'packet.js',
  'kitchen.js', 'care.js', 'library.js', 'market.js', 'family.js', 'grounds.js', 'doctor.js', 'preserve.js', 'report.js', 'weather.js', 'ask.js', 'tags.js', 'chores.js', 'months.js', 'today.js', 'app.js',
  'app.webmanifest', 'icons/gather-grow-180.png', 'icons/gather-grow-512.png',
  'vendor/zxing/zxing-reader.js', 'vendor/zxing/zxing_reader.wasm',
];
importScripts('examples.js');
const PICTURES = Object.values(EXAMPLES).flat().map((photo) => `examples/${photo.file}`);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

/* The app asks for this once it is open. Any photo that fails is tried again next time. */
self.addEventListener('message', (e) => {
  if (e.data !== 'photos') return;
  e.waitUntil((async () => {
    const c = await caches.open(PHOTOS);
    for (const file of PICTURES) {
      try { if (!(await c.match(file))) await c.add(file); } catch { return; }
    }
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Only this app's old caches: other sites on the same address may have their own.
    for (const key of await caches.keys()) {
      if ((key.startsWith('seed-catalog-') && key !== CACHE) || (key.startsWith('seed-reader-') && key !== READER)
        || (key.startsWith('seed-photos-') && key !== PHOTOS)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope) || url.pathname.endsWith('/sw.js')) return;
  const kind = url.href.slice(self.registration.scope.length);
  if (kind.startsWith('vendor/ocr/') || kind.startsWith('examples/')) {
    e.respondWith(caches.open(kind.startsWith('examples/') ? PHOTOS : READER).then(async (c) => {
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
