// The people. Everybody is painted, with a painted face laid over for each
// expression. Garam comes in layers, because Garam changes.
//
//   portrait("taeo", { expression: "guarded" })          -> SVG, 800 x 1000
//   portrait("you", { expression: "soft", body })        -> Garam, as they are now
//
// `body` comes from bodyOf() in ../body.js.

import { YOU } from "../engine.js";
import { shapeOf } from "../body.js";
import { CUTS, DYES, LIPS, OVERS, THINGS, TOPS } from "./clothes.js";
import { LAYERS } from "./layers.js";

export const EXPRESSION_NAMES = ["neutral", "warm", "laugh", "amused", "guarded", "hurt", "tired", "serious", "surprised", "away", "soft"];

/** The size of a picture, and how much of its height a head takes up. */
export const FIGURE = { width: 800, height: 1000, head: 0.33 };

const n = (v) => Math.round(v * 10) / 10;
const mix = (a, b, at) => {
  const [x, y] = [a, b].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * at).toString(16).padStart(2, "0")).join("")}`;
};

/* --------------------------------------------------------------------- cast */

// Made by tools/art/people.py, which prints `eyes` (left, right, how far down)
// and `face` (left, top, width, height), in the 1024 x 1280 painting. `at` is how
// far down the frame the eyes go, so that it says how tall somebody is.
const PAINTED = {
  taeo: { eyes: [467, 562, 292], face: [395, 193, 218, 305], at: 296, more: ["away", "tired"] },
  nari: { eyes: [462, 564, 287], face: [395, 205, 247, 292], at: 304, more: ["away"] },
  haneul: { eyes: [459, 562, 294], face: [398, 197, 225, 320], at: 302, more: ["away", "hurt"] },
  mum: { eyes: [470, 563, 288], face: [398, 187, 237, 318], at: 318, more: ["away"] },
  baek: { eyes: [460, 566, 304], face: [380, 206, 261, 332], at: 308, more: ["hurt", "tired"] },
  nine: { eyes: [457, 558, 236], face: [389, 153, 228, 294], at: 304 },
  cha: { eyes: [466, 567, 265], face: [389, 178, 240, 317], at: 300 },
  bada: { eyes: [460, 562, 280], face: [400, 196, 215, 305], at: 302 },
  ok: { eyes: [472, 564, 331], face: [406, 248, 225, 294], at: 322 },
  dori: { eyes: [462, 562, 257], face: [387, 152, 223, 306], at: 284 },
  gu: { eyes: [453, 562, 324], face: [396, 240, 233, 326], at: 330 },
  yul: { eyes: [466, 563, 291], face: [391, 207, 247, 291], at: 294 },
  minseo: { eyes: [450, 550, 335], face: [389, 226, 238, 296], at: 312 },
};
export const PEOPLE = [YOU, ...Object.keys(PAINTED)];
export const hasPortrait = (id) => PEOPLE.includes(id);

/** What the script can dress somebody in, whatever the reader has put on. */
export const outfitsOf = (id) => (id === YOU ? TOPS : DRESSED.includes(id) ? ["best"] : []);
const DRESSED = ["nari", "yul", "taeo", "dori", "bada", "minseo"]; // who has a wedding to go to
const wears = (id, outfit) => (outfitsOf(id).includes(outfit) ? `-${outfit}` : "");

const SHEET = { width: 1024, height: 1280, zoom: 0.84 };

// Four to a row in the painting of somebody's faces, then the ones in `more`.
const FACES = ["warm", "laugh", "amused", "guarded", "surprised", "serious", "soft", "blink"];
// What to show instead of a face that somebody doesn't have.
const NEAREST = { away: "guarded", tired: "serious", hurt: "serious" };
const NO_BLINK = ["laugh", "surprised"];

const file = (id, part = "") => `assets/art/people/${id}${part}.webp`;
const garam = (name) => `assets/art/garam/${name}.webp`;

/** The files that have to be in before somebody can be shown. */
export function portraitFiles(id, options = {}) {
  if (PAINTED[id]) return [file(id, wears(id, options.outfit)), file(id, "-faces")];
  if (id !== YOU) return [];
  const { worn, look, hair, hued } = dressUp(options);
  const pieces = ["neck", "face", "ear", "head"].map((slot) => worn[slot]).filter((name) => LAYERS.pieces[name]).map(hued);
  return [look, `${look}-faces`, ...(LIPS[worn.lips] ? [lipsOf(look, worn.lips)] : []), `top-${hued(worn.top)}`, ...(LAYERS.overs?.[worn.over] ? [`over-${hued(worn.over)}`] : []), hair, ...pieces].map(garam);
}

/** The painted mouths, in one lipstick. */
const lipsOf = (look, shade) => `${look}-lips${shade === "tint" ? "" : `-${shade}`}`;
/** The name of something, in the colour that it's been turned to. */
const inHue = (hues) => (id) => (LAYERS.hues?.[id]?.includes(hues?.[id]) ? `${id}-${hues[id]}` : id);

const everyHue = (id) => [id, ...(LAYERS.hues?.[id] || []).map((hue) => `${id}-${hue}`)];

/** Every picture that Garam could ever need. */
export const wardrobeFiles = () => [
  ...Object.keys(LAYERS.looks).flatMap((look) => [look, `${look}-faces`, ...Object.keys(LIPS).map((shade) => lipsOf(look, shade))]),
  ...TOPS.flatMap(everyHue).map((top) => `top-${top}`),
  ...OVERS.flatMap(everyHue).map((over) => `over-${over}`),
  ...CUTS.flatMap((cut) => Object.keys(DYES).map((dye) => `hair-${cut}-${dye}`)),
  ...Object.keys(LAYERS.pieces).flatMap(everyHue),
  ...THINGS.map((thing) => `thing-${thing}`),
].map(garam);

function face(id, name) {
  const { face: spot, more = [] } = PAINTED[id];
  const all = [...FACES, ...more];
  const at = all.indexOf(all.includes(name) ? name : NEAREST[name]);
  if (!spot || at < 0) return "";
  const [x, y, w, h] = spot;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${(at % 4) * w} ${Math.floor(at / 4) * h} ${w} ${h}"><image href="${file(id, "-faces")}" width="${4 * w}" height="${Math.ceil(all.length / 4) * h}" decoding="sync"/></svg>`;
}

