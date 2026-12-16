const C = "dg-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(x => { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); return x; }).catch(() => caches.match(r)));
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: "window" }).then(l => l[0] ? l[0].focus() : clients.openWindow("./"))); });
