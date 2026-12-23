// The people, drawn in code on the rig in rig.js.
//
//   portrait("taeo", { expression: "guarded" })          -> SVG, 800 x 1000
//   portrait("you", { expression: "soft", body })        -> Garam, as they are now
//
// `body` comes from bodyOf() in ../body.js. Everyone else has one fixed shape.

import { YOU } from "../engine.js";
import { shapeOf } from "../body.js";
import { CLOTHES, PIECES, TOPS, glasses } from "./clothes.js";
import { EXPRESSIONS, SKIN, frame, head, line, lock, mix, neck, shape } from "./rig.js";

export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);

/** The size of a drawing, and how much of its height a head takes up. */
export const FIGURE = { width: 800, height: 1000, head: 0.33 };

const n = (v) => Math.round(v * 10) / 10;
const both = (fn) => [-1, 1].map(fn).join("");

/* --------------------------------------------------------------------- hair */

// Each style gives what falls behind the neck, and what lies over the face.
// `c` is [base, dark, light].
const dome = (fill, wide = 0, low = 10) =>
  shape(`M${-106 - wide} ${low}C${-124 - wide} -64 ${-106 - wide} -184 0 -188C${106 + wide} -184 ${124 + wide} -64 ${106 + wide} ${low}C104 -22 98 -52 86 -76C42 -112 -42 -112 -86 -76C-98 -52 -104 -22 ${-106 - wide} ${low}Z`, fill);
const locks = (c, list, width = 1) => list.map(([x0, y0, x1, y1, w, bend, tone = 0]) => lock(x0, y0, x1, y1, w * width, bend, c[tone], tone === 2 ? 'opacity=".55"' : `stroke="${c[1]}" stroke-width="2"`)).join("");

