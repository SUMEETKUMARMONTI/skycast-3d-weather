const cacheName = "skycast-VERSION";
const assets = "PRECACHE";
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("skycast-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET")
    return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (assets.includes(path))
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (cache) => (await cache.match(path)) || fetch(event.request),
        ),
    );
});