function paint(id, { expression = "neutral", outfit }, box) {
  const { eyes: [left, right, level], at } = PAINTED[id];
  const { width, height, zoom } = SHEET;
  return `<svg class="portrait" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${n(400 - ((left + right) / 2) * zoom)} ${n(at - level * zoom)}) scale(${zoom})">
    <image href="${file(id, wears(id, outfit))}" width="${width}" height="${height}" decoding="sync"/>${face(id, expression)}${NO_BLINK.includes(expression) ? "" : `<g class="blink">${face(id, "blink")}</g>`}
  </g></svg>`;
}

/* ------------------------------------------------------------------- Garam */

// Garam is painted in layers, so that hair, clothes and the face can all change
// on their own: see tools/art/garam.py. The face goes by degrees, from the most
// that E can do to the most that T can. The shoulders widen all the way along.
const PLAIN = { frame: "a", t: 20, e: 20, hair: "mid", worn: {} };
const GARAM_AT = { x: 509.5, y: 228, zoom: 0.88, at: 304 };
const DEGREES = [["e", 0.12], ["soft", 0.3], ["even", 0.52], ["firm", 0.74]];

// Small things that are lettered here, because the paintings come blank.
const MARKS = {
  cap: () => label(["2", 510, 75, 60, "#d9632b"]),
  tee: () => `<g opacity=".78"><circle cx="510" cy="690" r="36" fill="none" stroke="#3f8f68" stroke-width="11"/>${label(["2", 510, 704, 42, "#3f8f68"])}</g>`,
  crown: () => `<path transform="translate(509 108) scale(1.4 1.15) translate(-509 -112)" d="M424 62q5 -8 9 0t9 0 9 0 12 -1M474 58q4 -8 8 0t8 0 13 -1 8 0M524 58q5 -9 9 0t9 1 14 0 8 0M428 84q5 -8 9 0t9 0 14 0M480 80q4 -8 8 0t8 0 8 0 13 0 8 -1M536 81q5 -8 9 0t9 1 13 1M452 102q5 -7 9 -1t9 0 12 -1M500 99q4 -7 8 0t8 0 13 1 8 0" fill="none" stroke="#6b4a1c" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`,
};
const BEHIND = { curls: [402, 618, 300], bob: [398, 622, 400], mid: [386, 640, 408], long: [396, 624, 520], straight: [396, 624, 520] }; // hair behind the neck: from, to, down to

