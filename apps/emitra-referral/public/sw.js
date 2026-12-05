/* eMitra Referral service worker – scoped to this app only. */
const VERSION = "emr-v2";
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const CORE = ["/", "/offline/", "/icons/icon.svg", "/icons/icon-192.png", "/manifest.webmanifest"];

async function precacheAll() {
  const pages = await caches.open(PAGE_CACHE);
  const statics = await caches.open(STATIC_CACHE);
  await pages.addAll(CORE.filter((u) => !u.startsWith("/icons") && !u.endsWith(".webmanifest"))).catch(() => {});
  await statics.addAll(CORE.filter((u) => u.startsWith("/icons") || u.endsWith(".webmanifest"))).catch(() => {});
  try {
    const list = await (await fetch("/precache.json", { cache: "no-store" })).json();
    // Small batches so a slow network does not stall install.
    const batch = async (cache, urls) => { for (let i = 0; i < urls.length; i += 12) await Promise.all(urls.slice(i, i + 12).map((u) => cache.add(u).catch(() => {}))); };
    await batch(statics, list.assets);
    await batch(pages, list.pages);
  } catch {
    /* dev server or offline during install */
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheAll().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("emr-") && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "refresh-cache") event.waitUntil(precacheAll());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never cache third-party traffic

  // Immutable build assets: cache-first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) { const copy = res.clone(); caches.open(STATIC_CACHE).then((c) => c.put(req, copy)); }
            return res;
          }),
      ),
    );
    return;
  }

  // Page navigations and RSC payloads: network-first, then cached copy (ignoring ?id= query), then offline page.
  if (req.mode === "navigate" || url.searchParams.has("_rsc") || req.headers.get("RSC") === "1") {
    const key = url.origin + url.pathname;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && req.mode === "navigate") { const copy = res.clone(); caches.open(PAGE_CACHE).then((c) => c.put(key, copy)); }
          return res;
        })
        .catch(async () => (await caches.match(key)) || (await caches.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? caches.match("/offline/") : Response.error())),
    );
  }
});

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "eMitra Referral", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data?.url || "/"));
});
