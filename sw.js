// Lets the story open without a connection. Always tries the network first, so
// a new version is never hidden behind an old copy.

const CACHE = "set-point-14";
const PLACES = [
  "skyline", "clinic", "clinic_snow", "flat", "flat_day", "mirror", "mirror_night", "studio", "stall",
  "stall_closed", "wall", "wall_night", "table", "roof", "train", "train_dusk", "platform", "board",
  "bank", "pier", "stairs", "stairs_snow", "map", "mall", "euljiro", "seongsu", "hongdae",
  "park", "park_night", "gym", "bath", "nineteen", "club", "market", "room", "wedding",
  "date_nari", "date_yul", "date_taeo", "date_dori", "date_bada", "date_minseo",
  "end_low", "river", "end_high", "end_both", "end_even", "end_long", "end_hand", "end_open", "end_nine", "end_record", "end_taeo", "end_nari", "end_yul", "end_dori", "end_bada", "end_minseo", "end_all", "end_select", "end_still",
];
const PEOPLE = ["taeo", "nari", "haneul", "mum", "baek", "nine", "cha", "bada", "ok", "dori", "gu", "yul", "minseo"];
const DRESSED = ["nari", "yul", "taeo", "dori", "bada", "minseo"];
const LOOKS = ["low", "e", "soft", "even", "firm", "t", "beard", "both"];
const TOPS = ["tee", "gown", "sharp", "drape", "split", "hide", "stripes", "rugby", "knit", "welder", "black", "bow", "collar", "party", "shell", "vest", "biker",
  "durumagi", "slip", "dungarees", "track", "linen", "meadow", "roll", "evening", "smith", "cable",];
const OVERS = ["camel", "denim", "oatmeal", "fluff"];
const CUTS = ["short", "crop", "block", "curls", "bob", "mid", "tail", "long", "straight"];
const DYES = ["own", "black", "chestnut", "honey", "silver", "rose", "ink", "wine"];
const PIECES = [
  "cap", "beanie", "beret", "froghat", "sheep", "crown", "ribbon", "flower", "headband", "frames", "shades",
  "gems", "cuff", "plaster", "drops", "tassels", "scarf", "chain", "tie", "pearls", "phones",
  "bucket", "gat", "bandana", "cat", "muffs", "straw", "round", "hearts", "catseye", "mask", "hoops", "bolts", "clips", "moth", "choker", "bowtie", "foulard", "beads", "locket", "jabot",
];
const THINGS = [
  "silk", "harness", "matching", "reds", "banana", "coffee", "tea", "kimbap", "shake", "umbrellas", "thunder", "candle", "feather",
  "cuffs", "dice", "chocolate", "book", "frog", "ring", "cabbage", "cup", "blanket", "horn", "puzzle", "rings",
  "lace", "vests", "ducks", "trunks", "ivory", "corset", "stockings", "squash", "bralette", "sports", "pyjamas", "garters", "duet", "velvet", "lavender", "parcel",
];
const LIPS = ["nude", "berry", "brick", "cherry"];
const HUES = {
  "top-tee": ["cream", "coal", "sky", "rose"],
  "top-hide": ["coal", "cream", "moss", "rose"],
  "top-stripes": ["moss", "rust", "plum"],
  "top-rugby": ["navy", "plum", "coal"],
  "top-knit": ["cream", "sky", "moss", "plum"],
  cap: ["navy", "moss", "coal"],
  beret: ["navy", "moss", "coal"],
  scarf: ["navy", "plum", "rust"],
  beanie: ["rust", "cream", "moss"],
  "top-bow": ["rose", "sky", "coal"],
  "top-collar": ["plum", "navy", "coal"],
  "top-party": ["navy", "plum", "moss"],
  ribbon: ["navy", "coal", "cream"],
  "top-shell": ["coal", "moss", "rose"],
  "top-linen": ["sky", "rose", "moss", "coal"],
  "top-track": ["navy", "moss", "plum", "coal"],
  "top-cable": ["sky", "rose", "moss", "coal"],
  "over-denim": ["coal", "rose"],
  bucket: ["coal", "navy", "moss", "rose"],
  muffs: ["rose", "sky", "coal"],
  bandana: ["navy", "moss", "plum", "coal"],
  "over-oatmeal": ["coal", "sky", "moss", "rose"],
  "over-fluff": ["cream", "sky", "plum", "coal"],
  "top-roll": ["navy", "plum", "moss"],
  "over-camel": ["coal", "navy", "plum"],
};
const GARAM = [
  ...LOOKS.flatMap((look) => [look, `${look}-faces`, `${look}-lips`, ...LIPS.map((shade) => `${look}-lips-${shade}`)]),
  ...Object.entries(HUES).flatMap(([name, hues]) => hues.map((hue) => `${name}-${hue}`)),
  ...TOPS.map((top) => `top-${top}`),
  ...OVERS.map((over) => `over-${over}`),
  ...CUTS.flatMap((cut) => DYES.map((dye) => `hair-${cut}-${dye}`)),
  ...PIECES,
  ...THINGS.map((thing) => `thing-${thing}`),
];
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
  "assets/js/moment.js",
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
  "assets/js/art/icons.js",
  "assets/js/art/portraits.js",
  "assets/js/art/layers.js",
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
  "assets/art/wash.webp",
  ...PEOPLE.flatMap((id) => [`assets/art/people/${id}.webp`, `assets/art/people/${id}-faces.webp`]),
  ...DRESSED.map((id) => `assets/art/people/${id}-best.webp`),
  ...GARAM.map((name) => `assets/art/garam/${name}.webp`),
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
