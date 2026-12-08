/* Fauzan Academy service worker: installable app, offline shell, update prompt, push notifications.
   Academy data never goes through this cache — it always comes live from the database. */
const VERSION = "fa-2026-12-07-3";
const SHELL = ["/", "/app/", "/site.js", "/config.js", "/libs.js", "/app/core.js", "/app/api.js", "/app/ui.js", "/offline.html", "/offline.js",
  "/assets/logo.jpg", "/assets/mark.png", "/assets/cover.png", "/assets/favicon.png", "/assets/icon-192.png", "/assets/icon-512.png", "/manifest.webmanifest"];

// store a clean copy (no redirect flag) so Safari accepts it when served from cache
const clean = r => r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => fetch(u, { cache: "reload" }).then(clean).then(r => r.ok && c.put(u, r)).catch(() => {})))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;            // database, fonts, CDNs: straight to network
  if (req.mode === "navigate") {                                                   // pages: fresh when online, saved copy when offline
    e.respondWith(fetch(req).then(r => { const c = r.clone(); clean(c).then(x => caches.open(VERSION).then(k => k.put(url.pathname.startsWith("/app") ? "/app/" : "/", x))); return r; })
      .catch(() => caches.match(url.pathname.startsWith("/app") ? "/app/" : "/").then(r => r || caches.match("/offline.html"))));
    return;
  }
  // files: answer from cache instantly, refresh in the background
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});

self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Fauzan Academy", { body: d.body || "", icon: "/assets/icon-192.png", badge: "/assets/favicon.png", tag: d.tag, data: { url: d.url || "/app/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = e.notification.data?.url || "/app/";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => { const w = list.find(c => c.url.includes("/app")); return w ? (w.navigate(target), w.focus()) : clients.openWindow(target); }));
});