const HAIR = {
  short: (c) => ({
    back: shape("M-104 60C-124 -20 -118 -150 0 -178C118 -150 124 -20 104 60C96 84 82 96 70 104H-70C-82 96 -96 84 -104 60Z", c[1]),
    front: `${both((s) => shape(`M${s * 107} 34C${s * 118} -10 ${s * 120} -60 ${s * 106} -104L${s * 84} -78C${s * 96} -50 ${s * 100} -14 ${s * 99} 20Z`, mix(c[1], "#7b6470", 0.18)))}
      ${dome(c[0], 0, -34)}
      ${locks(c, [
        [34, -172, 112, -40, 46, -26], [20, -170, 92, -48, 44, -20], [-46, -168, -112, -42, 46, 22], [-34, -172, -96, -40, 46, 20],
        [10, -172, 62, -46, 44, -16], [-22, -174, -68, -36, 46, 14], [-4, -174, 30, -50, 40, -10], [-14, -176, -34, -42, 42, 8], [-8, -174, 0, -54, 30, 0],
      ])}
      ${locks(c, [[-44, -150, -74, -84, 12, 8, 2], [-20, -156, -36, -86, 10, 4, 2], [26, -152, 58, -92, 11, -8, 2], [52, -146, 84, -92, 9, -8, 2]])}`,
  }),
  mid: (c) => ({
    back: `${shape("M0 -182C-92 -184 -132 -110 -130 -20C-130 40 -140 92 -134 142C-128 176 -96 184 -66 172L66 172C96 184 128 176 134 142C140 92 130 40 130 -20C132 -110 92 -184 0 -182Z", c[1])}
      ${locks([c[1], c[1], c[2]], [[-100, 60, -150, 188, 44, 14], [100, 60, 150, 188, 44, -14], [-80, 90, -104, 206, 46, 8], [80, 90, 104, 206, 46, -8]])}`,
    front: `${dome(c[0], 5, 0)}
      ${locks(c, [
        [30, -172, 124, 84, 58, -46], [-34, -172, -124, 88, 58, 46], [40, -166, 128, 138, 46, -56], [-44, -166, -130, 142, 46, 56],
        [16, -174, 104, 20, 46, -36], [-20, -174, -104, 24, 46, 36], [6, -174, 76, -22, 36, -26], [-10, -174, -76, -20, 36, 26], [-2, -170, 40, -52, 26, -14], [-6, -170, -44, -50, 24, 14],
      ])}
      ${locks(c, [[-52, -140, -100, -44, 11, 16, 2], [-32, -150, -70, -72, 9, 12, 2], [42, -146, 92, -50, 12, -16, 2], [22, -152, 60, -80, 8, -12, 2]])}`,
  }),
  long: (c) => ({
    back: `${shape("M0 -184C-96 -186 -134 -108 -130 -14C-130 80 -156 190 -176 330C-184 400 -150 430 -110 424L110 424C150 430 184 400 176 330C156 190 130 80 130 -14C134 -108 96 -186 0 -184Z", c[1])}
      ${locks([c[1], c[1], c[2]], [[-120, 240, -196, 470, 62, 16], [120, 240, 196, 470, 62, -16], [-90, 300, -128, 486, 60, 6], [90, 300, 128, 486, 60, -6]])}`,
    front: `${dome(c[0], 5, 6)}
      ${locks(c, [
        [44, -166, 150, 330, 52, -66], [-46, -166, -152, 336, 52, 66], [34, -172, 126, 240, 44, -60], [-38, -172, -128, 246, 44, 60],
        [24, -174, 110, 90, 40, -46], [-28, -174, -110, 94, 40, 46], [-8, -176, 84, -10, 36, -32], [-14, -176, -84, -8, 36, 32],
        [-12, -176, 40, -34, 26, -12], [-14, -176, -42, -32, 26, 12], [-10, -174, 10, -40, 20, -4], [-14, -174, -16, -38, 20, 3],
      ])}
      ${locks(c, [[-52, -138, -98, -30, 12, 18, 2], [-34, -148, -64, -76, 9, 10, 2], [40, -146, 92, -36, 13, -18, 2], [18, -152, 48, -82, 8, -8, 2], [-112, 60, -128, 190, 10, 8, 2], [112, 60, 126, 180, 10, -8, 2]])}`,
  }),
  // Everyone else's.
  bun: (c) => ({
    back: `<ellipse cx="6" cy="-192" rx="42" ry="34" fill="${c[1]}"/><ellipse cx="2" cy="-198" rx="36" ry="28" fill="${c[0]}"/>${line("M-26 -204Q0 -222 26 -206M-22 -190Q4 -206 30 -192", c[1], 3)}
      ${shape("M-104 40C-122 -30 -112 -150 0 -176C112 -150 122 -30 104 40C96 66 84 80 72 88H-72C-84 80 -96 66 -104 40Z", mix(c[1], "#7b6470", 0.2))}`,
    front: `${shape("M-105 -4C-118 -76 -96 -178 0 -180C96 -178 118 -76 105 -4C100 -40 92 -66 78 -90C36 -118 -36 -118 -78 -90C-92 -66 -100 -40 -105 -4Z", c[0])}
      ${line("M-78 -96C-62 -134 -34 -160 -6 -172M-40 -112C-28 -138 -14 -156 0 -170M40 -112C30 -138 16 -156 6 -170M78 -96C62 -134 36 -160 12 -172", c[1], 3)}
      ${line("M-64 -122C-50 -142 -34 -154 -20 -160M56 -128C46 -142 34 -152 24 -158", c[2], 5, 'opacity=".6"')}
      ${locks(c, [[60, -140, 98, -8, 14, -26], [-66, -132, -94, -30, 12, 18]])}`,
  }),
  bob: (c) => ({
    back: shape("M0 -182C-96 -184 -136 -104 -132 -10C-130 40 -138 72 -136 98C-110 112 -84 108 -60 104H60C84 108 110 112 136 98C138 72 130 40 132 -10C136 -104 96 -184 0 -182Z", c[1]),
    front: `${dome(c[0], 7, 14)}
      ${locks(c, [[44, -160, 128, 112, 50, -44], [-46, -160, -128, 112, 50, 44], [34, -168, 116, 60, 42, -40], [-38, -168, -116, 62, 42, 40]])}
      ${shape("M-88 -70C-84 -120 -40 -150 0 -150C40 -150 84 -120 88 -70C88 -52 86 -40 84 -32C62 -44 40 -36 22 -42C8 -34 -8 -34 -24 -42C-42 -36 -64 -44 -84 -30C-88 -44 -88 -56 -88 -70Z", c[0])}
      ${line("M-60 -140C-68 -108 -68 -74 -62 -46M-28 -150C-32 -112 -30 -76 -26 -46M4 -152C4 -112 4 -76 2 -44M34 -148C38 -112 36 -76 32 -44M62 -138C70 -108 70 -74 64 -44", c[1], 2.6)}
      ${line("M-76 -92C-40 -116 40 -116 78 -90", c[2], 11, 'opacity=".5"')}`,
  }),
  bleach: (c) => ({
    back: shape("M-106 50C-128 -30 -118 -156 0 -182C118 -156 128 -30 106 50C100 84 86 104 70 112H-70C-86 104 -100 84 -106 50Z", c[1]),
    front: `${dome(c[0], 4, 0)}
      ${locks(c, [
        [50, -168, 128, -16, 46, -24], [-50, -170, -128, -18, 46, 24], [30, -178, 108, 24, 40, -34], [-36, -178, -110, 20, 40, 34],
        [14, -180, 82, -28, 42, -22], [-60, -164, -84, -26, 44, 14], [-30, -180, -54, -30, 42, 10], [-14, -182, -20, -36, 40, 4], [0, -182, 18, -36, 38, -6], [6, -182, 52, -32, 38, -14],
      ])}
      ${locks(c, [[-60, -130, -76, -66, 12, 6, 2], [-22, -138, -30, -70, 10, 2, 2], [40, -138, 62, -74, 12, -6, 2]])}`,
  }),
  perm: (c) => {
    const curl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[0]}" stroke="${c[1]}" stroke-width="2.500"/>${line(`M${x - r * 0.5} ${y + r * 0.1}A${r * 0.55} ${r * 0.55} 0 1 1 ${x + r * 0.35} ${y + r * 0.45}`, c[1], 2.6)}${line(`M${x - r * 0.45} ${y - r * 0.55}Q${x - r * 0.1} ${y - r * 0.85} ${x + r * 0.3} ${y - r * 0.6}`, c[2], 4, 'opacity=".6"')}`;
    return {
      back: [[-118, -20, 34], [118, -20, 34], [-122, 26, 30], [122, 26, 30], [-108, 62, 24], [108, 62, 24]].map((at) => curl(...at)).join(""),
      front: `${dome(c[0], 6, -10)}${[[-112, -62, 30], [112, -62, 30], [-98, -110, 34], [98, -110, 34], [-66, -150, 36], [66, -150, 36], [-22, -172, 36], [26, -172, 36], [-84, -86, 24], [84, -86, 24], [-52, -112, 28], [54, -112, 28], [-16, -124, 28], [20, -124, 28]].map((at) => curl(...at)).join("")}`,
    };
  },
  nape: (c) => ({
    back: `<ellipse cx="0" cy="96" rx="78" ry="44" fill="${c[1]}"/>${shape("M-106 40C-124 -30 -114 -154 0 -178C114 -154 124 -30 106 40C100 62 90 76 78 84H-78C-90 76 -100 62 -106 40Z", c[1])}`,
    front: `${dome(c[0], 2, 26)}
      ${shape("M-30 -182C-92 -170 -118 -90 -108 24C-100 -20 -92 -52 -78 -78C-62 -104 -44 -128 -24 -146Z", c[0])}
      ${locks(c, [[-26, -176, 104, 6, 62, -56], [-24, -176, 96, -34, 48, -44], [-30, -176, -106, 14, 44, 44]])}
      ${lock(-22, -172, 88, -46, 26, -38, c[2])}${lock(-28, -170, -98, -10, 14, 36, c[2])}
      ${line("M-18 -168C30 -150 70 -118 92 -66M-34 -164C-68 -134 -90 -90 -98 -34", c[1], 2.4)}`,
  }),
  slick: (c) => ({
    back: shape("M-104 40C-122 -30 -112 -150 0 -176C112 -150 122 -30 104 40C96 60 84 72 72 80H-72C-84 72 -96 60 -104 40Z", c[1]),
    front: `${shape("M-106 14C-120 -70 -104 -178 4 -184C106 -182 122 -70 106 14C104 -24 98 -58 84 -86C40 -106 -20 -108 -62 -92C-78 -88 -96 -40 -106 14Z", c[0])}
      ${line("M-60 -96C-40 -140 10 -166 60 -160M-30 -104C-6 -138 30 -154 74 -144M6 -106C28 -128 58 -134 88 -118M40 -100C58 -112 76 -110 94 -94", c[1], 3)}
      ${line("M-44 -122C-20 -150 14 -164 46 -164", c[2], 7, 'opacity=".5"')}`,
  }),
  crop: (c) => ({
    back: shape("M-104 30C-122 -40 -112 -150 0 -172C112 -150 122 -40 104 30C96 50 84 62 72 70H-72C-84 62 -96 50 -104 30Z", c[1]),
    front: `${dome(c[0], -1, -20)}
      ${locks(c, [[30, -166, 108, -62, 42, -18], [-40, -164, -108, -58, 42, 18], [6, -170, 84, -76, 40, -16], [-20, -170, -78, -66, 40, 14], [-24, -170, 50, -80, 38, -18], [-34, -168, 10, -78, 36, -12], [-40, -166, -36, -72, 36, -4]])}
      ${locks(c, [[-60, -140, -82, -92, 10, 6, 2], [0, -150, 40, -100, 12, -8, 2], [40, -146, 76, -98, 11, -8, 2], [-28, -148, -10, -98, 9, -4, 2]])}`,
  }),
};

