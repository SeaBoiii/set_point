// Lets the story open without a connection. Always tries the network first, so
// a new version is never hidden behind an old copy.

const CACHE = "set-point-5";
const PLACES = [
  "skyline", "clinic", "clinic_snow", "flat", "flat_day", "mirror", "mirror_night", "studio", "stall",
  "stall_closed", "wall", "wall_night", "table", "roof", "train", "train_dusk", "platform", "board",
  "bank", "pier", "stairs", "stairs_snow", "map", "mall", "euljiro", "seongsu", "hongdae",
  "park", "park_night", "gym", "bath", "nineteen", "club", "market", "room", "wedding",
];
const PEOPLE = ["taeo", "nari", "haneul", "mum", "baek", "nine", "cha", "bada", "ok", "dori", "gu", "yul", "minseo"];
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "data/story.json",
  "assets/css/base.css",
  "assets/css/player.css",
  "assets/css/city.css",
  "assets/js/audio.js",
  "assets/js/body.js",
  "assets/js/city.js",
  "assets/js/closet.js",
  "assets/js/conditions.js",
  "assets/js/dom.js",
  "assets/js/engine.js",
  "assets/js/games.js",
  "assets/js/hearts.js",
  "assets/js/outing.js",
  "assets/js/panel.js",
  "assets/js/player.js",
  "assets/js/romance.js",
  "assets/js/stage.js",
  "assets/js/store.js",
  "assets/js/wardrobe.js",
  "assets/js/art/chart.js",
  "assets/js/art/clothes.js",
  "assets/js/art/hair.js",
  "assets/js/art/icons.js",
  "assets/js/art/portraits.js",
  "assets/js/art/rig.js",
  "assets/js/art/scenery.js",
  "assets/fonts/do-hyeon.woff2",
  "assets/fonts/hahmlet-400.woff2",
  "assets/fonts/hahmlet-600.woff2",
  "assets/fonts/diphylleia.woff2",
  "assets/icons/icon.svg",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  ...PEOPLE.flatMap((id) => [`assets/art/people/${id}.webp`, `assets/art/people/${id}-faces.webp`]),
  ...PLACES.flatMap((id) => [`assets/art/places/small/${id}.webp`, `assets/art/places/${id}.webp`]),
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("set-point-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && !new URL(request.url).search) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || (request.mode === "navigate" ? caches.match("./") : Response.error()))),
  );
});
