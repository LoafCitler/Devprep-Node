const CACHE_VERSION = "devprep-react-pwa-v2";
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/favicon.svg",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png"
];

const STATIC_EXT_RE = /\.(css|js|svg|png|jpg|jpeg|webp|ico|webmanifest)$/i;
const VERSION_QUERY_RE = /^\?v=[a-z0-9]+$/i;
const STATIC_ASSET_PATHS = new Set(
  SHELL_ASSETS.map((entry) => entry.split("?")[0])
);

function isCacheableResponse(response) {
  if (!response || !response.ok || response.type !== "basic") return false;
  const cc = (response.headers.get("cache-control") || "").toLowerCase();
  if (cc.includes("no-store") || cc.includes("private")) return false;
  return true;
}

function isCacheableStaticPath(pathname) {
  if (pathname === "/sw.js") return false;
  return STATIC_ASSET_PATHS.has(pathname) || STATIC_EXT_RE.test(pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch((err) => {
        console.warn("[DevPrep SW] Precache failed:", err);
      })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  // Only handle same-origin requests; never intercept API, OAuth, or external requests.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname === "/sw.js") return;

  // Navigation requests (SPA pages): network-first, skip query-string URLs (e.g. OAuth redirects),
  // and update only the shared /index.html shell for offline fallback.
  if (request.mode === "navigate") {
    if (url.search) return;
    event.respondWith(
      fetch(request)
        .then((response) => {
          const ct = (response.headers.get("content-type") || "").toLowerCase();
          if (isCacheableResponse(response) && ct.includes("text/html")) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put("/index.html", copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match("/index.html")) || (await caches.match("/")) || Response.error();
        })
    );
    return;
  }

  // Non-navigation requests: only cache allowlisted static assets (with optional ?v=<hash> busting).
  if (!isCacheableStaticPath(url.pathname)) return;
  if (url.search && !VERSION_QUERY_RE.test(url.search)) return;

  // Network-first strategy: always deliver fresh code when online, fallback to cache offline.
  event.respondWith(
    fetch(request)
      .then(async (response) => {
        if (response.status === 404 && url.pathname.startsWith("/assets/")) {
          response = await fetch(request.url, { cache: "reload" });
        }
        if (isCacheableResponse(response)) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (VERSION_QUERY_RE.test(url.search) && STATIC_ASSET_PATHS.has(url.pathname)) {
          const fallback = await caches.match(url.pathname);
          if (fallback) return fallback;
        }
        return Response.error();
      })
  );
});
