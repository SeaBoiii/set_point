// The people, drawn in code on the rig in rig.js.
//
//   portrait("taeo", { expression: "guarded" })          -> SVG, 800 x 1000
//   portrait("you", { expression: "soft", body })        -> Garam, as they are now
//
// `body` comes from bodyOf() in ../body.js. Everyone else has one fixed shape.

import { YOU } from "../engine.js";
import { shapeOf } from "../body.js";
import { EXPRESSIONS, SKIN, frame, head, line, lock, mix, neck, shape } from "./rig.js";

export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);
export const T_INK = "#ff7d45"; // persimmon
export const E_INK = "#6fd9ba"; // celadon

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

/* ------------------------------------------------------------------ clothes */

// `f` is where this body's neck and shoulders fall. See frame() in rig.js.
function torso(f, { pad = 0, rise = 0, loose = 0, open = 30 } = {}) {
  const w = f.wide + pad;
  const [top, tip] = [f.drop - 22 - rise, f.drop + 30 - rise * 1.6];
  const half = (s) => `${s < 0 ? "M" : "L"}${n(s * (f.neck + open))} ${208 - rise * 0.4}`;
  const left = `C${n(-f.neck - open - 26)} ${top - 22} ${n(-w * 0.72)} ${top - 2} ${n(-w * 0.86)} ${n(top + 14)}C${n(-w)} ${tip} ${n(-w - 12 - loose)} ${tip + 70} ${n(-w - 20 - loose)} 470L${n(-w - 26 - loose * 1.4)} 690`;
  const right = `H${n(w + 26 + loose * 1.4)}L${n(w + 20 + loose)} 470C${n(w + 12 + loose)} ${tip + 70} ${n(w)} ${tip} ${n(w * 0.86)} ${n(top + 14)}C${n(w * 0.72)} ${top - 2} ${n(f.neck + open + 26)} ${top - 22} ${n(f.neck + open)} ${208 - rise * 0.4}`;
  return `${half(-1)}${left}${right}Z`;
}
// Shade down the right, the seams of the sleeves, and how the cloth hangs.
function hang(f, { shade, seam, pad = 0, loose = 0, soft = 1 }) {
  const w = f.wide + pad;
  const c = f.chest * soft;
  return `${shape(`M${n(w * 0.5)} ${f.drop - 24}C${n(w * 0.62)} 400 ${n(w * 0.46)} 560 ${n(w * 0.4)} 690H${n(w + 26 + loose * 1.4)}L${n(w + 20 + loose)} 470C${n(w + 12)} ${f.drop + 90} ${n(w)} ${f.drop + 30} ${n(w * 0.86)} ${f.drop - 8}C${n(w * 0.76)} ${f.drop - 24} ${n(w * 0.6)} ${f.drop - 24} ${n(w * 0.5)} ${f.drop - 24}Z`, shade, 'opacity=".9"')}
    ${line(`M${n(-w * 0.8)} 372C${n(-w * 0.76)} 470 ${n(-w * 0.8)} 580 ${n(-w * 0.78)} 690M${n(w * 0.8)} 372C${n(w * 0.76)} 470 ${n(w * 0.8)} 580 ${n(w * 0.78)} 690`, seam, 3)}
    ${line(`M${n(-w * 0.8)} 376Q${n(-w * 0.62)} 392 ${n(-w * 0.5)} 384M${n(w * 0.8)} 376Q${n(w * 0.64)} 394 ${n(w * 0.52)} 386`, seam, 2.6, 'opacity=".7"')}
    ${c > 0.2 ? `${shape(`M${n(-w * 0.66)} 432C${n(-w * 0.5)} ${n(462 + c * 14)} ${n(-w * 0.18)} ${n(464 + c * 12)} 0 440C${n(w * 0.2)} ${n(466 + c * 12)} ${n(w * 0.52)} ${n(464 + c * 14)} ${n(w * 0.68)} 430C${n(w * 0.54)} ${n(494 + c * 10)} ${n(w * 0.14)} 500 0 474C${n(-w * 0.14)} 500 ${n(-w * 0.52)} ${n(494 + c * 10)} ${n(-w * 0.66)} 432Z`, shade, `opacity="${n(c * 0.42)}"`)}` : ""}`;
}
let cut = 0;
const cloth = (f, look, o, over = "") => {
  const d = torso(f, o);
  const id = `c${(cut += 1)}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>${shape(d, o.main)}<g clip-path="url(#${id})">${hang(f, o)}</g>${line(d.slice(0, -1), o.seam, 3)}${over}`;
};
/** Skin showing at the neck, with the shade of the neck carried on down it. */
const bare = (f, p, d) => {
  const id = `c${(cut += 1)}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>${shape(d, p.skin.base)}<g clip-path="url(#${id})">${shape(`M${n(f.neck * 0.48)} 200C${n(f.neck * 0.5)} 236 ${n(f.neck * 0.3)} 270 0 400H400V200Z`, p.skin.shade, 'opacity=".75"')}</g>`;
};

