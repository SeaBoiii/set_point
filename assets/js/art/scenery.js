// The places. Each is one painting, in assets/art/places, and has:
//
//   name     for the editor
//   focus    [x, y] the point to keep in frame when the screen crops the picture,
//            in a space of 1500 x 1000
//   inks     four colours the interface borrows while the place is showing
//   weather  "rain", "snow", "motes" or "mist", if there is any
//
// Places by day have a light band under them, and places by night a dark one.
// To add a place: paint it (see tools/art/prompts.md), run tools/art/places.py,
// and list it here and in sw.js. tools/check.mjs fails if a painting is missing,
// or if any of the inks is hard to read. No DOM here: Node reads this too.

const WIDTH = 1500;
const HEIGHT = 1000;
const MAP_AT = [-250, -100]; // the pins in the story go from the left and the top of the city, inside the painting of it

const PLACES = {
  skyline: { name: "Seoul, from the river", focus: [750, 520], inks: { band: "#f3ede0", ink: "#1f2a2c", accent: "#b13f12", muted: "#5d6b69" } },
  clinic: { name: "The clinic, floor 31", focus: [770, 480], inks: { band: "#e4eee7", ink: "#1b2c28", accent: "#a93c12", muted: "#53695f" } },
  clinic_snow: { name: "The clinic, week twelve", focus: [770, 480], inks: { band: "#e9eff0", ink: "#1d2a30", accent: "#17655a", muted: "#566a70" } },
  flat: { name: "Haebangchon flat, night", focus: [710, 480], inks: { band: "#1e2130", ink: "#f7efe2", accent: "#ffa96e", muted: "#a5a2b2" } },
  flat_day: { name: "Haebangchon flat, morning", focus: [710, 480], inks: { band: "#f5ead7", ink: "#2c211b", accent: "#a5400f", muted: "#716052" } },
  mirror: { name: "Bathroom mirror", focus: [750, 470], inks: { band: "#e6f0e8", ink: "#1b2c28", accent: "#a93c12", muted: "#526a60" } },
  mirror_night: { name: "Bathroom mirror, night", focus: [750, 470], inks: { band: "#12282b", ink: "#ecf7f0", accent: "#ffa474", muted: "#8fb0ab" } },
  studio: { name: "Recording booth, Euljiro", focus: [750, 480], inks: { band: "#2a1b20", ink: "#fbeee2", accent: "#ffa26a", muted: "#bd9d95" } },
  stall: { name: "Nari's stall, Dongdaemun", weather: "motes", focus: [750, 470], inks: { band: "#33200f", ink: "#fff1da", accent: "#ffc25c", muted: "#cda97e" } },
  stall_closed: { name: "Nari's stall, after closing", focus: [750, 470], inks: { band: "#33200f", ink: "#fff1da", accent: "#ffc25c", muted: "#cda97e" } },
  wall: { name: "Climbing hall, Mullae", weather: "motes", focus: [770, 470], inks: { band: "#ece7db", ink: "#25272c", accent: "#ad3f13", muted: "#636158" } },
  wall_night: { name: "Climbing hall, lights down", weather: "motes", focus: [770, 470], inks: { band: "#1d2028", ink: "#f3f0e8", accent: "#ff9c6b", muted: "#9aa3ad" } },
  table: { name: "Above the shop, Mangwon", focus: [750, 520], inks: { band: "#3a1c1d", ink: "#fff0df", accent: "#ffb866", muted: "#d3a294" } },
  roof: { name: "Mum's roof, Chuseok moon", focus: [810, 440], inks: { band: "#1b2140", ink: "#f8f1e0", accent: "#ffc56e", muted: "#a3a9c9" } },
  train: { name: "Line 2, last train", focus: [750, 460], inks: { band: "#0f231d", ink: "#eaf7ee", accent: "#7fe0b0", muted: "#8db3a2" } },
  train_dusk: { name: "Line 2 over the river, dusk", focus: [750, 460], inks: { band: "#2f2440", ink: "#fbeee6", accent: "#ffb07c", muted: "#b9a5bd" } },
  platform: { name: "Euljiro 3-ga platform", focus: [750, 470], inks: { band: "#12322a", ink: "#ecf7ee", accent: "#8fe6b8", muted: "#93b8a6" } },
  board: { name: "Onsaem, floor 60", focus: [750, 460], inks: { band: "#e9e6e9", ink: "#26242c", accent: "#8a3a12", muted: "#65616e" } },
  bank: { name: "Han River, evening", focus: [770, 470], inks: { band: "#33233f", ink: "#fdefe2", accent: "#ffae78", muted: "#bda6c0" } },
  pier: { name: "Nine's ferry, Yeouinaru", weather: "mist", focus: [770, 460], inks: { band: "#e3ebea", ink: "#1c2b33", accent: "#a4400f", muted: "#51666d" } },
  stairs: { name: "Haebangchon steps, night", focus: [750, 480], inks: { band: "#14202c", ink: "#eef4ef", accent: "#ff9c6b", muted: "#93a9ad" } },
  stairs_snow: { name: "Haebangchon steps, first snow", weather: "snow", focus: [750, 480], inks: { band: "#e8ebf3", ink: "#202a3a", accent: "#a33f14", muted: "#566176" } },
  map: { name: "Seoul, folded out", focus: [750, 500], inks: { band: "#f4ecdc", ink: "#26211f", accent: "#a33c12", muted: "#685d54" } },
  mall: { name: "The mall, Dongdaemun", focus: [750, 480], inks: { band: "#2a2440", ink: "#f8f2ff", accent: "#ffb27a", muted: "#b3a8c9" } },
  euljiro: { name: "Euljiro, after six", focus: [770, 520], inks: { band: "#23202c", ink: "#f8efe2", accent: "#ffa05e", muted: "#aea2ab" } },
  seongsu: { name: "Seongsu, red brick", focus: [750, 500], inks: { band: "#f6e7da", ink: "#33211c", accent: "#a33a16", muted: "#76594c" } },
  hongdae: { name: "Hongdae, the walking street", focus: [750, 520], inks: { band: "#2b1d3d", ink: "#fbf1ff", accent: "#ffab7a", muted: "#b9a5cb" } },
  park: { name: "The river park, morning", focus: [750, 500], inks: { band: "#e8f0da", ink: "#1f2c1f", accent: "#a33f12", muted: "#55684f" } },
  park_night: { name: "The river park, night", focus: [750, 500], inks: { band: "#16263a", ink: "#eef4f8", accent: "#ffae78", muted: "#9cb0c2" } },
  gym: { name: "The gym, Huam-dong", focus: [750, 500], inks: { band: "#23272f", ink: "#f3f3ee", accent: "#ffa566", muted: "#a5acb8" } },
  bath: { name: "The baths, Yongsan", focus: [750, 500], inks: { band: "#f7e8d2", ink: "#35241a", accent: "#a63e0d", muted: "#765c48" } },
  nineteen: { name: "Nineteen, up one flight", focus: [750, 500], inks: { band: "#2c1527", ink: "#fdeef4", accent: "#ffb089", muted: "#c3a0b2" } },
  club: { name: "Phase, down two flights", focus: [750, 500], inks: { band: "#130f26", ink: "#f4efff", accent: "#ffab86", muted: "#a99fc9" } },
  market: { name: "Mum's market, Mangwon", focus: [750, 520], inks: { band: "#f8ead0", ink: "#33231a", accent: "#a83a10", muted: "#755d47" } },
  room: { name: "A room, very late", focus: [750, 480], inks: { band: "#1b1a30", ink: "#f6eefa", accent: "#ffb08a", muted: "#a8a1c2" } },
  wedding: { name: "A courtyard, with everybody in it", weather: "motes", focus: [750, 500], inks: { band: "#fbf0e0", ink: "#34221f", accent: "#a5371a", muted: "#785a50" } },
};

