/*
 * 1DIFF service worker: kept light on purpose.
 * - Pages always come from the network (the site stays the single source of truth, so the
 *   phone and Windows apps update with every deploy). Offline, a small page says so.
 * - Next.js build files (/_next/static, names change on every build) and the logo are cached.
 * - The start file of a web worker is never kept here: Next gives it the same name from one build to the next, and says
 *   what to load in the "#params" of its address. The cache ignores that part, so the first worker ever started came back
 *   for good, in place of its newer version and of the other workers. The browser's own cache handles it right.
 * Bump VERSION to drop the old caches.
 */
const VERSION = "v3";
const STATIC_CACHE = `1diff-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/app-icons/icon-192.png", "/brand/1diff-logo-nuit.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("1diff-") && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (req.destination === "worker" || req.destination === "sharedworker" || /\/turbopack-worker-[^/]*$/.test(url.pathname)) return;

  const isBuildFile = url.pathname.startsWith("/_next/static/");
  const isBrand = url.pathname.startsWith("/app-icons/") || url.pathname.startsWith("/brand/");
  if (!isBuildFile && !isBrand) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit && isBuildFile) return hit;
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || fresh;
    }),
  );
});
