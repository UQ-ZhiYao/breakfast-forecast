// Network first, so updates show at once; the saved copy is used when offline.
const CACHE = 'breakfast-v6';
const SHELL = ['./', 'database.html', 'settings.html', 'app.css', 'core.js', 'main.js', 'database.js', 'settings.js', 'model.js', 'names.js', 'dishes.js', 'fonts/zh.css', 'manifest.webmanifest', 'data/breakfast.json', 'data/model.json',
  'icons/telur.svg', 'icons/telur-192.png', 'fonts/sansita-latin-800-normal.woff2', 'fonts/asap-latin-400-normal.woff2', 'fonts/asap-latin-600-normal.woff2'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then(async (c) => {
  await c.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })));
  const css = await (await c.match('fonts/zh.css')).text(); // Chinese headline font, about 1.8 MB
  await c.addAll([...css.matchAll(/url\((zh\/[^)]+)\)/g)].map((m) => 'fonts/' + m[1])).catch(() => {});
}).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('breakfast-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return; // never touch GitHub calls
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = async () => (await cache.match(request, { ignoreSearch: true })) ?? (request.mode === 'navigate' ? cache.match('./') : undefined);
    const live = fetch(request, { cache: 'no-cache' }) // ask the server each time, so pages and scripts always match
    .then((res) => {
      if (res.ok) e.waitUntil(cache.put(request, res.clone()));
      return res;
    });
    live.catch(() => {});
    const slow = new Promise((resolve) => setTimeout(resolve, 3000));
    try {
      return (await Promise.race([live, slow])) ?? (await cached()) ?? (await live);
    } catch {
      return (await cached()) ?? Response.error();
    }
  })());
});