// Pictures of one moment. Everybody who's there is painted in already, so nobody
// else is put in front of them. Each has the inks of the place that it's most like.
const MOMENTS = {
  date_nari: ["Nine hundred drawers", [740, 400], "stall"],
  date_yul: ["Forty amateurs, in a laundry", [800, 380], "euljiro"],
  date_taeo: ["The other end of the rope", [760, 420], "wall"],
  date_dori: ["The queue", [760, 520], "park"],
  date_bada: ["The other way up", [760, 330], "hongdae"],
  date_minseo: ["Third row, by the radiator", [780, 440], "gym"],
  end_low: ["Mid-River, in the spring", [760, 580], "seongsu"],
  river: ["Mid-River, in the first snow", [770, 600], "stairs_snow", "snow"],
  end_high: ["Where the tide comes up to", [780, 560], "park"],
  end_both: ["The roof, with everybody on it", [750, 420], "roof"],
  end_even: ["The doors on the left", [720, 560], "platform"],
  end_long: ["The front of the train", [750, 520], "train_dusk"],
  end_hand: ["The shelf over the basin", [780, 560], "mirror"],
  end_open: ["Step sixty-four", [740, 520], "stairs"],
  end_nine: ["Past the last of the islands", [780, 540], "pier"],
  end_record: ["All of Line 2, listening", [750, 560], "platform"],
  end_taeo: ["The last hold", [800, 480], "wall"],
  end_nari: ["The bottom of the tower, in the snow", [760, 430], "stairs_snow"],
  end_yul: ["The bar with nothing in it", [768, 330], "wedding"],
  end_dori: ["After you", [768, 355], "park"],
  end_bada: ["Every Saturday", [745, 480], "hongdae"],
  end_minseo: ["A radiator that isn't joined to anything", [760, 340], "flat_day"],
  end_all: ["A table for six", [768, 512], "table"],
  end_select: ["Two sliders, floor sixty", [780, 400], "board"],
  end_still: ["Outside your door", [860, 560], "flat"],
};
for (const [id, [name, focus, like, weather]] of Object.entries(MOMENTS)) PLACES[id] = { name, focus, weather, inks: PLACES[like].inks, peopled: true };

