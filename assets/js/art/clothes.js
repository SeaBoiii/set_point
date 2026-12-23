// What people wear, drawn on the rig in rig.js. Clothes go over the neck and
// shoulders that a body has, so the same jacket hangs differently on each.

import { line, shape } from "./rig.js";

export const T_INK = "#ff7d45"; // persimmon
export const E_INK = "#6fd9ba"; // celadon

const n = (v) => Math.round(v * 10) / 10;
const both = (fn) => [-1, 1].map(fn).join("");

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

/** A pattern that stops at the edge of the cloth, with its outline put back. */
const printed = (f, p, o, inner) => {
  const id = `c${(cut += 1)}`;
  return `<clipPath id="${id}"><path d="${torso(f, o)}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
};
const crew = (f, rim, fill, y = 250) => `${shape(`M${n(-f.neck - 32)} 206C${n(-f.neck - 18)} ${y + 34} ${n(f.neck + 18)} ${y + 34} ${n(f.neck + 32)} 206L${n(f.neck + 42)} 214C${n(f.neck + 26)} ${y + 58} ${n(-f.neck - 26)} ${y + 58} ${n(-f.neck - 42)} 214Z`, rim)}${fill || ""}`;
const vee = (f, p, deep, y) => bare(f, p, `M${n(-f.neck - 31)} 204L-6 ${y}H6L${n(f.neck + 31)} 204Z`) + line(`M${n(-f.neck - 6)} 254Q-34 250 -14 262M${n(f.neck + 6)} 256Q36 250 16 262`, deep, 3, 'opacity=".6"');

export const CLOTHES = {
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

  // From the shops. Each has its name in data/story.json, under `wardrobe`.
  stripes: (f, look, p) => cloth(f, look, { main: "#f3eee0", shade: "#cfc8b6", seam: "#6d685c", loose: 8 },
    `${printed(f, p, { loose: 8 }, [300, 348, 396, 444, 492, 540, 588, 636].map((y) => line(`M-340 ${y + 12}Q0 ${y - 12} 340 ${y + 12}`, "#274060", 15)).join(""))}${bare(f, p, `M${n(-f.neck - 44)} 208C${n(-f.neck - 10)} 256 ${n(f.neck + 10)} 256 ${n(f.neck + 44)} 208Z`)}${line(`M${n(-f.neck - 46)} 208C${n(-f.neck - 10)} 260 ${n(f.neck + 10)} 260 ${n(f.neck + 46)} 208`, "#274060", 8)}${line("M-16 240Q-36 236 -64 242M16 240Q38 236 66 242", p.skin.deep, 3, 'opacity=".5"')}`),
  rugby: (f, look, p) => cloth(f, look, { main: "#2c6b52", shade: "#1f4d3b", seam: "#12291f", loose: 16, pad: 4 },
    `${printed(f, p, { loose: 16, pad: 4 }, `<path d="M-340 316Q0 296 340 316V396Q0 376 -340 396Z" fill="#e8a13c"/><path d="M-340 476Q0 456 340 476V556Q0 536 -340 556Z" fill="#e8a13c"/><path d="M-340 636Q0 616 340 636V720H-340Z" fill="#e8a13c"/>${hang(f, { shade: "#12291f", seam: "#12291f", pad: 4, loose: 16 }).replace('opacity=".9"', 'opacity=".28"')}`)}${bare(f, p, `M${n(-f.neck - 28)} 204L-8 306H8L${n(f.neck + 28)} 204Z`)}
    ${shape("M-15 296H15V420H-15Z", "#f6f0e2", 'stroke="#12291f" stroke-width="2.500"')}<circle cx="0" cy="350" r="5" fill="#c9bfa8"/><circle cx="0" cy="392" r="5" fill="#c9bfa8"/>
    ${both((s) => shape(`M${n(s * (f.neck + 20))} 176L${n(s * (f.neck + 48))} 214L${s * 62} 306L${s * 6} 304Z`, s < 0 ? "#fbf6ea" : "#e6dec9", 'stroke="#12291f" stroke-width="2.500"'))}`),
  knit: (f, look, p) => cloth(f, look, { main: "#f0a9a4", shade: "#d98682", seam: "#8d4644", loose: 16 },
    `${printed(f, p, { loose: 16 }, `<g stroke="#d98682" stroke-width="3" opacity=".6">${[-250, -210, -170, -130, -90, 90, 130, 170, 210, 250].map((x) => `<path d="M${x} 250V690"/>`).join("")}</g>`)}${shape(`M${n(-f.neck - 30)} 206L-34 400V690H34V400L${n(f.neck + 30)} 206Z`, "#fffaf0")}${bare(f, p, `M${n(-f.neck - 30)} 206C${-f.neck} 280 ${f.neck} 280 ${n(f.neck + 30)} 206Z`)}${line("M-16 250Q-36 244 -62 250M16 250Q38 244 64 250", p.skin.deep, 3, 'opacity=".6"')}
    ${line(`M${n(-f.neck - 36)} 206C-74 320 -40 384 -36 420V690M${n(f.neck + 36)} 206C74 320 40 384 36 420V690`, "#fffaf0", 20)}${line(`M${n(-f.neck - 47)} 208C-86 326 -52 388 -47 420V690M${n(f.neck + 47)} 208C86 326 52 388 47 420V690`, "#8d4644", 2.5)}
    ${[440, 510, 580, 650].map((y) => `<circle cx="36" cy="${y}" r="8" fill="#fff" stroke="#c9a9a0" stroke-width="2"/>`).join("")}
    ${[[-128, 420, -8], [-176, 566, 10], [132, 520, 12], [184, 380, -10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(1.35)"><path d="M0 24C-20 10 -20 -8 -8 -10Q0 -10 0 -6Q0 -10 8 -10C20 -8 20 10 0 24Z" fill="#cf3340"/><path d="M-11 -10Q-4 -18 0 -9Q4 -18 11 -10Q4 -4 0 -7Q-4 -4 -11 -10Z" fill="#3f8a5a"/><g fill="#ffe9b0"><circle cx="-6" cy="2" r="1.500"/><circle cx="6" cy="2" r="1.500"/><circle cx="0" cy="8" r="1.500"/><circle cx="0" cy="16" r="1.500"/></g></g>`).join("")}`),
  welder: (f, look, p) => cloth(f, look, { main: "#a9713a", shade: "#7e5024", seam: "#3a220e", pad: 20, rise: 8, loose: 14, soft: 0.3 },
    `${shape(`M${n(-f.neck - 30)} 206L-46 690H40L${n(f.neck + 30)} 206Z`, "#30363d")}${bare(f, p, `M${n(-f.neck - 30)} 206C${-f.neck} 276 ${f.neck} 276 ${n(f.neck + 30)} 206Z`)}${crew(f, "#454d56", "", 240)}
    ${shape(`M${n(-f.neck - 20)} 150L${n(-f.neck - 58)} 214L-86 344L-52 690H-22L-40 330L${n(-f.neck - 6)} 226Z`, "#ff7d45", 'stroke="#3a220e" stroke-width="2.500"')}${shape(`M${n(f.neck + 20)} 150L${n(f.neck + 58)} 214L92 344L58 690H32L52 330L${n(f.neck + 6)} 226Z`, "#d9602c", 'stroke="#3a220e" stroke-width="2.500"')}
    ${shape(`M${n(-f.neck - 28)} 154L${n(-f.neck - 66)} 212L-106 350L-66 690H-54L-88 344L${n(-f.neck - 50)} 224Z`, "#8c5a2b", 'stroke="#3a220e" stroke-width="2.500"')}${shape(`M${n(f.neck + 28)} 154L${n(f.neck + 66)} 212L112 350L72 690H60L94 344L${n(f.neck + 50)} 224Z`, "#744a22", 'stroke="#3a220e" stroke-width="2.500"')}
    ${both((s) => `${shape(`M${s * 118} 430H${s * 196}V540H${s * 118}Z`, s < 0 ? "#b67d44" : "#8c5a2b", 'stroke="#3a220e" stroke-width="3"')}${shape(`M${s * 112} 424H${s * 202}V452L${s * 157} 470L${s * 112} 452Z`, s < 0 ? "#c08850" : "#966234", 'stroke="#3a220e" stroke-width="3"')}<circle cx="${s * 157}" cy="454" r="6" fill="#d9dde0" stroke="#3a220e" stroke-width="2"/>`)}
    ${line(`M${n(-f.wide * 0.9)} ${f.drop}L${n(-f.wide * 0.5)} ${f.drop - 24}M${n(f.wide * 0.9)} ${f.drop}L${n(f.wide * 0.5)} ${f.drop - 24}`, "#f3dfc0", 2.5, 'stroke-dasharray="8 6" opacity=".8"')}<g fill="#3a220e" opacity=".5"><circle cx="-206" cy="600" r="5"/><circle cx="-190" cy="616" r="3"/><circle cx="196" cy="630" r="6"/></g>`),
  black: (f, look, p) => cloth(f, look, { main: "#262932", shade: "#171920", seam: "#07080b", pad: 26, rise: 12, soft: 0.4 },
    `${shape(`M${n(-f.neck - 32)} 206L-20 470H26L${n(f.neck + 32)} 206Z`, "#f8f7f3")}${bare(f, p, `M${n(-f.neck - 24)} 190L0 262L${n(f.neck + 24)} 190Z`)}
    ${shape("M-20 262L0 250L22 262L14 292L34 440L4 482L-26 440L-12 292Z", "#c9460f", 'stroke="#5c1d04" stroke-width="2.500"')}${line("M-12 292Q0 300 14 292", "#5c1d04", 2.5)}
    ${both((s) => shape(`M${n(s * (f.neck + 4))} 166L${n(s * (f.neck + 34))} 208L${s * 46} 306L0 254Z`, s < 0 ? "#fff" : "#e8e8ea", 'stroke="#07080b" stroke-width="2.500"'))}
    ${shape(`M${n(-f.neck - 40)} 196L${n(-f.wide * 0.68)} 300L${n(-f.wide * 0.78)} 336L${n(-f.wide * 0.58)} 350L44 520V690H-60Z`, "#363a45", 'stroke="#07080b" stroke-width="3"')}${shape(`M${n(f.neck + 40)} 196L${n(f.wide * 0.68)} 300L${n(f.wide * 0.78)} 336L${n(f.wide * 0.58)} 350L-22 520V690H70Z`, "#2d303a", 'stroke="#07080b" stroke-width="3"')}
    <g fill="#d8b45e" stroke="#5c4412" stroke-width="2"><circle cx="-62" cy="560" r="9"/><circle cx="64" cy="560" r="9"/><circle cx="-62" cy="640" r="9"/><circle cx="64" cy="640" r="9"/></g>${line("M126 438L186 430", "#f8f7f3", 9)}`),
  bow: (f, look, p) => cloth(f, look, { main: "#fbf3e6", shade: "#e2d2bf", seam: "#86705d", loose: 20, pad: 6 },
    `${line("M0 330V690", "#d5c2ac", 3)}${[430, 500, 570, 640].map((y) => `<circle cx="0" cy="${y}" r="6" fill="#fff" stroke="#c0a88e" stroke-width="2"/>`).join("")}
    ${shape(`M${-f.neck - 5} 146C${n(-f.neck - 6)} 180 ${n(-f.neck - 20)} 200 ${n(-f.neck - 40)} 212C-40 262 40 262 ${n(f.neck + 40)} 212C${n(f.neck + 20)} 200 ${n(f.neck + 6)} 180 ${f.neck + 5} 146C${f.neck * 0.5} 178 ${-f.neck * 0.5} 178 ${-f.neck - 5} 146Z`, "#f4e6d3", 'stroke="#86705d" stroke-width="3"')}
    <g stroke="#86705d" stroke-width="3">${shape("M-8 262C-50 330 -96 400 -92 500L-40 484C-34 400 -8 340 10 280Z", "#f4e6d3")}${shape("M10 262C40 330 82 390 86 476L36 466C34 400 6 340 -6 280Z", "#e9d8c2")}${shape("M0 250C-60 196 -152 206 -146 256C-150 306 -60 312 0 264Z", "#fffaf0")}${shape("M0 250C60 196 152 206 146 256C150 306 60 312 0 264Z", "#f4e6d3")}${shape("M-24 232H24C32 250 32 268 24 284H-24C-32 268 -32 250 -24 232Z", "#fffaf0")}</g>${line("M-40 252Q-90 236 -124 252M40 252Q90 236 124 252", "#c8b196", 3)}`),
  collar: (f, look, p) => cloth(f, look, { main: "#1f4a4a", shade: "#143434", seam: "#071a1a", loose: 10 },
    `${bare(f, p, `M${n(-f.neck - 30)} 204C${-f.neck} 262 ${f.neck} 262 ${n(f.neck + 30)} 204Z`)}
    <g stroke="#8f8773" stroke-width="2.500">${both((s) => shape(`M${s * 2} 248C${s * 40} 244 ${n(s * (f.neck + 10))} 226 ${n(s * (f.neck + 32))} 200L${n(s * f.wide * 0.8)} ${f.drop + 6}${[0, 1, 2, 3, 4, 5].map((i) => { const [x0, y0, x1, y1] = [f.wide * 0.8, f.drop + 6, 4, 372]; const at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 52]; const [x, y] = at((i + 1) / 6); const [mx, my] = at((i + 0.5) / 6); return `Q${n(s * (mx + 20))} ${n(my + 40)} ${n(s * x)} ${n(y)}`; }).join("")}Z`, s < 0 ? "#fffcf3" : "#ece5d4"))}</g>
    <g fill="#8f8773" opacity=".55">${both((s) => [[0.62, 292], [0.46, 326], [0.3, 344], [0.16, 340], [0.5, 280], [0.32, 298]].map(([k, y]) => `<circle cx="${n(s * f.wide * k)}" cy="${y}" r="5"/>`).join(""))}</g>
    ${[430, 490, 550, 610, 670].map((y) => `<circle cx="0" cy="${y}" r="7" fill="#fffcf3" stroke="#071a1a" stroke-width="2"/>`).join("")}`),
  party: (f, look, p) => `${shape(`M${n(-f.wide * 0.8)} ${f.drop - 10}C${n(-f.wide * 1.02)} 300 ${n(-f.wide * 1.02)} 420 ${n(-f.wide * 0.98)} 690H${n(f.wide * 0.98)}C${n(f.wide * 1.02)} 420 ${n(f.wide * 1.02)} 300 ${n(f.wide * 0.8)} ${f.drop - 10}Z`, p.skin.base)}${shape(`M${n(f.wide * 0.8)} 420C${n(f.wide * 0.8)} 520 ${n(f.wide * 0.76)} 600 ${n(f.wide * 0.78)} 690H${n(f.wide * 0.98)}C${n(f.wide * 1.02)} 560 ${n(f.wide * 1.02)} 460 ${n(f.wide)} 400Z`, p.skin.shade)}
    ${line(`M${n(-f.wide)} 400C${n(-f.wide * 1.02)} 500 ${n(-f.wide)} 600 ${n(-f.wide * 0.98)} 690M${n(f.wide)} 400C${n(f.wide * 1.02)} 500 ${n(f.wide)} 600 ${n(f.wide * 0.98)} 690`, p.skin.line, 3)}
    ${shape(`M${n(-f.wide * 0.6)} ${f.drop - 14}C${n(-f.wide * 0.58)} 340 ${n(-f.wide * 0.5)} 322 -96 326Q0 346 96 326C${n(f.wide * 0.5)} 322 ${n(f.wide * 0.58)} 340 ${n(f.wide * 0.6)} ${f.drop - 14}L${n(f.wide * 0.8)} 380C${n(f.wide * 0.7)} 500 ${n(f.wide * 0.62)} 580 ${n(f.wide * 0.66)} 690H${n(-f.wide * 0.66)}C${n(-f.wide * 0.62)} 580 ${n(-f.wide * 0.7)} 500 ${n(-f.wide * 0.8)} 380Z`, "#e8604f", 'stroke="#7a2018" stroke-width="3"')}${shape(`M${n(f.wide * 0.3)} 334Q${n(f.wide * 0.4)} 500 ${n(f.wide * 0.3)} 690H${n(f.wide * 0.66)}C${n(f.wide * 0.62)} 580 ${n(f.wide * 0.7)} 500 ${n(f.wide * 0.8)} 380L${n(f.wide * 0.6)} 300Z`, "#c44436", 'opacity=".8"')}
    ${look.chest > 0.2 ? shape("M-120 470Q-60 500 0 474Q60 500 124 468Q62 524 0 500Q-60 524 -120 470Z", "#c44436", `opacity="${n(look.chest * 0.6)}"`) : ""}
    <g stroke="#7a2018" stroke-width="2.500">${both((s) => `${shape(`M${n(s * f.wide * 0.5)} ${f.drop - 26}C${n(s * f.wide * 0.8)} ${f.drop - 84} ${n(s * f.wide * 1.3)} ${f.drop - 40} ${n(s * f.wide * 1.24)} 330C${n(s * f.wide * 1.3)} 410 ${n(s * f.wide)} 430 ${n(s * f.wide * 0.8)} 396C${n(s * f.wide * 0.6)} 370 ${n(s * f.wide * 0.52)} 300 ${n(s * f.wide * 0.5)} ${f.drop - 26}Z`, s < 0 ? "#f59a86" : "#e37f6c", 'fill-opacity=".93"')}${line(`M${n(s * f.wide * 0.72)} ${f.drop - 20}Q${n(s * f.wide * 0.94)} 300 ${n(s * f.wide * 0.86)} 390M${n(s * f.wide * 0.92)} ${f.drop - 22}Q${n(s * f.wide * 1.12)} 310 ${n(s * f.wide * 1.04)} 398`, "#c44436", 3, 'opacity=".7"')}`)}</g>
    <g fill="#ffe3b0">${[[-90, 400], [-30, 380], [46, 410], [96, 370], [-60, 540], [20, 560], [80, 520], [-110, 620], [-10, 640], [70, 630]].map(([x, y]) => `<path d="M${x} ${y - 7}l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z"/>`).join("")}</g>${implant(f, p.t, p.e, 252)}`,
  shell: (f, look, p) => cloth(f, look, { main: "#d3dade", shade: "#a9b4ba", seam: "#4b585f", loose: 18, pad: 8 },
    `${shape(`M${-f.neck - 16} 118L${n(-f.neck - 34)} 220C-50 262 50 262 ${n(f.neck + 34)} 220L${f.neck + 16} 118C${n(f.neck * 0.6)} 152 ${n(-f.neck * 0.6)} 152 ${-f.neck - 16} 118Z`, "#e6ecef", 'stroke="#4b585f" stroke-width="3"')}${shape(`M${n(f.neck * 0.4)} 142L${n(f.neck * 0.5)} 250L${n(f.neck + 34)} 220L${f.neck + 16} 118Z`, "#a9b4ba", 'opacity=".7"')}
    ${line("M0 146C6 320 -4 500 0 690", "#4b585f", 13)}${line("M0 146C6 320 -4 500 0 690", E_INK, 5)}<rect x="-7" y="196" width="14" height="30" rx="4" fill="${T_INK}" stroke="#4b585f" stroke-width="2.500"/>
    ${line(`M${n(-f.wide * 0.86)} ${f.drop + 40}L-14 372M${n(f.wide * 0.86)} ${f.drop + 40}L14 372`, "#4b585f", 3)}${shape("M-168 470L-70 446V470L-168 494Z", "#4b585f")}${shape("M168 470L70 446V470L168 494Z", "#4b585f")}<text x="112" y="416" text-anchor="middle" font-family="Do Hyeon, sans-serif" font-size="38" fill="#4b585f">영</text>`),
  vest: (f, look, p) => cloth(f, look, { main: "#f6efe2", shade: "#d8ccb8", seam: "#6e604c", loose: 26, pad: 4 },
    `${shape(`M${n(-f.neck - 46)} 204L${n(-f.wide * 0.74)} ${f.drop - 14}C${n(-f.wide * 0.7)} 420 ${n(-f.wide * 0.76)} 560 ${n(-f.wide * 0.8)} 690H-8V400Z`, "#33305a", 'stroke="#14122c" stroke-width="3"')}${shape(`M${n(f.neck + 46)} 204L${n(f.wide * 0.74)} ${f.drop - 14}C${n(f.wide * 0.7)} 420 ${n(f.wide * 0.76)} 560 ${n(f.wide * 0.8)} 690H8V400Z`, "#282549", 'stroke="#14122c" stroke-width="3"')}
    <g fill="none" stroke="#d8b45e" stroke-width="2.500" opacity=".85">${[[-128, 410], [-96, 560], [-160, 610], [128, 410], [100, 560], [164, 610]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20"/><path d="M${x - 9} ${y}Q${x} ${y - 13} ${x + 9} ${y}Q${x} ${y + 13} ${x - 9} ${y}Z"/>`).join("")}</g>
    ${bare(f, p, `M${n(-f.neck - 30)} 202L-4 330H4L${n(f.neck + 30)} 202Z`)}${shape(`M${n(f.neck + 34)} 198C${n(f.neck + 8)} 280 6 340 -30 380L-46 360C-14 318 ${n(f.neck - 24)} 260 ${n(f.neck + 10)} 180Z`, "#e4d9c6", 'stroke="#6e604c" stroke-width="2.500"')}${shape(`M${n(-f.neck - 34)} 198C${n(-f.neck - 8)} 280 -6 340 34 384L50 362C16 318 ${n(-f.neck + 24)} 260 ${n(-f.neck - 10)} 180Z`, "#fffdf7", 'stroke="#6e604c" stroke-width="2.500"')}
    ${line(`M${n(-f.neck - 48)} 206C-60 310 -20 370 -10 420V690M${n(f.neck + 48)} 206C60 310 20 370 10 420V690`, "#f8f3e8", 20)}${line(`M${n(-f.neck - 48)} 206C-60 310 -20 370 -10 420V690M${n(f.neck + 48)} 206C60 310 20 370 10 420V690`, "#cfc4ae", 20, 'stroke-dasharray="2.500 9" opacity=".7"')}
    <g stroke="#14122c" stroke-width="2.500">${shape("M-6 448C-60 420 -96 440 -84 466C-70 486 -30 476 -4 456Z", T_INK)}${shape("M6 448C60 420 96 440 84 466C70 486 30 476 4 456Z", E_INK)}${shape("M-6 456C-24 510 -40 560 -44 620L-20 624C-16 560 -4 510 4 462Z", "#e0632f")}${shape("M4 456C16 510 32 550 36 604L14 608C12 550 0 510 -4 462Z", "#4fb698")}<circle cx="0" cy="454" r="11" fill="#f8f3e8"/></g>`),
  biker: (f, look, p) => cloth(f, look, { main: "#3a2f33", shade: "#241c20", seam: "#0c0809", pad: 16, rise: 6, loose: 6, soft: 0.6 },
    `${shape(`M${n(-f.neck - 30)} 206L-60 690H96L${n(f.neck + 30)} 206Z`, "#efe7d6")}${bare(f, p, `M${n(-f.neck - 30)} 206C${-f.neck} 280 ${f.neck} 280 ${n(f.neck + 30)} 206Z`)}${crew(f, "#d6ccb8", "", 240)}
    ${shape(`M${n(-f.neck - 40)} 198L${n(-f.wide * 0.62)} 296L${n(-f.wide * 0.5)} 390L-30 470L-20 690H-120Z`, "#4d4045", 'stroke="#0c0809" stroke-width="3"')}${shape(`M${n(f.neck + 40)} 198L${n(f.wide * 0.66)} 300L${n(f.wide * 0.5)} 396L56 440L-10 600L-6 690H130Z`, "#453a3e", 'stroke="#0c0809" stroke-width="3"')}
    ${line("M54 442L-8 600L-4 690", "#0c0809", 13)}${line("M54 442L-8 600L-4 690", "#cfd3d6", 7, 'stroke-dasharray="4 4"')}<g fill="#cfd3d6" stroke="#0c0809" stroke-width="2"><circle cx="${n(-f.wide * 0.52)}" cy="322" r="7"/><circle cx="${n(f.wide * 0.55)}" cy="324" r="7"/><circle cx="-62" cy="440" r="7"/><circle cx="84" cy="418" r="7"/></g>
    ${line("M120 520L190 480M-186 500L-120 530", "#cfd3d6", 6)}${line(`M${n(-f.wide * 0.94)} 350Q${n(-f.wide * 0.8)} 330 ${n(-f.wide * 0.72)} 350`, "#6b5a60", 4)}<g transform="translate(-150 432)"><circle r="24" fill="#c9460f" stroke="#0c0809" stroke-width="2.500"/><path d="M-12 8L0 -14L12 8Z" fill="#ffe3b0"/></g>`),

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

/* -------------------------------------------------------------- accessories */

export const glasses = (color, width = 5) => `${both((s) => `<rect x="${s * 47 - 36}" y="-20" width="72" height="50" rx="20" fill="#fff" fill-opacity=".14" stroke="${color}" stroke-width="${width}"/>`)}${line("M-12 0Q0 -8 12 0M-83 -4L-104 -10M83 -4L104 -10", color, width)}`;
/** Lenses that you can't see through. */
const shades = `${both((s) => `<path d="M${s * 10} -24H${s * 86}C${s * 92} 8 ${s * 78} 40 ${s * 46} 40C${s * 18} 40 ${s * 8} 14 ${s * 10} -24Z" fill="#3b2a3d" fill-opacity=".9" stroke="#d8b45e" stroke-width="4"/><path d="M${s * 47 - 26} -14L${s * 47 - 2} -14L${s * 47 - 20} 20L${s * 47 - 30} 6Z" fill="#fff" opacity=".22"/>`)}${line("M-12 -16Q0 -24 12 -16M-86 -20L-106 -14M86 -20L106 -14M-12 -4Q0 -10 12 -4", "#d8b45e", 4)}`;
const flower = (x, y, size, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" stroke="#8d3a5c" stroke-width="2">${[0, 72, 144, 216, 288].map((a) => `<path d="M0 0C-24 -10 -24 -44 0 -46C24 -44 24 -10 0 0Z" fill="#f7bcd2" transform="rotate(${a})"/><path d="M0 -4L-5 -22L0 -30L5 -22Z" fill="#c22f5a" stroke="none" transform="rotate(${a})"/>`).join("")}<circle r="6" fill="#ffd36a" stroke="none"/></g>`;
const arc = (f, low, wide = 24) => `M${n(-f.neck - wide)} 200C${n(-f.neck * 0.7)} ${low} ${n(f.neck * 0.7)} ${low} ${n(f.neck + wide)} 200`;
/** Points along that curve, for things on a string. */
const along = (f, low, count, wide = 24) => Array.from({ length: count }, (_, i) => {
  const k = (i + 0.5) / count;
  const [a, b, c, d] = [(1 - k) ** 3, 3 * k * (1 - k) ** 2, 3 * k * k * (1 - k), k ** 3];
  return [n(-(f.neck + wide) * a - f.neck * 0.7 * b + f.neck * 0.7 * c + (f.neck + wide) * d), n(200 * (a + d) + low * (b + c))];
});
const drop = (s, y, inner) => `<g transform="translate(${s * 111} ${y})">${inner}</g>`;

/**
 * Everything that goes on top. `front` goes over the skin or the clothes,
 * `over` goes over the hair, and `back` goes behind the head.
 */
export const PIECES = {
  cap: { front: () => `${shape("M-122 -58C-138 -176 -80 -218 0 -218C80 -218 138 -176 122 -58C60 -84 -60 -84 -122 -58Z", "#d95a26", 'stroke="#5c1d04" stroke-width="3"')}${shape("M30 -216C96 -206 134 -160 122 -58C108 -64 92 -69 76 -72C90 -130 74 -190 30 -216Z", "#b2461a")}${line("M0 -218V-80M-54 -208C-78 -160 -80 -120 -76 -72", "#5c1d04", 2.5, 'opacity=".5"')}<circle cy="-219" r="8" fill="#b2461a" stroke="#5c1d04" stroke-width="2.500"/><circle cy="-126" r="25" fill="#f8f4e8"/><text y="-114" text-anchor="middle" font-family="Do Hyeon, sans-serif" font-size="34" fill="#b2461a">2</text>${shape("M-118 -64C-64 -92 64 -92 118 -64C128 -40 112 -24 96 -34C54 -56 -54 -56 -96 -34C-112 -24 -128 -40 -118 -64Z", "#ec7440", 'stroke="#5c1d04" stroke-width="3"')}` },
  beanie: { front: () => `${shape("M-120 -66C-134 -190 -70 -232 0 -232C70 -232 134 -190 120 -66Z", "#3d5168", 'stroke="#142130" stroke-width="3"')}${shape("M40 -226C104 -208 130 -160 120 -66H78C92 -130 80 -190 40 -226Z", "#2c3d50")}${line("M-70 -206C-84 -160 -84 -120 -80 -90M-28 -226C-34 -180 -34 -130 -32 -90M28 -226C34 -180 34 -130 32 -90M72 -206C86 -160 86 -120 82 -90", "#2c3d50", 5)}${shape("M-126 -92C-60 -112 60 -112 126 -92L122 -44C60 -64 -60 -64 -122 -44Z", "#4d657f", 'stroke="#142130" stroke-width="3"')}${line("M-96 -98L-92 -54M-64 -104L-62 -58M-32 -107L-31 -60M0 -108V-61M32 -107L31 -60M64 -104L62 -58M96 -98L92 -54", "#3d5168", 4)}` },
  beret: { front: () => `${shape("M-124 -78C-190 -150 -120 -232 10 -234C130 -236 196 -180 150 -116C140 -96 128 -86 116 -78C50 -112 -60 -112 -124 -78Z", "#8e2f45", 'stroke="#3d0f1b" stroke-width="3"')}${shape("M70 -226C160 -210 186 -160 150 -116C140 -96 128 -86 116 -78C104 -84 90 -89 76 -92C130 -130 130 -190 70 -226Z", "#6d2033")}${line("M10 -234Q14 -250 26 -254", "#3d0f1b", 7)}${line("M-124 -78C-60 -112 50 -112 116 -78", "#3d0f1b", 6)}${line("M-110 -150C-90 -190 -40 -206 0 -206", "#b04a62", 5, 'opacity=".8"')}` },
  ribbon: { front: () => `<g transform="translate(76 -134) rotate(18)" stroke="#6b1220" stroke-width="3">${shape("M0 6C-10 40 -34 62 -30 92L-12 80L-2 96C6 64 8 36 6 8Z", "#c22f3f")}${shape("M4 6C20 34 40 48 48 76L30 72L26 88C10 62 2 36 -2 8Z", "#a82435")}${shape("M0 0C-30 -42 -78 -44 -76 -4C-80 34 -34 34 0 6Z", "#dd4456")}${shape("M0 0C30 -42 78 -44 76 -4C80 34 34 34 0 6Z", "#c22f3f")}${shape("M-13 -13H13C18 0 18 10 13 20H-13C-18 10 -18 0 -13 -13Z", "#dd4456")}</g>` },
  flower: { front: () => `${flower(-88, -104, 0.95, -14)}` },
  frames: { over: () => glasses("#c96f2e", 7) },
  plaster: { front: () => `<g transform="translate(2 44) rotate(-7)"><rect x="-31" y="-10" width="62" height="20" rx="10" fill="#f2c9a0" stroke="#a5714a" stroke-width="2.500"/><rect x="-11" y="-10" width="22" height="20" fill="#e4b083"/><g fill="#a5714a"><circle cx="-5" cy="-3" r="1.500"/><circle cx="5" cy="-3" r="1.500"/><circle cx="-5" cy="4" r="1.500"/><circle cx="5" cy="4" r="1.500"/></g></g>` },
  shades: { over: () => shades },
  tint: {}, // the lips themselves: see portraits.js
  gems: { front: () => both((s) => [[62, 28, 5], [47, 32, 4], [76, 20, 4], [34, 32, 2.8]].map(([x, y, r], i) => `<path d="M${s * x} ${y - r - 2}L${s * x + r} ${y}L${s * x} ${y + r + 2}L${s * x - r} ${y}Z" fill="${i % 2 ? "#fff" : s < 0 ? T_INK : E_INK}" stroke="#7c5a66" stroke-width="1.200"/>`).join("")) },
  cuff: { front: () => `${drop(1, 0, `${line("M-7 2C10 -2 12 18 -4 20", "#c3ccd2", 7)}${line("M4 12C22 30 18 52 0 58", "#c3ccd2", 3)}<path d="M0 54l7 16h-14Z" fill="#c3ccd2" stroke="#5f6a72" stroke-width="1.500"/>`)}${drop(-1, 0, `${line("M7 2C-10 -2 -12 18 4 20", "#c3ccd2", 7)}`)}` },
  drops: { front: () => both((s) => drop(s, 58, `${line("M0 -6V8", "#d8b45e", 3)}<circle cy="18" r="11" fill="#fffaf0" stroke="#a99f8a" stroke-width="2"/><circle cx="-3" cy="14" r="3.500" fill="#fff"/>`)) },
  tassels: { front: () => both((s) => drop(s, 58, `${line("M0 -6V8", "#d8b45e", 3)}<path d="M0 6l12 13 -12 13 -12 -13Z" fill="${s < 0 ? T_INK : E_INK}" stroke="#4a3a20" stroke-width="2"/><path d="M-9 36H9L13 104H-13Z" fill="${s < 0 ? "#e0632f" : "#4fb698"}" stroke="#4a3a20" stroke-width="2"/>${line("M-5 42L-7 102M0 42V103M5 42L7 102", s < 0 ? "#a8431a" : "#2c7a62", 2)}<rect x="-10" y="31" width="20" height="8" rx="3" fill="#d8b45e" stroke="#4a3a20" stroke-width="1.500"/>`)) },
  scarf: { front: (f) => `<g stroke="#164036" stroke-width="3">${shape(`M20 236C40 330 30 440 60 560L118 548C108 430 100 320 70 226Z`, "#4d9b84")}${shape(`M${-f.neck - 10} 140C${n(-f.neck - 34)} 176 ${n(-f.neck - 50)} 200 ${n(-f.neck - 58)} 226C-50 292 60 292 ${n(f.neck + 58)} 222C${n(f.neck + 48)} 196 ${n(f.neck + 30)} 170 ${f.neck + 10} 140C${n(f.neck * 0.5)} 182 ${n(-f.neck * 0.5)} 182 ${-f.neck - 10} 140Z`, "#6fb8a2")}</g>${line(`M${n(-f.neck - 30)} 196C-40 246 50 246 ${n(f.neck + 34)} 192M${n(-f.neck - 16)} 170C-34 212 40 214 ${n(f.neck + 18)} 168`, "#3d8570", 4)}${line("M44 300C56 370 60 440 80 546M64 300C74 370 84 440 100 540", "#f3ede0", 5, 'opacity=".8"')}` },
  chain: { front: (f) => `${line(arc(f, 326), "#4b545b", 14)}${line(arc(f, 326), "#d3dade", 9, 'stroke-dasharray="11 5"')}<g transform="translate(0 296)"><rect x="-13" y="-2" width="26" height="30" rx="5" fill="#d3dade" stroke="#4b545b" stroke-width="3"/><path d="M-7 -2V-10C-7 -20 7 -20 7 -10V-2" fill="none" stroke="#4b545b" stroke-width="5"/><circle cy="11" r="4" fill="#4b545b"/></g>` },
  tie: { front: (f) => `${line(`M${n(-f.neck - 20)} 196C${n(-f.neck * 0.6)} 262 -20 286 0 296C20 286 ${n(f.neck * 0.6)} 262 ${n(f.neck + 20)} 196`, "#152a45", 17)}${line(`M${n(-f.neck - 20)} 196C${n(-f.neck * 0.6)} 262 -20 286 0 296C20 286 ${n(f.neck * 0.6)} 262 ${n(f.neck + 20)} 196`, "#2f4f7a", 11)}<g stroke="#152a45" stroke-width="3">${shape("M-13 322L-34 540L2 584L36 536L13 322Z", "#2f4f7a")}${shape("M-22 284H22L13 326H-13Z", "#3d6496")}</g>${line("M-17 366L16 344M-22 418L20 390M-27 470L25 436M-32 522L30 482", "#e8a13c", 6)}` },
  pearls: { front: (f) => along(f, 292, 15, 16).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.500" fill="#fffaf0" stroke="#a99f8a" stroke-width="2"/><circle cx="${n(x - 3)}" cy="${n(y - 3)}" r="3" fill="#fff"/>`).join("") },
  phones: { front: (f) => `${line(`M${n(-f.neck - 26)} 214C${n(-f.neck - 12)} 292 ${n(f.neck + 12)} 292 ${n(f.neck + 26)} 214`, "#1f2a33", 17)}${line(`M${n(-f.neck - 26)} 214C${n(-f.neck - 12)} 290 ${n(f.neck + 12)} 290 ${n(f.neck + 26)} 214`, "#4b5c69", 7)}${both((s) => `<g transform="translate(${n(s * (f.neck + 30))} 212) rotate(${s * -20})"><rect x="-20" y="-34" width="40" height="66" rx="18" fill="#2e3c47" stroke="#10181e" stroke-width="3"/><circle r="12" cy="-1" fill="${s < 0 ? T_INK : E_INK}"/></g>`)}` },
};

/** Everything that the script or the shops can put on Garam. */
export const TOPS = ["tee", "gown", "sharp", "drape", "split", "hide", "stripes", "rugby", "knit", "welder", "black", "bow", "collar", "party", "shell", "vest", "biker"];
export const isDrawn = ({ id, slot }) => (slot === "top" ? TOPS.includes(id) : Object.hasOwn(PIECES, id));
