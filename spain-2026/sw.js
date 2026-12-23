const SHELL_PREFIX = "spain26-shell-";
const SHELL_CACHE = SHELL_PREFIX + "2.0.1";
const TILE_CACHE = "spain26-tiles";
const SHELL = [
  "./", "./index.html", "./guide.css", "./media.js", "./spain-standalone.html", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-maskable.png", "./apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(SHELL.map(path => new Request(path, {cache: "reload"}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(SHELL_PREFIX) && key !== SHELL_CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.hostname === "tile.openstreetmap.org") {
    event.respondWith(caches.open(TILE_CACHE).then(async cache => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
      return response;
    }));
    return;
  }

  if (!url.href.startsWith(self.registration.scope) || url.pathname.endsWith("/version.json")) return;
  event.respondWith(caches.open(SHELL_CACHE).then(async cache => {
    const cached = await cache.match(request, {ignoreSearch: true});
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === "navigate") {
        const indexUrl = new URL("./index.html", "./guide.css", "./media.js", self.registration.scope);
        const fallback = await cache.match(indexUrl);
        if (fallback) return fallback;
      }
      throw error;
    }
  }));
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
