// Tamshy service worker: app shell + runtime cache so the field test, counter and passport work at the well without signal.
const CACHE = "tamshy-v4";
// Paths are relative to the SW scope, so the app works at "/" (Vercel) and "/scotch/" (GitHub Pages).
const BASE = new URL(self.registration.scope).pathname;
const SHELL = ["", "index.html", "manifest.webmanifest", "icon.svg"].map((p) => BASE + p);

self.addEventListener("install", (event) => {
  // The first page load happens before this worker is in control, so its JS and CSS are
  // added here: the app then works offline after a single visit.
  event.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await c.addAll(SHELL);
      const html = await (await c.match(BASE + "index.html")).text();
      const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => new URL(m[1], self.location.origin)).filter((u) => u.origin === self.location.origin);
      await c.addAll(files.map((u) => u.pathname));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("tamshy-") && k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).pathname === BASE + "demo.html") return;
  const url = new URL(req.url);
  // Only our own files are cached: map tiles, OSM and elevation answers must stay fresh and must not fill the phone.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(BASE + "api/")) return; // API is network-only

  // SPA navigation: network first, fall back to cached shell.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE + "index.html", copy));
          return res;
        })
        .catch(() => caches.match(BASE + "index.html"))
    );
    return;
  }

  // Static assets (hashed JS/CSS, fonts): cache first, then network.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok || res.type === "opaque") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