export const hasScenery = (id) => Object.hasOwn(PLACES, id);
export const scenery = (id) => (hasScenery(id) ? { id, ...PLACES[id] } : null);
export const SCENERY = Object.keys(PLACES).map(scenery);

/** The files: 1536 x 1024 for the stage, and 720 x 480 for thumbnails. */
export const painting = (id) => `assets/art/places/${id}.webp`;
export const sketch = (id) => `assets/art/places/small/${id}.webp`;

const round = (value) => Math.round(value * 10) / 10;

/** The part of the picture to show in a box of this shape, keeping `focus` in it. */
export function framing(id, width, height) {
  const [fx, fy] = PLACES[id].focus;
  const ratio = width / height;
  const [w, h] = ratio > WIDTH / HEIGHT ? [WIDTH, WIDTH / ratio] : [HEIGHT * ratio, HEIGHT];
  const at = (focus, size, whole) => round(Math.max(0, Math.min(whole - size, focus - size / 2)));
  return `${at(fx, w, WIDTH)} ${at(fy, h, HEIGHT)} ${round(w)} ${round(h)}`;
}

function picture(id, width, height, files) {
  if (!hasScenery(id)) return "";
  const art = files.map((file) => `<image href="${file}" width="${WIDTH}" height="${HEIGHT}"/>`).join("");
  return `<svg data-bg="${id}" viewBox="${framing(id, width, height)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
}
/** For the stage. The small copy is underneath, and shows until the big one's in. */
export const place = (id, width = 3, height = 2) => picture(id, width, height, [sketch(id), painting(id)]);
export const sceneryThumb = (id) => picture(id, 3, 2, [sketch(id)]);

/** The piece of the map round one point, with a pin in it. */
export function locate(x, y) {
  const [left, top] = [Math.max(MAP_AT[0], Math.min(MAP_AT[0] + WIDTH - 420, x - 210)), Math.max(MAP_AT[1], Math.min(MAP_AT[1] + HEIGHT - 420, y - 230))];
  return `<svg viewBox="${left} ${top} 420 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><image href="${painting("map")}" x="${MAP_AT[0]}" y="${MAP_AT[1]}" width="${WIDTH}" height="${HEIGHT}"/>
    <ellipse cx="${x}" cy="${y}" rx="22" ry="8" fill="#1f2a2c" opacity=".35"/><path d="M${x} ${y}c-10 -34 -46 -52 -46 -88a46 46 0 0 1 92 0c0 36 -36 54 -46 88z" fill="#a33c12" stroke="#fffaf0" stroke-width="9" stroke-linejoin="round"/><circle cx="${x}" cy="${y - 88}" r="17" fill="#fffaf0"/></svg>`;
}