/** Which of the painted heads somebody's levels come to. */
export function lookOf(body) {
  const shape = shapeOf(body);
  if (body.t >= 54 && body.e >= 54) return "both";
  if (shape.flat > 0.62) return "low";
  if (shape.stubble > 0.25 && shape.jaw > 0.52) return "beard";
  return DEGREES.find(([, most]) => shape.jaw < most)?.[0] || "t";
}

// Some things go by the haircut. LAYERS.hair has how far the hair goes, left and
// right, at the height of a crown, a headband and an ear.
const SEATS = {
  crown: (cut) => stretch("crown", LAYERS.hair[cut].slice(4, 6), 0.8),
  headband: (cut) => stretch("headband", LAYERS.hair[cut].slice(6, 8)),
  ribbon: (cut) => (cut === "tail" ? "translate(-96 -66) rotate(-8 600 100)" : `translate(${LAYERS.hair[cut][5] - 52 - 600} 0) rotate(18 600 100)`),
  flower: (cut) => `translate(${Math.max(LAYERS.hair[cut][8], 345) + 34 - 384} 0)`,
  moth: (cut) => `translate(${Math.max(LAYERS.hair[cut][6], 345) + 34} 146) rotate(-24) translate(-390 -190)`,
  clips: (cut) => `translate(${LAYERS.hair[cut][7] - 54 - 600} 0)`,
  cat: (cut) => stretch("cat", LAYERS.hair[cut].slice(6, 8)),
  // Over the top of the hair, and down to the ears.
  muffs: (cut) => {
    const [x, y, w, h] = LAYERS.pieces.muffs, hair = LAYERS.hair[cut];
    const from = Math.min(hair[8], 380) - 34, to = Math.max(hair[9], 636) + 34, top = Math.max(hair[1], 18) - 4, tall = (344 - top) / (h - 20);
    return `translate(${from} ${top}) scale(${n(((to - from) / (w - 6)) * 1000) / 1000} ${n(tall * 1000) / 1000}) translate(${-x - 3} ${-y - 3})`;
  },
};
// Round the head, from one edge of the hair to the other. What's painted is as wide as it is without its shadow.
function stretch(name, [from, to], tall = 1) {
  const [x, y, w, h] = LAYERS.pieces[name];
  const wide = (to - from + 6) / (w - 4);
  return `translate(${n(from - 3 - x * wide)} ${n((y + h - 24) * (1 - tall))}) scale(${n(wide * 1000) / 1000} ${tall})`;
}
// Hair that falls over the top of something that's tucked into it, with a ragged edge.
const STRANDS = { flower: "M-52 -64V-16L-44 -20L-39 -10L-33 -24L-24 -21L-19 -33L-10 -24L-6 -35L4 -27L9 -38L18 -29L25 -40L31 -31L36 -40V-64Z" };
let pins = 0;
function pinned(name, cut, hair) {
  if (!STRANDS[name] || cut === "crop") return "";
  const [x, y, w, h] = LAYERS.pieces[name];
  pins += 1;
  return `<clipPath id="pin-${pins}"><path transform="${SEATS[name](cut)} translate(${x + w / 2} ${y + h / 2})" d="${STRANDS[name]}"/></clipPath><g clip-path="url(#pin-${pins})">${layer(hair, LAYERS.hair[cut])}</g>`;
}

/** Glasses as wide as the face, which go on over the hair at the sides. */
const WIDE = ["hearts", "catseye"];
/** What goes round the neck outside a coat. The rest goes under it. */
const ON_TOP = ["scarf", "phones"];

const layer = (name, [x, y, w, h], more = "") => `<image href="${garam(name)}" x="${x}" y="${y}" width="${w}" height="${h}" decoding="sync"${more}/>`;