/** The implant sits under the skin below the left collarbone, and shows its colours. */
const implant = (f, t, e, y = 286) => `<g transform="translate(${n(-f.neck - 34)} ${y})"><rect x="-17" y="-8" width="34" height="16" rx="8" fill="#fff" opacity=".28"/><circle cx="-7" cy="0" r="${n(3 + t / 24)}" fill="${T_INK}"/><circle cx="7" cy="0" r="${n(3 + e / 24)}" fill="${E_INK}"/></g>`;

const crew = (f, rim, fill, y = 250) => `${shape(`M${n(-f.neck - 32)} 206C${n(-f.neck - 18)} ${y + 34} ${n(f.neck + 18)} ${y + 34} ${n(f.neck + 32)} 206L${n(f.neck + 42)} 214C${n(f.neck + 26)} ${y + 58} ${n(-f.neck - 26)} ${y + 58} ${n(-f.neck - 42)} 214Z`, rim)}${fill || ""}`;
const vee = (f, p, deep, y) => bare(f, p, `M${n(-f.neck - 31)} 204L-6 ${y}H6L${n(f.neck + 31)} 204Z`) + line(`M${n(-f.neck - 6)} 254Q-34 250 -14 262M${n(f.neck + 6)} 256Q36 250 16 262`, deep, 3, 'opacity=".6"');

