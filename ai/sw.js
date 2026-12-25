/* 저장해 둔 걸로 바로 열고, 뒤에서 새 파일을 받아 다음에 열 때 쓴다. 인터넷이 없어도 열린다. */
const NAME = "epnco-ai-1", FILES = ["/ai/", "/ai/app.css", "/ai/app.js", "/ai/questions.json", "/ai/app.webmanifest", "/ai/icon-180.png", "/ai/icon-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("epnco-ai-") && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith("/ai/")) return;
  const key = u.pathname === "/ai/index.html" ? "/ai/" : u.pathname;
  const net = caches.open(NAME).then(c => fetch(key, { cache: "no-cache" }).then(r => { if (r.ok) return c.put(key, r.clone()).then(() => r); return r; }));
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.open(NAME).then(c => c.match(key)).then(hit => hit || net));
});
