// The people. The ones in PAINTED are paintings, with a painted face laid over
// for each expression. The rest are drawn in code, on the rig in rig.js.
//
//   portrait("taeo", { expression: "guarded" })          -> SVG, 800 x 1000
//   portrait("you", { expression: "soft", body })        -> Garam, as they are now
//
// `body` comes from bodyOf() in ../body.js. Everyone else has one fixed shape.

import { YOU } from "../engine.js";
import { shapeOf } from "../body.js";
import { CLOTHES, PIECES, THINGS, TOPS, glasses } from "./clothes.js";
import { DYES, HAIR } from "./hair.js";
import { EXPRESSIONS, SKIN, frame, head, line, mix, neck } from "./rig.js";

export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);

/** The size of a drawing, and how much of its height a head takes up. */
export const FIGURE = { width: 800, height: 1000, head: 0.33 };

const n = (v) => Math.round(v * 10) / 10;
const both = (fn) => [-1, 1].map(fn).join("");

/* --------------------------------------------------------------------- cast */

const lines = (skin, strength) => `<g opacity="${strength}">${line("M-26 74Q-42 84 -45 102M26 74Q42 84 45 102", skin.deep, 3)}${line("M-78 16L-90 10M-78 22L-92 22M78 16L90 10M78 22L92 22", skin.deep, 2.4)}${line("M-34 -92Q0 -98 34 -92M-26 -78Q0 -83 26 -78", skin.deep, 2.4, 'opacity=".7"')}</g>`;

const CAST = {
  taeo: {
    skin: SKIN.sun, iris: "#5b3a26", brow: "#251a1c", lash: 0.2, hair: "bun", tones: ["#33262a", "#1c1418", "#7a5b58"], clothes: "climber", ink: "#c2502d",
    look: { jaw: 0.84, shoulder: 0.98, neck: 0.9, brow: 0.86, lip: 0.4, eye: 0.44, chest: 0, stubble: 0.34, apple: 0.8, flat: 0 },
    over: () => line("M-62 -44L-52 -24", SKIN.sun.base, 4),
  },
  nari: {
    skin: SKIN.porcelain, iris: "#4a3a55", brow: "#3a2836", lash: 0.85, hair: "fringe", tones: ["#3a2c40", "#221827", "#8f79a0"], clothes: "tailor", ink: "#b7791a",
    look: { jaw: 0.12, shoulder: 0.18, neck: 0.12, brow: 0.3, lip: 0.95, eye: 0.82, chest: 0.6, stubble: 0, apple: 0, flat: 0 },
    over: () => `${line("M104 40V62", "#e7bd5b", 3)}<path d="M104 60l9 20h-18Z" fill="#6fd9ba" stroke="#3a5c50" stroke-width="2"/>`,
  },
  haneul: {
    skin: SKIN.warm, iris: "#4b3020", brow: "#5d4033", lash: 0.35, hair: "bleach", tones: ["#f1d79b", "#b98c4a", "#fff4cf"], clothes: "varsity", ink: "#6a57a3",
    look: { jaw: 0.42, shoulder: 0.6, neck: 0.56, brow: 0.5, lip: 0.45, eye: 0.62, chest: 0, stubble: 0, apple: 0.6, flat: 0 },
    over: () => both((s) => `<circle cx="${s * 110}" cy="44" r="4" fill="#dfe4ea" stroke="#7b8a90" stroke-width="1.500"/>`),
  },
  mum: {
    skin: SKIN.aged, iris: "#41281f", brow: "#4a3230", lash: 0.35, hair: "perm", tones: ["#4a3338", "#2b1c21", "#86686c"], clothes: "market", ink: "#b9566b",
    look: { jaw: 0.4, shoulder: 0.34, neck: 0.36, brow: 0.36, lip: 0.6, eye: 0.42, chest: 0.6, stubble: 0, apple: 0, flat: 0 },
    marks: lines(SKIN.aged, 0.75),
  },
  baek: {
    skin: SKIN.porcelain, iris: "#39343c", brow: "#4c4549", lash: 0.45, hair: "nape", tones: ["#4b474f", "#2c2930", "#c9c6cc"], clothes: "coat", ink: "#2c7a80",
    look: { jaw: 0.3, shoulder: 0.32, neck: 0.24, brow: 0.32, lip: 0.55, eye: 0.44, chest: 0.4, stubble: 0, apple: 0, flat: 0 },
    marks: lines(SKIN.porcelain, 0.5), over: () => glasses("#3a4a4f"),
  },
  cha: {
    skin: SKIN.warm, iris: "#5a6468", brow: "#2f2a30", lash: 0.25, hair: "slick", tones: ["#3b3640", "#211e26", "#7b7684"], clothes: "suit", ink: "#6d6a78",
    look: { jaw: 0.56, shoulder: 0.66, neck: 0.56, brow: 0.42, lip: 0.36, eye: 0.36, chest: 0, stubble: 0, apple: 0.6, flat: 0 },
  },
  nine: {
    skin: SKIN.aged, iris: "#4b3a30", brow: "#a19a98", lash: 0.3, hair: "tufts", tones: ["#d6d5d3", "#8f8d92", "#ffffff"], clothes: "captain", ink: "#23374f",
    look: { jaw: 0.52, shoulder: 0.46, neck: 0.46, brow: 0.42, lip: 0.46, eye: 0.4, chest: 0.4, stubble: 0, apple: 0, flat: 0 },
    marks: lines(SKIN.aged, 1),
  },
};