/** What Garam has on, and the files it takes to show it. */
function dressUp({ outfit = "", body = PLAIN }) {
  const told = TOPS.includes(outfit);
  const worn = told ? { top: outfit } : { ...body.worn };
  if (!LAYERS.tops[worn.top]) worn.top = "tee";
  const look = lookOf(body);
  const cut = LAYERS.hair[body.hair] ? body.hair : "mid";
  return { worn, look, hued: inHue(body.hues), hair: `hair-${cut}-${DYES[body.dye] ? body.dye : "own"}`, cut };
}

/** The hair that shows on either side of the neck, with its ends uneven. */
function behind(cut, dye) {
  if (!BEHIND[cut]) return "";
  const [from, to, down] = BEHIND[cut];
  const [base, deep] = DYES[dye] || DYES.own;
  const strands = Array.from({ length: Math.ceil((to - from) / 9) }, (_, i) => from + 4 + i * 9);
  const ends = strands.map((x, i) => `L${x} ${down - ((i * 7) % 5) * 2}L${x + 4} ${down - 7 - ((i * 5) % 4) * 2}`).join("");
  return `<path d="M${from} 200V${down - 30}${ends}L${to} ${down - 30}V200Z" fill="${mix(deep, "#140c12", 0.25)}"/><path d="${strands.map((x, i) => `M${x} 210Q${x + (i % 3) * 2 - 2} ${(210 + down) / 2} ${x} ${down - 18}`).join("")}" fill="none" stroke="${base}" stroke-width="1.6" opacity="0.3"/>`;
}

function layers(options, box) {
  const { expression = "neutral", body = PLAIN } = options;
  const { worn, look, hair, cut, hued } = dressUp(options);
  const { head, face, lips, moods } = LAYERS.looks[look];
  const { x, y, zoom, at } = GARAM_AT;
  const wide = 0.94 + 0.16 * shapeOf(body).shoulder;
  // One cell of a sheet with four to a row.
  const part = (name, [left, top, w, h], cell, count) => `<svg x="${left}" y="${top}" width="${w}" height="${h}" viewBox="${(cell % 4) * w} ${Math.floor(cell / 4) * h} ${w} ${h}">${layer(name, [0, 0, 4 * w, Math.ceil(count / 4) * h])}</svg>`;
  const mood = moods.includes(expression) ? expression : NEAREST[expression] && look !== "low" ? NEAREST[expression] : "";
  const show = (name) => part(`${look}-faces`, face, moods.indexOf(name), moods.length);
  const tint = (name) => (LIPS[worn.lips] ? part(lipsOf(look, worn.lips), lips, moods.indexOf(name) + 1, 12) : "");
  const piece = (slot, how = "") => (LAYERS.pieces[worn[slot]] ? layer(hued(worn[slot]), LAYERS.pieces[worn[slot]], how) : "");
  // Clothes get wider with the shoulders.
  const spread = ` transform="translate(${n(x * (1 - wide))} 0) scale(${n(wide * 100) / 100} 1)"`;
  const garment = (kind, id) => layer(`${kind}-${hued(id)}`, LAYERS[`${kind}s`][id], spread);
  // A coat goes over the clothes, and nothing sticks out from under it.
  const coat = LAYERS.overs?.[worn.over];
  const dressed = `${garment("top", worn.top)}${MARKS[worn.top]?.() || ""}`;
  const coatPin = (pins += 1);
  // Hair goes flat under a hat, and none of it shows above the edge.
  const [, , , , hat, low, from, to, left, right] = LAYERS.pieces[worn.head] || [];
  const hatPin = (pins += 1);
  const flat = layer(hair, LAYERS.hair[cut], ` transform="translate(${n(x * 0.07)} 0) scale(0.93 1)"`);
  const seat = SEATS[worn.head]?.(cut);
  return `<svg class="portrait" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${n(400 - x * zoom)} ${n(at - y * zoom)}) scale(${zoom})">
    ${behind(cut, body.dye)}${layer(look, head)}${mood ? show(mood) : ""}${tint(mood)}${NO_BLINK.includes(mood) ? "" : `<g class="blink">${show("blink")}</g>`}
    ${coat ? `<clipPath id="pin-${coatPin}"><path${spread} d="${coat[4]}"/></clipPath><g clip-path="url(#pin-${coatPin})">${dressed}</g>` : dressed}${ON_TOP.includes(worn.neck) ? "" : piece("neck")}${coat ? garment("over", worn.over) : ""}${ON_TOP.includes(worn.neck) ? piece("neck") : ""}
    ${WIDE.includes(worn.face) ? "" : piece("face")}${low ? `<clipPath id="pin-${hatPin}"><path d="M0 ${low}H${from}L${left} ${hat}H${right}L${to} ${low}H1024V1280H0Z"/></clipPath><g clip-path="url(#pin-${hatPin})">${flat}</g>` : hat ? `<svg y="${hat}" width="1024" height="1280" viewBox="0 ${hat} 1024 1280">${flat}</svg>` : layer(hair, LAYERS.hair[cut])}${WIDE.includes(worn.face) ? piece("face") : ""}${piece("ear")}<g${seat ? ` transform="${seat}"` : ""}>${piece("head")}${MARKS[worn.head]?.() || ""}</g>${pinned(worn.head, cut, hair)}
  </g></svg>`;
}