/* --------------------------------------------------------------------- cast */

const lines = (skin, strength) => `<g opacity="${strength}">${line("M-26 74Q-42 84 -45 102M26 74Q42 84 45 102", skin.deep, 3)}${line("M-78 16L-90 10M-78 22L-92 22M78 16L90 10M78 22L92 22", skin.deep, 2.4)}${line("M-34 -92Q0 -98 34 -92M-26 -78Q0 -83 26 -78", skin.deep, 2.4, 'opacity=".7"')}</g>`;

const CAST = {
  taeo: {
    skin: SKIN.sun, iris: "#5b3a26", brow: "#251a1c", lash: 0.2, hair: "bun", tones: ["#33262a", "#1c1418", "#7a5b58"], clothes: "climber", ink: "#c2502d",
    look: { jaw: 0.84, shoulder: 0.98, neck: 0.9, brow: 0.86, lip: 0.4, eye: 0.44, chest: 0, stubble: 0.34, apple: 0.8, flat: 0 },
    over: () => line("M-62 -44L-52 -24", SKIN.sun.base, 4),
  },
  nari: {
    skin: SKIN.porcelain, iris: "#4a3a55", brow: "#3a2836", lash: 0.85, hair: "bob", tones: ["#3a2c40", "#221827", "#8f79a0"], clothes: "tailor", ink: "#b7791a",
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
    skin: SKIN.aged, iris: "#4b3a30", brow: "#a19a98", lash: 0.3, hair: "crop", tones: ["#d6d5d3", "#8f8d92", "#ffffff"], clothes: "captain", ink: "#23374f",
    look: { jaw: 0.52, shoulder: 0.46, neck: 0.46, brow: 0.42, lip: 0.46, eye: 0.4, chest: 0.4, stubble: 0, apple: 0, flat: 0 },
    marks: lines(SKIN.aged, 1),
  },
};