// The people you meet out in the city.
Object.assign(CAST, {
  bada: {
    skin: SKIN.warm, iris: "#3f5f8f", brow: "#4d3b66", lash: 0.6, hair: "short", tones: ["#b7a0d6", "#6f5a96", "#f2e8ff"], clothes: "denim", ink: "#7a3f86",
    look: { jaw: 0.4, shoulder: 0.44, neck: 0.4, brow: 0.46, lip: 0.62, eye: 0.7, chest: 0.2, stubble: 0, apple: 0, flat: 0 },
    over: () => `${both((s) => `<circle cx="${s * 106}" cy="38" r="5" fill="#e7bd5b" stroke="#7a5a1c" stroke-width="1.500"/>`)}<circle cx="106" cy="20" r="3.600" fill="#e7bd5b" stroke="#7a5a1c" stroke-width="1.500"/>`,
  },
  ok: {
    skin: SKIN.aged, iris: "#4b3a30", brow: "#8a7f82", lash: 0.35, hair: "bun", tones: ["#bfb9bd", "#827b84", "#ffffff"], clothes: "cardigan", ink: "#8c2f5d",
    look: { jaw: 0.3, shoulder: 0.26, neck: 0.26, brow: 0.32, lip: 0.78, eye: 0.5, chest: 0.5, stubble: 0, apple: 0, flat: 0 },
    marks: lines(SKIN.aged, 0.8), over: () => glasses("#8c2f5d", 7),
  },
  dori: {
    skin: SKIN.sun, iris: "#4b3020", brow: "#2b1f20", lash: 0.4, hair: "tufts", tones: ["#2b2530", "#17131b", "#75687e"], clothes: "duck", ink: "#a86a1f",
    look: { jaw: 0.66, shoulder: 1.14, neck: 0.98, brow: 0.62, lip: 0.6, eye: 0.6, chest: 0.24, stubble: 0, apple: 0, flat: 0 },
    over: () => both((s) => `<circle cx="${s * 106}" cy="42" r="8" fill="none" stroke="#d9b45c" stroke-width="4"/>`),
  },
  gu: {
    skin: SKIN.aged, iris: "#41281f", brow: "#b0a6a4", lash: 0.2, hair: "perm", tones: ["#e4e0de", "#a39c9e", "#ffffff"], clothes: "carrot", ink: "#3d6e52",
    look: { jaw: 0.36, shoulder: 0.2, neck: 0.3, brow: 0.3, lip: 0.5, eye: 0.34, chest: 0.4, stubble: 0, apple: 0, flat: 0 },
    marks: lines(SKIN.aged, 1.2), hat: "sheep",
  },
  minseo: {
    skin: SKIN.warm, iris: "#5b3a26", brow: "#2d1f22", lash: 0.66, hair: "tail", tones: ["#2f2529", "#181115", "#8d737c"], clothes: "tracksuit", ink: "#a02c42",
    look: { jaw: 0.24, shoulder: 0.46, neck: 0.32, brow: 0.46, lip: 0.72, eye: 0.7, chest: 0.4, stubble: 0, apple: 0, flat: 0 },
    over: () => `<g transform="translate(52 44) rotate(-16)"><rect x="-19" y="-7" width="38" height="14" rx="7" fill="#efd9b6" stroke="#a37a52" stroke-width="1.800"/><rect x="-7" y="-7" width="14" height="14" fill="#e2c295"/></g>`,
  },
  yul: {
    skin: SKIN.porcelain, iris: "#3d3a44", brow: "#2a2226", lash: 0.34, hair: "block", tones: ["#4a3330", "#261817", "#b08d80"], clothes: "camel", ink: "#6b4f2f",
    look: { jaw: 0.74, shoulder: 0.84, neck: 0.7, brow: 0.72, lip: 0.44, eye: 0.42, chest: 0, stubble: 0, apple: 0.8, flat: 0 },
  },
});