/* ------------------------------------------------------------------- render */

const show = (id, options, box) => (!hasPortrait(id) ? "" : id === YOU ? layers(options, box) : paint(id, options, box));

export const portrait = (id, options = {}) => show(id, options, `0 0 ${FIGURE.width} ${FIGURE.height}`);

/** Head and shoulders, for menus. */
export const avatar = (id, options = {}) => show(id, options, "210 116 380 380");

// What it says on some of them: the words, across, down, size and colour.
const LABELS = { coffee: ["커피", 82, 115, 29, "#5a3a2c"], tea: ["보리차", 85, 97, 16, "#7c4a1c"], shake: ["힘!", 104, 130, 40, "#f0c548"] };
const BOLT = `<path d="M72 92L54 119H66L59 141L81 111H68L77 92Z" fill="#f0c548"/>`; // the tub promises lightning
const label = ([words, x, y, size, color]) => `<text x="${x}" y="${y}" font-family="Do Hyeon, sans-serif" font-size="${size}" fill="${color}" text-anchor="middle">${words}</text>`;

/** One thing from the wardrobe, on its own: a garment as it hangs, a hat, a pair of glasses, or the box that it came in. */
export function tile({ id, slot }, body = PLAIN) {
  const hued = inHue(body.hues);
  const shot = (box, inside) => `<svg viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${inside}</svg>`;
  if (THINGS.includes(id)) return shot("0 0 192 192", `<image href="${garam(`thing-${id}`)}" width="192" height="192"/>${LABELS[id] ? label(LABELS[id]) : ""}${id === "shake" ? BOLT : ""}`);
  if (slot === "lips") return show(YOU, { expression: "warm", body: { ...body, worn: { top: body.worn?.top, lips: id } } }, "345 340 110 110");
  if (slot === "top" || slot === "over") return shot("120 390 780 780", layer(`${slot}-${hued(id)}`, LAYERS[`${slot}s`][id]) + (MARKS[id]?.() || ""));
  // A square round the middle of it, with some room. Of a pair of earrings, one's enough.
  const [x, y, w, h] = LAYERS.pieces[id];
  const wide = slot === "ear" && w > h * 2 ? h : w;
  const size = Math.max(wide, h) * (wide < w ? 1.3 : 1.12);
  // A hat's painted with the shadow that it throws on a face. There's no face here.
  const bare = slot === "head" ? `tile-${++pins}` : "";
  return shot(`${n(x + (wide - size) / 2)} ${n(y + (h - size) / 2)} ${n(size)} ${n(size)}`,
    `${bare ? `<filter id="${bare}" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="2.6" intercept="-1.6"/></feComponentTransfer></filter><g filter="url(#${bare})">` : ""}${layer(hued(id), LAYERS.pieces[id])}${bare ? "</g>" : ""}${MARKS[id]?.() || ""}`);
}
