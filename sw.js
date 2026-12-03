const CACHE_VERSION = "creator-bertumbuh-v3";
const APP_SHELL = ["./", "./index.html", "./auth.html", "./styles.css", "./auth.css", "./app.js", "./manifest.webmanifest", "./asset/logo.png", "./asset/icon-180.png", "./asset/icon-192.png", "./asset/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(cached => cached || caches.match("./index.html"))));
});

self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) {}
  const title = data.title || data.notification?.title || "Creator";
  const options = {
    body: data.body || data.notification?.body || "Ada aktivitas baru untuk creator kamu.",
    icon: "./asset/icon-192.png",
    badge: "./asset/icon-192.png",
    tag: data.tag || "creator-push",
    data: data.url || "./index.html"
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const notificationData = event.notification.data;
  const target = typeof notificationData === "string" ? notificationData :
    (notificationData && typeof notificationData.url === "string" ? new URL(notificationData.url, self.location.href).href : "./index.html");
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(opened => {
    const existing = opened.find(client => "focus" in client);
    if (existing) { existing.navigate(target); return existing.focus(); }
    return clients.openWindow(target);
  }));
});