// What stays the same whoever Garam becomes: eyes, a mole, one silver ring.
const GARAM = {
  skin: SKIN.warm, iris: "#8a5428", brow: "#2c1d23", tones: ["#2f2229", "#1a1217", "#7d6170"], ink: "#5f7f74",
  marks: `<circle cx="-62" cy="36" r="3.600" fill="#5d2c22"/>`,
  over: () => `<circle cx="-112" cy="48" r="9" fill="none" stroke="#c3ccd2" stroke-width="4"/>`,
};

export const PEOPLE = [YOU, ...Object.keys(CAST)];
export const hasPortrait = (id) => id === YOU || Object.hasOwn(CAST, id);
export const inkOf = (id) => (id === YOU ? GARAM : CAST[id])?.ink;

/** What the script can dress somebody in, whatever the reader has put on. */
export const outfitsOf = (id) => (id === YOU ? TOPS : []);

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
  const hair = HAIR[mine ? body.hair : face.hair](face.tones);
  const f = frame(look);
  const dressed = { ...face, lash: mine ? 0.12 + look.eye * 0.8 : face.lash, skin, hair: face.tones[1] };
  const turn = `rotate(${ex.head} 0 170)`;
  const throat = neck(dressed, look);
  const p = { skin, key, neck: throat, t: body.t, e: body.e };
  const on = (slot, part) => PIECES[worn[slot]]?.[part]?.(f, p) || "";
  return `<svg class="portrait" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="translate(400 326)">
    <g transform="${turn}">${on("head", "back")}${hair.back}</g>
    ${throat}${CLOTHES[worn.top](f, look, p)}${on("neck", "front")}
    <g transform="${turn}">${head(dressed, look, ex, key)}${on("face", "front")}${hair.front}${face.over ? face.over() : ""}${on("face", "over")}${on("ear", "front")}${on("head", "front")}</g>
  </g></svg>`;
}

export const portrait = (id, options = {}) => (hasPortrait(id) ? draw(id, options, `0 0 ${FIGURE.width} ${FIGURE.height}`) : "");

/** Head and shoulders, for menus. */
export const avatar = (id, options = {}) => (hasPortrait(id) ? draw(id, options, "210 116 380 380") : "");

// Where to look, to see one thing that Garam's wearing.
const CLOSE = { top: "120 440 560 560", head: "240 70 320 320", face: "270 210 260 260", ear: "230 260 340 340", neck: "210 400 380 380" };

/** One thing from the wardrobe, on Garam as they are now: a close look at it. */
export const piece = ({ id, slot }, body = PLAIN) => draw(YOU, { expression: "warm", body: { ...body, worn: { ...body.worn, [slot]: id } } }, CLOSE[slot]);
