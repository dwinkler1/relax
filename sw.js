// Offline support. Bump CACHE when the file list changes so old caches are dropped.
// Install fetches every file past the browser's HTTP cache, so a new version
// never mixes old and new modules.
const CACHE = 'dusk-v21';
const ASSETS = [
  './', 'index.html', 'styles.css', 'app.js', 'dom.js', 'cards.js', 'games.js', 'audio.js',
  'cards.html', 'references.html', 'pages.js', 'references.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Stale-while-revalidate: answer from the cache at once, refresh it in the
// background, so an edit shows up on the second load without a version bump.
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    // A page opened with a query (./?card=Title) is the same file as without one.
    const hit = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    const fresh = fetch(request).then((res) => {
      if (res.ok && !new URL(request.url).search) cache.put(request, res.clone());
      return res;
    }).catch(() => hit);
    return hit || fresh;
  }));
});
