// Service worker : garde une copie de l'appli sur l'iPhone pour qu'elle marche sans internet.
// L'appli tourne toujours sur sa copie. Quand VERSION change, la nouvelle copie se télécharge à côté,
// puis attend que tu appuies sur « Mettre à jour » (ou que tu fermes complètement l'appli).
// IMPORTANT : changer VERSION à chaque modification de l'appli, sinon l'iPhone ne la voit pas.
const VERSION = "2026-12-22.15";
const CACHE = "muscu-" + VERSION;
const FICHIERS = ["./", "index.html", "theme.js", "style.css", "app.js", "donnees.js", "reglages.js", "exercices.js", "progression.js",
  "rig.js", "rig.css", "anim.js", "exos-anim.js", "animations.js", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  // "reload" : on redemande chaque fichier au serveur, pas à la mémoire du navigateur
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((noms) => Promise.all(noms.filter((n) => n.startsWith("muscu") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Le bouton « Mettre à jour » envoie ce message
self.addEventListener("message", (e) => { if (e.data === "activer") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.open(CACHE)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((copie) => copie || fetch(e.request, { cache: "no-cache" }))
  );
});