// What stays the same whoever Garam becomes: eyes, a mole, one silver ring.
const GARAM = {
  skin: SKIN.warm, iris: "#8a5428", brow: "#2c1d23", tones: DYES.own, ink: "#5f7f74",
  marks: `<circle cx="-62" cy="36" r="3.600" fill="#5d2c22"/>`,
  under: () => `<circle cx="-107" cy="43" r="8" fill="none" stroke="#6d7a82" stroke-width="5.500"/><circle cx="-107" cy="43" r="8" fill="none" stroke="#dfe6ea" stroke-width="3"/>`,
};

export const PEOPLE = [YOU, ...Object.keys(CAST)];
export const hasPortrait = (id) => id === YOU || Object.hasOwn(CAST, id);
export const inkOf = (id) => (id === YOU ? GARAM : CAST[id])?.ink;

/** What the script can dress somebody in, whatever the reader has put on. */
export const outfitsOf = (id) => (id === YOU ? TOPS : []);

/* ---------------------------------------------------------------- paintings */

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
const SHEET = { width: 1024, height: 1280, zoom: 0.84 };

// Four to a row in the painting of somebody's faces, then the ones in `more`.
const FACES = ["warm", "laugh", "amused", "guarded", "surprised", "serious", "soft", "blink"];
// What to show instead of a face that somebody doesn't have.
const NEAREST = { away: "guarded", tired: "serious", hurt: "serious" };
const NO_BLINK = ["laugh", "surprised"];

const file = (id, part = "") => `assets/art/people/${id}${part}.webp`;

/** The files that have to be in before somebody can be shown. */
export const portraitFiles = (id) => (PAINTED[id] ? [file(id), ...(PAINTED[id].face ? [file(id, "-faces")] : [])] : []);

function face(id, name) {
  const { face: spot, more = [] } = PAINTED[id];
  const all = [...FACES, ...more];
  const at = all.indexOf(all.includes(name) ? name : NEAREST[name]);
  if (!spot || at < 0) return "";
  const [x, y, w, h] = spot;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${(at % 4) * w} ${Math.floor(at / 4) * h} ${w} ${h}"><image href="${file(id, "-faces")}" width="${4 * w}" height="${Math.ceil(all.length / 4) * h}" decoding="sync"/></svg>`;
}