const CLOTHES = {
  // The one you arrive in: a line 2 souvenir, washed until it's soft.
  tee: (f, look, p) => cloth(f, look, { main: "#e6e8de", shade: "#bcc5bc", seam: "#7d8a83", loose: 6 },
    `${neckHole(f, p)}${crew(f, "#cdd4ca")}<g transform="translate(0 420)"><circle r="33" fill="none" stroke="#3f9e6c" stroke-width="11"/><text y="13" text-anchor="middle" font-family="Do Hyeon, sans-serif" font-size="38" fill="#3f9e6c">2</text></g>${line("M-120 560Q-90 600 -96 660M112 540Q90 590 100 660", "#8b978f", 3, 'opacity=".6"')}`),
  gown: (f, look, p) => cloth(f, look, { main: "#c9ddd2", shade: "#9dbcae", seam: "#5f8577", loose: 12 },
    `${vee(f, p, p.skin.deep, 372)}${shape(`M${n(-f.neck - 36)} 202L18 392L4 412L${n(-f.neck - 56)} 210Z`, "#e7f1ea")}${shape(`M${n(f.neck + 36)} 202L-12 384L-2 404L${n(f.neck + 56)} 210Z`, "#d6e6dc")}${implant(f, p.t, p.e)}
    ${line("M6 404L92 470M8 404L60 520", "#5f8577", 7)}<g fill="#7fa696" opacity=".7">${[[-120, 430], [-70, 520], [-130, 600], [-20, 600], [40, 640], [-60, 450], [90, 560]].map(([x, y]) => `<path d="M${x} ${y}q7 -12 14 0q-7 12 -14 0Z"/>`).join("")}</g>`),
  sharp: (f, look, p) => cloth(f, look, { main: "#2f3d4c", shade: "#1f2a37", seam: "#12181f", pad: 22, rise: 10, soft: 0.5 },
    `${shape(`M${n(-f.neck - 30)} 204L-74 690H78L${n(f.neck + 30)} 204Z`, "#efe9dc")}${bare(f, p, `M${n(-f.neck - 32)} 204C${-f.neck} 262 ${f.neck} 262 ${n(f.neck + 32)} 204Z`)}${crew(f, "#d8cfbd", "", 232)}
    ${shape(`M${n(-f.neck - 40)} 196L${n(-f.wide * 0.58)} 330L${n(-f.wide * 0.42)} 366L-66 690H-92L${n(-f.wide * 0.7)} 340Z`, "#3d4e60")}${shape(`M${n(-f.neck - 34)} 198L${n(-f.wide * 0.6)} 336L${n(-f.wide * 0.4)} 358L-58 690L-40 600Z`, "#3d4e60", 'stroke="#12181f" stroke-width="3"')}
    ${shape(`M${n(f.neck + 34)} 198L${n(f.wide * 0.6)} 336L${n(f.wide * 0.4)} 358L62 690L44 600Z`, "#2a3746", 'stroke="#12181f" stroke-width="3"')}
    ${line(`M${n(-f.wide * 0.86)} ${f.drop - 8}L${n(-f.wide * 0.94)} 330`, T_INK, 3, 'stroke-dasharray="9 8"')}${implant(f, p.t, p.e, 236)}`),
  drape: (f, look, p) => cloth(f, look, { main: "#8fbba8", shade: "#668f7f", seam: "#3a5c50", loose: 14 },
    `${vee(f, p, p.skin.deep, 336)}${shape(`M${n(f.neck + 34)} 200C${n(f.neck + 6)} 280 -10 350 -86 420L-104 398C-40 340 ${n(f.neck - 34)} 260 ${n(f.neck + 8)} 178Z`, "#d9e8df", 'stroke="#3a5c50" stroke-width="2"')}
    ${shape(`M${n(-f.neck - 34)} 200C${n(-f.neck - 6)} 290 34 380 112 440L132 412C66 356 ${n(-f.neck + 34)} 270 ${n(-f.neck - 8)} 178Z`, "#fbf8ef", 'stroke="#3a5c50" stroke-width="2.500"')}
    ${shape(`M${n(-f.neck - 40)} 208C${n(-f.neck - 14)} 306 26 398 104 458L112 440C34 380 ${n(-f.neck - 6)} 290 ${n(-f.neck - 34)} 200Z`, "#4f7a6b")}
    <g stroke="#a43f22" stroke-width="2.500">${shape("M104 430C120 480 96 580 112 690H146C138 590 150 500 128 432Z", "#ef8a5a")}${shape("M112 436C84 500 74 560 60 640L92 652C106 580 124 510 128 444Z", "#e2703d")}${shape("M88 424C100 404 134 404 142 424C140 448 98 452 88 424Z", "#f39a6c")}</g>${implant(f, p.t, p.e, 232)}`),
  split: (f, look, p) => cloth(f, look, { main: "#8fbba8", shade: "#668f7f", seam: "#2b4540", loose: 6 },
    `<clipPath id="${p.key}c"><path d="${torso(f, { pad: 18, rise: 10 })}"/></clipPath><g clip-path="url(#${p.key}c)">${shape("M30 150C-10 300 70 420 10 690H-330V150Z", "#2f3d4c")}${shape("M-330 400V690H-150C-170 600 -160 480 -178 380Z", "#253241")}</g>
    ${line(torso(f, { pad: 18, rise: 10 }).split("H")[0], "#12181f", 3)}
    ${bare(f, p, `M${n(-f.neck - 30)} 200C${n(-f.neck - 12)} 300 -20 330 10 340C40 320 ${n(f.neck + 14)} 290 ${n(f.neck + 30)} 200Z`)}
    ${shape(`M${n(f.neck + 36)} 198C${n(f.neck + 10)} 280 40 330 -4 372L16 402C70 350 ${n(f.neck + 40)} 290 ${n(f.neck + 62)} 212Z`, "#fbf8ef", 'stroke="#2b4540" stroke-width="2.500"')}
    ${shape(`M${n(-f.neck - 36)} 198L${n(-f.wide * 0.56)} 326L${n(-f.wide * 0.36)} 352L6 400C-20 330 ${n(-f.neck - 12)} 280 ${n(-f.neck - 36)} 198Z`, "#3d4e60", 'stroke="#12181f" stroke-width="3"')}
    ${line("M10 402C44 500 34 600 14 690", "#e8743f", 5)}${line("M22 402C56 500 46 600 26 690", "#fbf8ef", 2, 'stroke-dasharray="9 8"')}${implant(f, p.t, p.e, 244)}`),
  hide: (f, look, p) => `${shape(`M${n(-f.wide * 0.66)} 262C${n(-f.wide * 0.7)} 150 -90 92 0 92C90 92 ${n(f.wide * 0.7)} 150 ${n(f.wide * 0.66)} 262Z`, "#6e6a80")}${p.neck}${cloth(f, look, { main: "#8a869c", shade: "#6b677e", seam: "#46425a", loose: 34, pad: 14, soft: 0.2 },
    `${bare(f, p, `M${n(-f.neck - 40)} 200C${n(-f.neck - 30)} 290 -30 330 0 342C30 330 ${n(f.neck + 30)} 290 ${n(f.neck + 40)} 200Z`)}${shape(`M${n(-f.neck - 60)} 176C${n(-f.neck - 66)} 290 -40 352 0 366C40 352 ${n(f.neck + 66)} 290 ${n(f.neck + 60)} 176L${n(f.neck + 24)} 190C${n(f.neck + 22)} 270 26 310 0 322C-26 310 ${n(-f.neck - 22)} 270 ${n(-f.neck - 24)} 190Z`, "#9b97ad", 'stroke="#46425a" stroke-width="3"')}
    ${line("M0 366V690", "#46425a", 4)}${line("M-30 356C-36 420 -30 450 -34 490M30 356C36 410 32 440 38 470", "#e9e6f2", 5)}${line("M-150 600Q-100 560 -60 620M150 600Q110 560 66 620", "#46425a", 3, 'opacity=".7"')}`)}`,

  // Everyone else's.
  climber: (f, look, p) => cloth(f, look, { main: "#59606b", shade: "#434954", seam: "#262a33", loose: 8, soft: 0 },
    `${neckHole(f, p, 60)}${shape(`M${n(-f.neck - 26)} 208C${-f.neck} 330 ${f.neck} 330 ${n(f.neck + 26)} 208L${n(f.wide * 0.52)} ${f.drop - 24}L80 690H-80L${n(-f.wide * 0.52)} ${f.drop - 24}Z`, "#c2502d")}${bare(f, p, `M${n(-f.neck - 26)} 206C${n(-f.neck - 4)} 316 ${n(f.neck + 4)} 316 ${n(f.neck + 26)} 206Z`)}${line(`M${n(-f.neck - 26)} 206C${n(-f.neck - 4)} 316 ${n(f.neck + 4)} 316 ${n(f.neck + 26)} 206`, "#8d3318", 5)}
    ${line("M-34 256Q-54 250 -84 258M34 258Q56 250 88 258", p.skin.deep, 3)}${shape(`M${n(-f.neck - 40)} 200L${n(-f.wide * 0.5)} ${f.drop - 24}L-104 690H-84L${n(-f.wide * 0.36)} 340Z`, "#6d7581", 'stroke="#262a33" stroke-width="3"')}${shape(`M${n(f.neck + 40)} 200L${n(f.wide * 0.5)} ${f.drop - 24}L108 690H86L${n(f.wide * 0.36)} 340Z`, "#4d5460", 'stroke="#262a33" stroke-width="3"')}
    <g fill="#fff" opacity=".5"><path d="M-190 330q30 -14 44 14q-10 26 -34 20q-20 -14 -10 -34Z"/><circle cx="-128" cy="352" r="7"/><circle cx="-206" cy="380" r="5"/></g>`),
  tailor: (f, look, p) => cloth(f, look, { main: "#d99a2b", shade: "#ad7318", seam: "#6b430d", loose: 12 },
    `${shape(`M${n(-f.neck - 30)} 206L-46 690H50L${n(f.neck + 30)} 206Z`, "#fff6e4")}${bare(f, p, `M${n(-f.neck - 30)} 206C${-f.neck} 286 ${f.neck} 286 ${n(f.neck + 30)} 206Z`)}${line("M-16 254Q-34 248 -62 254M16 254Q36 248 64 254", p.skin.deep, 3)}
    ${line(`M${n(-f.neck - 32)} 204C-70 340 -54 480 -56 690M${n(f.neck + 32)} 204C74 340 60 480 62 690`, "#6b430d", 4)}
    <g>${line(`M${n(-f.neck - 40)} 196C-104 330 -120 440 -108 560M${n(f.neck + 40)} 196C108 330 124 420 118 500`, "#6b430d", 21)}${line(`M${n(-f.neck - 40)} 196C-104 330 -120 440 -108 560M${n(f.neck + 40)} 196C108 330 124 420 118 500`, "#f6e58c", 17)}<path d="M${n(-f.neck - 40)} 196C-104 330 -120 440 -108 560M${n(f.neck + 40)} 196C108 330 124 420 118 500" fill="none" stroke="#6b430d" stroke-width="17" stroke-dasharray="2.500 15"/></g>
    <g stroke="#6b2a1c" stroke-width="2">${shape("M-176 372a22 20 0 1 0 44 0a22 20 0 1 0 -44 0Z", "#cf4b38")}</g>${line("M-164 366l-8 -24M-154 362l0 -28M-144 366l10 -24", "#e9edf0", 2.6)}<circle cx="-172" cy="341" r="4" fill="#6fd9ba"/><circle cx="-154" cy="333" r="4" fill="#ffd36a"/><circle cx="-134" cy="341" r="4" fill="#fff"/>`),
  varsity: (f, look, p) => cloth(f, look, { main: "#f0ece2", shade: "#cfc7ba", seam: "#54485e", loose: 20, soft: 0 },
    `${neckHole(f, p)}${shape(`M${n(-f.neck - 40)} 208L${n(-f.wide * 0.76)} ${f.drop - 14}L${n(-f.wide * 0.76)} 690H${n(f.wide * 0.76)}L${n(f.wide * 0.76)} ${f.drop - 14}L${n(f.neck + 40)} 208L${n(f.neck + 24)} 236H${n(-f.neck - 24)}Z`, "#4d3f73")}${shape(`M${n(-f.neck - 30)} 206L-40 690H44L${n(f.neck + 30)} 206C${f.neck} 262 ${-f.neck} 262 ${n(-f.neck - 30)} 206Z`, "#262130")}${crew(f, "#393247")}
    ${shape(`M${n(-f.neck - 48)} 194C${n(-f.neck - 40)} 280 -60 330 -48 352L-30 340C-40 300 ${n(-f.neck - 10)} 260 ${n(-f.neck - 26)} 200Z`, "#ffcf5c", 'stroke="#54485e" stroke-width="2"')}${shape(`M${n(f.neck + 48)} 194C${n(f.neck + 40)} 280 60 330 50 352L34 340C42 300 ${n(f.neck + 10)} 260 ${n(f.neck + 26)} 200Z`, "#e0ab36", 'stroke="#54485e" stroke-width="2"')}
    <text x="-108" y="452" text-anchor="middle" font-family="Do Hyeon, sans-serif" font-size="74" fill="#ffcf5c">H</text>${line("M-46 352V690M50 352V690", "#2d2445", 3)}`),
  market: (f, look, p) => cloth(f, look, { main: "#b9566b", shade: "#93404f", seam: "#57202c", loose: 14 },
    `<g fill="#f3c5b8" opacity=".85">${[[-190, 380], [-150, 470], [-200, 560], [180, 400], [206, 500], [170, 590], [-160, 650], [-96, 292], [104, 296]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-11" rx="7" ry="10" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#ffd97a"/></g>`).join("")}</g>${neckHole(f, p)}${crew(f, "#93404f")}
    ${shape("M-118 380C-60 366 60 366 122 380L144 690H-140Z", "#2f6b62", 'stroke="#1a3f3a" stroke-width="3"')}${line("M-112 380L-72 262M116 380L78 262", "#2f6b62", 20)}${line("M-112 380L-72 262M116 380L78 262", "#1a3f3a", 2, 'stroke-dasharray="7 7"')}${shape("M-74 520H78V620C78 640 66 650 50 650H-46C-62 650 -74 640 -74 620Z", "#25574f", 'stroke="#1a3f3a" stroke-width="3"')}<path d="M40 640l12 -150" stroke="#d9c3a0" stroke-width="9" stroke-linecap="round"/><ellipse cx="54" cy="478" rx="15" ry="21" fill="#e6d3b3"/>`),
  coat: (f, look, p) => cloth(f, look, { main: "#f7f6f1", shade: "#cfd6d6", seam: "#7b8a90", loose: 10 },
    `${shape(`M${n(-f.neck - 30)} 206L-60 690H64L${n(f.neck + 30)} 206Z`, "#2c5f66")}${bare(f, p, `M${n(-f.neck - 30)} 206L0 320L${n(f.neck + 30)} 206Z`)}${shape(`M${n(-f.neck - 34)} 198L-52 316L0 332L${n(-f.neck - 8)} 214Z`, "#3b7780")}${shape(`M${n(f.neck + 34)} 198L54 316L0 332L${n(f.neck + 8)} 214Z`, "#34696f")}${line("M0 336V690", "#1c4349", 3)}
    ${shape(`M${n(-f.neck - 44)} 196L${n(-f.wide * 0.6)} 346L${n(-f.wide * 0.42)} 372L-62 690H-90L${n(-f.wide * 0.68)} 350Z`, "#ffffff", 'stroke="#7b8a90" stroke-width="3"')}${shape(`M${n(f.neck + 44)} 196L${n(f.wide * 0.6)} 346L${n(f.wide * 0.42)} 372L66 690H94L${n(f.wide * 0.68)} 350Z`, "#e3e8e6", 'stroke="#7b8a90" stroke-width="3"')}
    <rect x="96" y="470" width="68" height="92" rx="6" fill="#fff" stroke="#7b8a90" stroke-width="3"/><rect x="108" y="484" width="44" height="34" fill="${E_INK}"/>${line("M108 532H150M108 546H136", "#7b8a90", 4)}`),
  suit: (f, look, p) => cloth(f, look, { main: "#b9b7bd", shade: "#929099", seam: "#4e4c57", pad: 8, rise: 4, soft: 0 },
    `${shape(`M${n(-f.neck - 34)} 214L${-f.neck + 4} 150L${f.neck - 4} 150L${n(f.neck + 34)} 214L20 300H-20Z`, "#f6f5f3")}${shape(`M${n(-f.neck - 20)} 164C${n(-f.neck - 20)} 220 -24 262 0 280V690H-20C-60 520 -90 380 ${n(-f.neck - 48)} 204Z`, "#c9c7cd", 'stroke="#4e4c57" stroke-width="2.500"')}${shape(`M${n(f.neck + 20)} 164C${n(f.neck + 20)} 220 24 262 0 280V690H24C64 520 92 380 ${n(f.neck + 48)} 204Z`, "#a5a3ac", 'stroke="#4e4c57" stroke-width="2.500"')}${line("M0 286V690", "#4e4c57", 3)}<g transform="translate(-104 384)"><path d="M0 -13C9 -2 12 4 12 9A12 12 0 0 1 -12 9C-12 4 -9 -2 0 -13Z" fill="${E_INK}" stroke="#4e4c57" stroke-width="2"/></g>`),
  captain: (f, look, p) => cloth(f, look, { main: "#23374f", shade: "#162438", seam: "#0b1422", loose: 8 },
    `${shape(`M${n(-f.neck - 40)} 200L-40 690H44L${n(f.neck + 40)} 200Z`, "#e9e2d2")}${line(`M-44 300H48M-46 336H50M-46 372H50M-46 408H50M-46 444H50M-46 480H50M-46 516H50M-46 552H50M-46 588H50M-46 624H50`, "#c05a3c", 9)}${shape(`M${n(-f.neck - 34)} 202C${n(-f.neck - 16)} 274 ${n(f.neck + 16)} 274 ${n(f.neck + 34)} 202C${n(f.neck + 8)} 180 ${f.neck + 4} 150 ${f.neck + 4} 130H${-f.neck - 4}C${-f.neck - 4} 150 ${n(-f.neck - 8)} 180 ${n(-f.neck - 34)} 202Z`, "#efe8d8", 'stroke="#a99f8a" stroke-width="3"')}${line(`M${n(-f.neck - 14)} 186Q0 226 ${n(f.neck + 14)} 186`, "#a99f8a", 3)}
    ${shape(`M${n(-f.neck - 46)} 194L${n(-f.wide * 0.62)} 350L${n(-f.wide * 0.4)} 372L-52 690H-90L${n(-f.wide * 0.7)} 350Z`, "#2e4664", 'stroke="#0b1422" stroke-width="3"')}${shape(`M${n(f.neck + 46)} 194L${n(f.wide * 0.62)} 350L${n(f.wide * 0.4)} 372L56 690H94L${n(f.wide * 0.7)} 350Z`, "#263b56", 'stroke="#0b1422" stroke-width="3"')}
    <g fill="#e7bd5b" stroke="#7c5a17" stroke-width="2"><circle cx="-104" cy="450" r="10"/><circle cx="-98" cy="530" r="10"/><circle cx="-92" cy="610" r="10"/><circle cx="108" cy="450" r="10"/><circle cx="102" cy="530" r="10"/><circle cx="96" cy="610" r="10"/></g>`),
};
function neckHole(f, p, extra = 40) {
  return bare(f, p, `M${n(-f.neck - 32)} 206C${n(-f.neck - 18)} ${244 + extra} ${n(f.neck + 18)} ${244 + extra} ${n(f.neck + 32)} 206Z`)
    + line("M-16 256Q-36 250 -64 256M16 256Q38 250 66 256", p.skin.deep, 3, 'opacity=".7"');
}

/* --------------------------------------------------------------------- cast */

const glasses = (color, width = 5) => `${both((s) => `<rect x="${s * 47 - 36}" y="-20" width="72" height="50" rx="20" fill="#fff" fill-opacity=".14" stroke="${color}" stroke-width="${width}"/>`)}${line("M-12 0Q0 -8 12 0M-83 -4L-104 -10M83 -4L104 -10", color, width)}`;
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

/** What somebody can wear besides their usual clothes. */
export const outfitsOf = (id) => (id === YOU ? ["tee", "gown", "sharp", "drape", "split", "hide"] : []);

/* ------------------------------------------------------------------- render */

const PLAIN = { frame: "a", t: 20, e: 20, hair: "mid", clothes: "tee" };
let uid = 0;

function draw(id, { expression = "neutral", outfit = "", body = PLAIN }, box) {
  const ex = EXPRESSIONS[expression] || EXPRESSIONS.neutral;
  const key = `f${(uid += 1)}`;
  const mine = id === YOU;
  const look = mine ? shapeOf(body) : CAST[id].look;
  const face = mine ? { ...GARAM, lash: 0.12 + look.eye * 0.8 } : CAST[id];
  const tones = mine ? GARAM.tones : face.tones;
  // With nothing in either tube, some colour goes too.
  const skin = look.flat ? Object.fromEntries(Object.entries(face.skin).map(([part, hex]) => [part, part === "line" ? hex : mix(hex, "#c9bdb8", look.flat * 0.34)])) : face.skin;
  const hair = HAIR[mine ? body.hair : face.hair](tones);
  const f = frame(look);
  const wear = CLOTHES[mine ? (outfitsOf(YOU).includes(outfit) ? outfit : body.clothes) : face.clothes];
  const dressed = { ...face, skin, hair: tones[1] };
  const turn = `rotate(${ex.head} 0 170)`;
  const throat = neck(dressed, look);
  return `<svg class="portrait" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="translate(400 326)">
    <g transform="${turn}">${hair.back}</g>
    ${throat}${wear(f, look, { skin, key, neck: throat, t: body.t, e: body.e })}
    <g transform="${turn}">${head(dressed, look, ex, key)}${hair.front}${face.over ? face.over() : ""}</g>
  </g></svg>`;
}

export const portrait = (id, options = {}) => (hasPortrait(id) ? draw(id, options, `0 0 ${FIGURE.width} ${FIGURE.height}`) : "");

/** Head and shoulders, for menus. */
export const avatar = (id, options = {}) => (hasPortrait(id) ? draw(id, options, "210 116 380 380") : "");
