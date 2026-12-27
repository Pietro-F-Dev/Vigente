// Só cuida da falta de internet. Nenhuma página com dados é guardada no aparelho:
// prazos e valores velhos enganariam, e outra pessoa poderia abri-los.
// Aumente o número ao mudar a página, para os aparelhos trocarem a cópia guardada.
const CACHE = "sem-internet-2";
const PAGE = "/sem-internet.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(PAGE, { cache: "reload" }))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(PAGE)));
});