function paint(id, { expression = "neutral" }, box) {
  const { eyes: [left, right, level], at } = PAINTED[id];
  const { width, height, zoom } = SHEET;
  return `<svg class="portrait" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${n(400 - ((left + right) / 2) * zoom)} ${n(at - level * zoom)}) scale(${zoom})">
    <image href="${file(id)}" width="${width}" height="${height}" decoding="sync"/>${face(id, expression)}${NO_BLINK.includes(expression) ? "" : `<g class="blink">${face(id, "blink")}</g>`}
  </g></svg>`;
}

/* ------------------------------------------------------------------- render */

const PLAIN = { frame: "a", t: 20, e: 20, hair: "mid", worn: {} };
let uid = 0;

function draw(id, { expression = "neutral", outfit = "", body = PLAIN }, box) {
  const ex = EXPRESSIONS[expression] || EXPRESSIONS.neutral;
  const key = `f${(uid += 1)}`;
  const mine = id === YOU;
  // In a hospital gown, or being measured, the rest of the wardrobe stays at home.
  const told = mine && TOPS.includes(outfit);
  const worn = !mine ? { top: CAST[id].clothes } : told ? { top: outfit } : { ...body.worn };
  if (!CLOTHES[worn.top]) worn.top = "tee";
  const face = mine ? GARAM : CAST[id];
  const look = mine ? shapeOf(body) : face.look;
  // With nothing in either tube, some colour goes too.
  let skin = look.flat ? Object.fromEntries(Object.entries(face.skin).map(([part, hex]) => [part, part === "line" ? hex : mix(hex, "#c9bdb8", look.flat * 0.34)])) : face.skin;
  if (worn.face === "tint") {
    skin = { ...skin, lip: "#c4203c" };
    look.lip = Math.max(look.lip, 0.8);
  }
  const tones = mine ? DYES[body.dye] || DYES.own : face.tones;
  const hair = (HAIR[mine ? body.hair : face.hair] || HAIR.mid)(tones, key);
  const f = frame(look);
  const dressed = { ...face, lash: mine ? 0.12 + look.eye * 0.8 : face.lash, skin, hair: mine ? DYES.own[1] : face.tones[1] };
  // A shorter face sits a little lower on the neck.
  const turn = `translate(0 ${n((1 - Math.min(1, look.jaw)) * 11)}) rotate(${ex.head} 0 170)`;
  const throat = neck(dressed, look, key);
  const p = { skin, key, neck: throat, t: body.t, e: body.e };
  if (face.hat) worn.head = face.hat;
  const on = (slot, part) => PIECES[worn[slot]]?.[part]?.(f, p) || "";
  return `<svg class="portrait" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="translate(400 326)">
    ${hair.dye || ""}<g transform="${turn}">${on("head", "back")}${hair.back}</g>
    ${throat}${CLOTHES[worn.top](f, look, p)}${on("neck", "front")}
    <g transform="${turn}">${head(dressed, look, ex, key, hair.cast)}${on("face", "front")}${face.under ? face.under() : ""}${hair.front}${face.over ? face.over() : ""}${on("face", "over")}${on("ear", "front")}${on("head", "front")}</g>
  </g></svg>`;
}

const show = (id, options, box) => (!hasPortrait(id) ? "" : (PAINTED[id] ? paint : draw)(id, options, box));

export const portrait = (id, options = {}) => show(id, options, `0 0 ${FIGURE.width} ${FIGURE.height}`);

/** Head and shoulders, for menus. */
export const avatar = (id, options = {}) => show(id, options, "210 116 380 380");

// Where to look, to see one thing that Garam's wearing.
const CLOSE = { top: "120 440 560 560", head: "240 70 320 320", face: "270 210 260 260", ear: "230 260 340 340", neck: "210 400 380 380" };

/** One thing from the wardrobe, on Garam as they are now: a close look at it. */
export const piece = ({ id, slot }, body = PLAIN) => (THINGS[id] ? `<svg viewBox="0 0 200 200" aria-hidden="true">${THINGS[id]}</svg>` : draw(YOU, { expression: "warm", body: { ...body, worn: { ...body.worn, [slot]: id } } }, CLOSE[slot]));
