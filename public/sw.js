// Service worker minimal: membuat aplikasi memenuhi syarat "installable" (PWA)
// tanpa menyimpan cache apa pun, sehingga konten selalu diambil langsung dari jaringan.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Handler fetch kosong = tidak ada intersepsi, request tetap lewat jaringan.
self.addEventListener("fetch", () => {});
