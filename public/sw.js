// Hub Universe : reçoit les notifications, même application fermée, et ouvre la bonne page au toucher
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.titre || "Hub Universe", { body: d.texte || "", icon: "/icon-192.png", badge: "/badge-96.png", tag: "hub-" + (d.id || ""), requireInteraction: !!d.important, data: { url: d.url || "/app" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((L) => {
    const c = L.find((x) => new URL(x.url).pathname === url.pathname);
    if (c) { c.postMessage({ notif: url.searchParams.get("notif") }); return c.focus(); }
    return self.clients.openWindow(url.href);
  }));
});
