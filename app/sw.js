/* يفتح التطبيق دون إنترنت بعد أول زيارة، ويحدّث ملفاته في الخلفية */
const V = "nj-11", S = "../shared/";
const FILES = ["./index.html", "./app.js", "./app.css", "./manifest.webmanifest", S + "base.css", S + "flag-libya.svg", S + "config.js", S + "fields.js", S + "form.js", S + "api.js", S + "vendor/firebase.js", "../logo/emblem-light.svg", "../logo/emblem.svg",
  ...["plex-arabic-400", "plex-arabic-500", "plex-arabic-700", "plex-latin-400", "plex-latin-500", "plex-latin-700", "kufi-arabic-700", "kufi-latin-700"].map(f => S + "fonts/" + f + ".woff2")];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("nj-") && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net;
  }));
});
