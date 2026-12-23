// Where you can go on a day off, and the map that you choose from. Drawn like
// the places in scenery.js, which has the rules.

import { blend, bridge, circle, city, dice, glow, hills, lanes, leaves, n, namsan, path, rect, river, sign, sky, stroke, times, tower, words } from "./paint.js";

const floor = (y, colors) => blend(colors, (g) => rect(-100, y, 1800, 1100 - y, g));
/** Bulbs on a wire. */
const bulbs = (d, spots, color = "#ffd98a", wire = "#1c1a2b") => `${stroke(d, wire, 4)}${spots.map(([x, y]) => `${glow(x, y + 8, 60, color, 0.6)}${circle(x, y + 8, 9, "#fff3cf")}`).join("")}`;
const stars = (seed, from, wide, deep) => { const roll = dice(seed); return times(44, () => circle(from + roll() * wide, roll() ** 1.4 * deep, 1.2 + roll() * 2, "#fff", 'opacity=".75"')); };
const crowd = (y, seed, colors, count = 14, size = 1) => {
  const roll = dice(seed);
  return times(count, (i) => {
    const x = -60 + (i + roll() * 0.7) * (1720 / count);
    const s = size * (0.86 + roll() * 0.3);
    const c = colors[Math.floor(roll() * colors.length)];
    return `${circle(x, y - 176 * s, 27 * s, c)}${path(`M${n(x - 50 * s)} ${y + 40}C${n(x - 58 * s)} ${n(y - 90 * s)} ${n(x - 40 * s)} ${n(y - 140 * s)} ${n(x)} ${n(y - 142 * s)}C${n(x + 40 * s)} ${n(y - 140 * s)} ${n(x + 58 * s)} ${n(y - 90 * s)} ${n(x + 50 * s)} ${y + 40}Z`, c)}`;
  });
};
const table = (x, y, s, top, leg) => `<g transform="translate(${x} ${y}) scale(${s})">${rect(-5, 0, 10, 110, leg)}${path("M-46 110L0 96L46 110Z", leg)}<ellipse cx="0" cy="0" rx="86" ry="20" fill="${top}"/><ellipse cx="0" cy="-4" rx="86" ry="18" fill="#fff" opacity=".16"/>${rect(-34, -44, 16, 40, "#b9e0cf", 'rx="4"')}${rect(-30, -56, 8, 14, "#b9e0cf")}${rect(14, -26, 20, 22, "#f2d58b", 'rx="3"')}${rect(14, -30, 20, 7, "#fffdf6", 'rx="3"')}</g>`;

function map() {
  const w = 2600;
  const block = (cx, cy, rx, ry, count, seed, walls, high = 60) => {
    const roll = dice(seed);
    const all = Array.from({ length: count }, () => {
      const a = roll() * 6.28;
      const r = Math.sqrt(roll());
      return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 15 + roll() * 17, 14 + roll() ** 2 * high, Math.floor(roll() * walls.length)];
    }).sort((one, two) => one[1] - two[1]);
    return all.map(([x, y, side, tall, wall]) => `${path(`M${n(x - side)} ${n(y - tall)}L${n(x)} ${n(y - tall + side * 0.42)}V${n(y + side * 0.42)}L${n(x - side)} ${n(y)}Z`, walls[wall])}${path(`M${n(x + side)} ${n(y - tall)}L${n(x)} ${n(y - tall + side * 0.42)}V${n(y + side * 0.42)}L${n(x + side)} ${n(y)}Z`, walls[wall], 'opacity=".72"')}${path(`M${n(x)} ${n(y - tall - side * 0.42)}L${n(x + side)} ${n(y - tall)}L${n(x)} ${n(y - tall + side * 0.42)}L${n(x - side)} ${n(y - tall)}Z`, "#fff8ea", 'opacity=".92"')}`).join("");
  };
  const roll = dice(41);
  const trees = (spots) => spots.map(([x, y, r]) => `${circle(x + 3, y + 5, r, "#6d9a72", 'opacity=".5"')}${circle(x, y, r, "#8dbb86")}${circle(x - r * 0.25, y - r * 0.3, r * 0.5, "#a7cf9b")}`).join("");
  const wood = (cx, cy, rx, ry, count) => trees(Array.from({ length: count }, () => { const a = roll() * 6.28; const r = Math.sqrt(roll()); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 9 + roll() * 9]; }).sort((a, b) => a[1] - b[1]));
  const walls = ["#e6c3a4", "#dcb7a2", "#e9d2ae", "#cfc0ab"];
  const water = "M-800 470C-520 420 -330 520 -140 500C40 480 60 500 190 520C330 540 380 590 520 600C680 610 760 560 850 470C940 380 1060 330 1220 360C1420 400 1560 300 1840 330";
  return {
    name: "Seoul, folded out", focus: [500, 400],
    inks: { band: "#f4ecdc", ink: "#26211f", accent: "#a33c12", muted: "#685d54" },
    art: `${rect(-800, -1000, w, 2900, "#eadfc6")}
      ${path("M-800 -1000H1800V-170C1500 -90 1300 -190 1060 -130C800 -70 640 -160 420 -120C160 -70 -120 -170 -400 -110C-560 -80 -700 -120 -800 -90Z", "#cfdcb9")}${path("M-800 -1000H1800V-330C1400 -260 1200 -380 900 -300C600 -230 300 -370 -60 -290C-360 -230 -600 -330 -800 -280Z", "#b9cfa8")}
      ${path("M-800 1900H1800V900C1500 980 1200 860 900 930C560 1010 300 900 -60 960C-400 1020 -600 920 -800 980Z", "#cfdcb9")}
      ${times(9, (i) => stroke(`M${-760 + i * 290} -1000C${-700 + i * 290} -400 ${-820 + i * 290} 200 ${-740 + i * 290} 900S${-700 + i * 290} 1600 ${-760 + i * 290} 1900`, "#f6eedb", 9))}${times(8, (i) => stroke(`M-800 ${-100 + i * 150 - (i % 2) * 40}C-200 ${-150 + i * 150} 600 ${-40 + i * 150} 1800 ${-120 + i * 150}`, "#f6eedb", 9))}
      ${stroke(water, "#8fc0c4", 132)}${stroke(water, "#a8d3d2", 112)}${times(16, (i) => stroke(`M${-700 + i * 150 + (i % 3) * 20} ${[474, 482, 476, 498, 502, 494, 520, 580, 604, 578, 470, 380, 356, 370, 352, 344][i] + (i % 2) * 18}h34`, "#d6ecea", 4))}
      ${path("M196 548C250 536 330 560 356 590C330 606 250 596 196 548Z", "#a9ca98")}${path("M560 604C600 594 640 596 664 606C640 618 590 618 560 604Z", "#a9ca98")}
      ${[[60, 430, 84, 580], [212, 440, 206, 610], [400, 500, 372, 660], [560, 520, 566, 690], [742, 470, 800, 640], [960, 300, 1030, 460]].map(([x, y, x2, y2]) => `${stroke(`M${x} ${y}L${x2} ${y2}`, "#7d7468", 15)}${stroke(`M${x} ${y}L${x2} ${y2}`, "#fff3d8", 9)}`).join("")}
      ${stroke("M300 210C420 90 660 60 800 150C940 240 900 380 760 470L800 640C700 800 440 830 330 740C230 660 250 640 206 610L212 440C200 330 220 280 300 210Z", "#fffaf0", 17)}${stroke("M300 210C420 90 660 60 800 150C940 240 900 380 760 470L800 640C700 800 440 830 330 740C230 660 250 640 206 610L212 440C200 330 220 280 300 210Z", "#3f9e6c", 9)}
      ${path("M430 326C470 262 520 206 574 206C634 206 668 264 700 326C620 356 510 356 430 326Z", "#9cc48f")}${path("M574 206C634 206 668 264 700 326C660 342 620 348 590 348C612 300 610 250 574 206Z", "#83b07b")}${wood(575, 296, 92, 42, 30)}
      <g transform="translate(574 210)">${rect(-4, -70, 8, 74, "#8c6f66")}${path("M-16 -72H16L10 -58H-10Z", "#8c6f66")}${rect(-12, -88, 24, 17, "#fff0d2")}${rect(-2, -128, 4, 42, "#8c6f66")}</g>
      ${block(480, 60, 170, 46, 26, 3, walls, 74)}${block(730, 170, 70, 34, 9, 8, walls, 60)}${block(880, 330, 66, 34, 9, 14, ["#c98d6d", "#b97b5e", "#d6a283"], 34)}${block(240, 250, 70, 34, 9, 19, ["#d9b3c0", "#e6c3a4", "#cdb6cf"], 44)}${block(110, 330, 60, 24, 7, 23, walls, 26)}
      ${block(690, 430, 58, 30, 8, 27, walls, 44)}${block(340, 400, 40, 24, 5, 29, walls, 30)}${block(300, 690, 60, 26, 10, 33, ["#b9cdd2", "#c8d5d5", "#a9c0c8"], 96)}${block(110, 800, 80, 26, 9, 37, ["#c9b8a6", "#b9a592"], 24)}${block(620, 790, 170, 40, 16, 43, walls, 60)}
      ${block(1080, 100, 120, 130, 18, 47, walls, 70)}${block(1180, 620, 130, 110, 18, 53, walls, 80)}${block(-180, 220, 130, 120, 16, 59, walls, 50)}${block(-220, 760, 140, 80, 14, 61, walls, 56)}${block(520, -20, 420, 30, 10, 67, walls, 30)}
      ${wood(80, 470, 100, 16, 10)}${wood(960, 520, 70, 40, 14)}${wood(-60, 610, 90, 26, 12)}${wood(460, 900, 380, 40, 26)}${wood(520, -170, 700, 50, 40)}
      <g transform="translate(470 610) rotate(6)">${path("M-34 -8H34L26 10H-26Z", "#fffaf0", 'stroke="#23374f" stroke-width="3"')}${rect(-18, -20, 32, 12, "#c2502d")}</g>
      <g opacity=".5">${times(26, (i) => rect(-800 + i * 100, -1000, 1.5, 2900, "#d2c4a4"))}</g>${rect(166, -1000, 3, 2900, "#d8cbab")}${rect(833, -1000, 3, 2900, "#d8cbab")}
      <g transform="translate(1010 760)">${circle(0, 0, 44, "#f4ecdc", 'stroke="#8c6f66" stroke-width="4"')}${path("M0 -34L10 0L0 34L-10 0Z", "#8c6f66")}${path("M0 -34L10 0H-10Z", "#b8323f")}${words(0, -52, 26, "북", "#8c6f66", 'text-anchor="middle"')}</g>`,
  };
}

function mall() {
  const shop = (x, y, w, h, color, name, fill = "#fff8ea") => `${rect(x, y, w, h, "#2f2b40")}${rect(x + 10, y + 46, w - 20, h - 56, color, 'opacity=".9"')}${rect(x, y, w, 40, color)}${words(x + w / 2, y + 30, 26, name, fill, 'text-anchor="middle"')}${times(3, (i) => `${circle(x + w * (0.24 + i * 0.26), y + 78, 13, "#2a2437")}${path(`M${x + w * (0.24 + i * 0.26) - 24} ${y + h - 14}C${x + w * (0.24 + i * 0.26) - 22} ${y + 100} ${x + w * (0.24 + i * 0.26) + 22} ${y + 100} ${x + w * (0.24 + i * 0.26) + 24} ${y + h - 14}Z`, ["#fbe6c2", "#d99a2b", "#e6b9c6"][i])}`)}`;
  return {
    name: "The mall, Dongdaemun", focus: [800, 480], inks: { band: "#2a2440", ink: "#f8f2ff", accent: "#ffb27a", muted: "#b3a8c9" },
    art: `${rect(-100, -100, 1800, 1200, "#6a5f8c")}${blend(["#cfd4ee", "#8f86b4"], (g) => rect(500, -100, 600, 900, g))}
      ${times(5, (i) => `${rect(-100, 90 + i * 170 - i * 6, 1800, 26, "#e9e2f4")}${rect(-100, 116 + i * 170 - i * 6, 1800, 10, "#a79cc4")}`)}
      ${[[-60, 116, "#7b4a78", "안경"], [200, 116, "#3f6f9f", "양말"], [1150, 116, "#8c2f5d", "모자"], [1410, 116, "#4d6a4c", "우산"], [-60, 280, "#b9566b", "꽃"], [200, 280, "#54617a", "프린터"], [1150, 280, "#8a5131", "구두"], [1410, 280, "#5b4a8a", "가발"]].map(([x, y, c, t]) => shop(x, y, 240, 138, c, t)).join("")}
      ${times(4, (i) => `<g transform="translate(${i % 2 ? 1090 : 510} ${130 + i * 164})">${path(i % 2 ? "M0 0L-560 160H-500L60 0Z" : "M0 0L560 160H500L-60 0Z", "#4b4466")}${stroke(i % 2 ? "M10 -46L-546 114" : "M-10 -46L546 114", "#f6f0ff", 11)}${times(9, (k) => rect((i % 2 ? -1 : 1) * (30 + k * 58) - 5, k * 17 - 30, 6, 46, "#b7add2"))}</g>`)}
      ${glow(800, 40, 420, "#fff4d6", 0.6)}${times(7, (i) => `${stroke(`M${590 + i * 70} -100V${60 + ((i * 53) % 130)}`, "#d9d0ee", 3)}${circle(590 + i * 70, 78 + ((i * 53) % 130), 20, ["#ffd36a", "#e6a4c0", "#a9cbe8"][i % 3])}`)}
      ${floor(780, ["#c8bfe0", "#9b90bd"])}${times(9, (i) => stroke(`M${800 + (i - 4) * 90} 780L${800 + (i - 4) * 400} 1100`, "#b0a5cf", 4))}${stroke("M-100 850H1700M-100 960H1700", "#b0a5cf", 4)}
      <g transform="translate(110 560)">${rect(0, 0, 250, 370, "#d2466a", 'rx="16"')}${rect(20, 74, 210, 180, "#cfe7f2", 'rx="8"')}${words(125, 54, 44, "뽑기", "#fff3cf", 'text-anchor="middle"')}${stroke("M126 74V130M108 158L126 130L144 158", "#5f6a72", 7)}${[[52, 232, "#7bb053"], [92, 238, "#f2cf5b"], [136, 230, "#a9c977"], [180, 238, "#e6a4c0"], [206, 226, "#7e93b8"]].map(([x, y, c]) => circle(x, y, 24, c)).join("")}${rect(20, 254, 210, 12, "#8f2c48")}${rect(34, 296, 70, 50, "#2a2437", 'rx="6"')}${circle(180, 316, 20, "#ffd36a")}</g>
      <g transform="translate(1270 590)">${rect(0, 0, 220, 340, "#e9e2f4", 'rx="12"')}${rect(20, 24, 180, 120, "#2a2437", 'rx="6"')}${rect(20, 150, 180, 170, "#7b4a78")}${times(8, (i) => rect(20 + i * 23, 150, 11, 170, "#93608f"))}${words(110, 100, 40, "4컷", "#ffd98a", 'text-anchor="middle"')}</g>`,
  };
}

function euljiro() {
  return {
    name: "Euljiro, after six", focus: [820, 520], inks: { band: "#23202c", ink: "#f8efe2", accent: "#ffa05e", muted: "#aea2ab" },
    art: `${sky("#1b1c33", "#3b2f4d", "#8a4f4c")}${city(420, { count: 14, seed: 77, wall: ["#2b2a45", "#332f4c"], side: "#23233a", lit: "#ffcf84", dim: "#3b3856", low: 40, high: 320, wide: [70, 130], chance: 0.3 })}
      ${[[-100, 210, 460, "#4a3d44"], [360, 280, 330, "#5a4744"], [960, 260, 320, "#4c4049"], [1280, 190, 420, "#57443f"]].map(([x, y, w, c]) => `${rect(x, y, w, 700, c)}${rect(x, y, w, 16, "#2a2229")}${times(4, (i) => rect(x + 30 + i * (w / 4.3), y + 50, w / 6, 74, (i + x) % 3 ? "#ffcf84" : "#322a35", 'rx="2"'))}${times(3, (i) => rect(x + 40 + i * (w / 3.2), y + 150, 44, 32, "#9a9094", 'rx="3"'))}`).join("")}
      ${sign(20, 360, 250, 72, "만물정밀", "#ffb36b", "#3a2320", { size: 44 })}${sign(400, 420, 210, 60, "노가리", "#ffe08a", "#40231b", { size: 40 })}${sign(1000, 400, 200, 64, "무쇠", "#e8e2da", "#2a2229", { size: 46 })}${sign(1420, 330, 64, 230, "을지로", "#ff8f6e", "#33191c", { size: 48, upright: true })}
      ${rect(-60, 470, 400, 320, "#332a30")}${rect(-30, 500, 340, 290, "#241d24")}${glow(150, 660, 280, "#ffb04a", 0.75)}<g transform="translate(110 640)">${rect(-50, 0, 190, 90, "#6d7780")}${rect(-20, -34, 60, 40, "#8b969e")}${circle(80, -14, 34, "#a3adb4", 'stroke="#4b545b" stroke-width="5"')}</g>${times(20, (i) => stroke(`M196 634l${30 + ((i * 37) % 120)} ${-70 + ((i * 53) % 150)}`, i % 2 ? "#ffe9a8" : "#ff9f45", 3))}
      ${rect(980, 480, 250, 320, "#1f1a21")}${times(9, (i) => stroke(`M${992 + i * 28} 480V800`, "#8d8791", 6, 'stroke-dasharray="13 7"'))}${glow(1105, 640, 150, "#ffd98a", 0.3)}
      ${stroke("M-100 230C300 330 560 250 820 340C1100 250 1400 330 1700 210M-100 280C340 370 640 300 820 390C1060 300 1380 380 1700 260", "#15131f", 4)}${bulbs("M330 470C520 540 760 540 990 470", [[430, 500], [540, 519], [660, 526], [780, 519], [890, 500]])}
      ${floor(800, ["#4c3d42", "#2e262f"])}${times(12, (i) => `<ellipse cx="${(i * 311) % 1600}" cy="${840 + ((i * 47) % 130)}" rx="${40 + ((i * 13) % 50)}" ry="7" fill="#ffb36b" opacity=".16"/>`)}
      ${table(420, 830, 1, "#cf4552", "#8d2a36")}${table(700, 796, 0.78, "#4a7fae", "#2b5376")}${table(1330, 850, 1.1, "#cf4552", "#8d2a36")}${[[310, 860], [540, 862], [1200, 884], [1470, 884]].map(([x, y]) => `${path(`M${x - 34} ${y}h68l-10 74h-48z`, "#4a7fae")}<ellipse cx="${x}" cy="${y}" rx="36" ry="9" fill="#6ba0cd"/>`).join("")}`,
  };
}

function seongsu() {
  const brick = (x, y, w, h, a, b) => `${rect(x, y, w, h, a)}${times(Math.floor(h / 30), (j) => stroke(`M${x} ${y + 30 + j * 30}H${x + w}`, b, 2.5) + times(Math.floor(w / 62), (i) => stroke(`M${x + 20 + i * 62 + (j % 2) * 31} ${y + j * 30}v30`, b, 2.5)))}`;
  return {
    name: "Seongsu, red brick", focus: [800, 500], inks: { band: "#f6e7da", ink: "#33211c", accent: "#a33a16", muted: "#76594c" },
    art: `${sky("#a9d3dc", "#d9e8dc", "#fbeccd")}${hills(430, 40, 31, "#b3cdb9")}${city(470, { count: 12, seed: 91, wall: ["#d3c3b0", "#c6b6a8"], side: "#b3a08f", lit: "#fff3d0", dim: "#bba999", low: 30, high: 170, wide: [70, 120], chance: 0.2 })}
      ${brick(-100, 210, 640, 640, "#b9634a", "#a35340")}${path("M-100 210L60 130L220 210L380 130L540 210Z", "#a35340")}${brick(1010, 170, 700, 680, "#c27356", "#ab6048")}${rect(1000, 150, 720, 34, "#8a4534")}
      ${times(3, (i) => `<g transform="translate(${-40 + i * 190} 290)">${rect(0, 0, 130, 170, "#35302f")}${rect(8, 8, 114, 154, "#cfe5e2")}${stroke("M65 8V162M8 58H122M8 110H122", "#35302f", 6)}${path("M8 162L70 8H100L34 162Z", "#fff", 'opacity=".35"')}</g>`)}
      ${rect(40, 540, 420, 310, "#2f2826")}${glow(250, 680, 260, "#ffcf84", 0.5)}${rect(60, 560, 380, 290, "#5a4135")}${rect(60, 720, 380, 130, "#8a5f42")}${[[120, "#fff6e4"], [190, "#e6c9a4"], [260, "#fff6e4"], [340, "#b9d8c4"]].map(([x, c]) => rect(x, 686, 40, 34, c, 'rx="5"')).join("")}${sign(90, 484, 300, 58, "커피공장", "#fff3d8", "#35302f", { size: 38, shine: 0 })}
      <g transform="translate(1100 400)">${path("M-20 60C100 -10 380 -10 500 60V110H-20Z", "#d13b45")}${times(7, (i) => path(`M${-20 + i * 74} 110q37 34 74 0z`, i % 2 ? "#fff3ea" : "#d13b45"))}${rect(0, 130, 470, 320, "#3a2320")}${rect(20, 150, 200, 300, "#f7d9cf")}${rect(250, 150, 200, 190, "#f7d9cf")}${words(240, 82, 46, "다홍", "#fff3ea", 'text-anchor="middle"')}${path("M90 440C80 330 96 250 120 230C146 250 160 330 152 440Z", "#d13b45")}${circle(120, 214, 15, "#c9a58f")}${path("M320 340C312 270 326 226 350 214C374 226 388 270 380 340Z", "#8e2f45")}</g>
      ${times(9, (i) => { const x = 1130 + i * 48; return `${rect(x, 806 - (i % 3) * 10, 34, 50, ["#8a9a6b", "#c98f62", "#6b7f5c"][i % 3])}${times(4, (k) => circle(x + 4 + k * 9, 792 - (i % 3) * 10 - (k % 2) * 16, 13, ["#f0a9b8", "#fff3d8", "#e8785f", "#c9b2dd", "#ffd36a"][(i + k) % 5]))}`; })}
      ${floor(850, ["#cbb9a6", "#ae9a86"])}${times(8, (i) => stroke(`M${i * 230 - 60} 850L${(i - 3.5) * 330 + 700} 1100`, "#bca994", 4))}
      ${path("M560 850V560H980V850Z", "#e6d5c0", 'opacity=".5"')}<g transform="translate(770 520)">${rect(-7, 0, 14, 340, "#5a4135")}${[[0, -40, 96], [-70, 20, 70], [74, 14, 74], [20, 60, 60]].map(([x, y, r]) => circle(x, y, r, "#8fb573")).join("")}${circle(-24, -66, 50, "#a9ca8c")}</g>`,
  };
}

function hongdae() {
  return {
    name: "Hongdae, the walking street", focus: [800, 520], inks: { band: "#2b1d3d", ink: "#fbf1ff", accent: "#ffab7a", muted: "#b9a5cb" },
    art: `${sky("#1d1840", "#4b2d6b", "#b1567e")}${city(430, { count: 12, seed: 101, wall: ["#33285a", "#3d2d63"], side: "#291f4b", lit: "#ffd98a", dim: "#43356f", low: 80, high: 300, wide: [80, 140], chance: 0.36 })}
      ${[[-100, 150, 420, "#4a356d"], [1240, 130, 470, "#503a68"], [300, 330, 220, "#5e3f74"], [1050, 310, 210, "#573b72"]].map(([x, y, w, c]) => `${rect(x, y, w, 720, c)}${rect(x, y, w, 14, "#241a3c")}${times(3, (j) => times(Math.round(w / 100), (i) => rect(x + 24 + i * 96, y + 40 + j * 130, 62, 58, (i + j) % 2 ? "#ffcf84" : "#8fc4e8", 'rx="3" opacity=".85"')))}`).join("")}
      ${sign(-30, 300, 250, 76, "노래방", "#ff7fb0", "#2e1535", { size: 54 })}${sign(330, 440, 70, 230, "타로집", "#c9a2ff", "#251543", { size: 48, upright: true })}${sign(1270, 280, 300, 72, "떡볶이 24", "#ffd36a", "#3a1a26", { size: 46 })}${sign(1100, 420, 64, 220, "옷가게", "#8fd8ff", "#1b2347", { size: 46, upright: true })}${sign(1420, 430, 200, 60, "사진관", "#ffb0c8", "#33183a", { size: 38 })}
      <g transform="translate(1300 540)">${rect(0, 0, 330, 250, "#241a3c", 'rx="8"')}${times(5, (i) => times(4, (j) => `${rect(14 + i * 62, 14 + j * 58, 54, 50, (i * 3 + j * 5) % 4 ? "#fbf1ff" : "#ffe08a", 'rx="4"')}${rect(14 + i * 62, 14 + j * 58, 54, 50, "none", 'stroke="#8d78ab" stroke-width="3" rx="4"')}`))}</g>
      ${bulbs("M-100 250C260 400 560 420 800 360C1040 420 1340 400 1700 240", [[60, 306], [220, 358], [390, 388], [560, 398], [720, 376], [880, 376], [1040, 398], [1210, 388], [1380, 356], [1540, 306]], "#ffe08a")}
      ${floor(780, ["#5d4577", "#33244f"])}${times(10, (i) => `<ellipse cx="${(i * 367) % 1600}" cy="${830 + ((i * 41) % 130)}" rx="${70 + ((i * 17) % 60)}" ry="8" fill="${["#ff7fb0", "#ffd36a", "#8fd8ff"][i % 3]}" opacity=".18"/>`)}
      ${crowd(790, 17, ["#251a42", "#2f2150", "#38285c"], 13, 0.9)}
      <g transform="translate(560 850)">${path("M-90 0H90V96H-90Z", "#a06a3c")}${stroke("M-90 32H90M-90 64H90", "#6d4424", 5)}</g><g transform="translate(1010 800)">${rect(-56, 0, 112, 150, "#1c1530", 'rx="10"')}${circle(0, 48, 28, "#4b3b6b")}${circle(0, 108, 36, "#4b3b6b")}${circle(0, 108, 13, "#8d78ab")}</g><g transform="translate(860 700)">${rect(-4, 0, 8, 240, "#1c1530")}${path("M-38 240L0 214L38 240", "#1c1530")}${rect(-13, -34, 26, 44, "#c9bedb", 'rx="13"')}</g>`,
  };
}

function park({ night = false } = {}) {
  const pick = (day, dark) => (night ? dark : day);
  return {
    name: night ? "The river park, night" : "The river park, morning", focus: [800, 500], weather: night ? "" : "",
    inks: pick({ band: "#e8f0da", ink: "#1f2c1f", accent: "#a33f12", muted: "#55684f" }, { band: "#16263a", ink: "#eef4f8", accent: "#ffae78", muted: "#9cb0c2" }),
    art: `${pick(sky("#8fcbe4", "#c5e4e2", "#f7f0d0"), sky("#0e1a33", "#1f3358", "#51517e"))}${night ? `${circle(1220, 190, 44, "#fff3d0")}${glow(1220, 190, 220, "#fff3d0", 0.4)}${stars(151, 0, 1600, 340)}` : times(4, (i) => `<g transform="translate(${200 + i * 400} ${120 + (i % 2) * 90})" fill="#fff" opacity=".85"><ellipse rx="100" ry="26"/><circle cx="-30" cy="-18" r="36"/><circle cx="24" cy="-26" r="44"/></g>`)}
      ${hills(470, 56, 8, pick("#a7c8a4", "#23385a"))}${city(560, { count: 24, seed: 111, wall: pick(["#c9c9b8", "#bcc3b6", "#d6cfb8"], ["#22365a", "#1c2d4e"]), side: pick("#aab4a6", "#182844"), lit: pick("#fff3d0", "#ffd98a"), dim: pick("#b2b9a8", "#2b4069"), low: 30, high: 230, wide: [46, 96], chance: pick(0.18, 0.4), row: 17 })}
      ${bridge(566, pick("#7f9a8c", "#38517a"), night ? "#ffe2a0" : "")}${river(588, pick("#b8dcdc", "#27406a"), pick("#8cbcc2", "#172a4a"), pick("#fff", "#ffe2a0"), 13)}
      ${path("M-100 730C200 690 560 724 860 712C1160 700 1420 730 1700 700V1100H-100Z", pick("#8fbe6c", "#25432f"))}${path("M-100 830C300 780 800 850 1700 790V1100H-100Z", pick("#a4cd7c", "#2d5038"))}${path("M-100 960C300 900 760 960 1700 890V930C800 1000 300 940 -100 1010Z", pick("#e9dfc2", "#4c5f66"))}
      ${night ? "" : `<g>${stroke("M420 250C520 420 560 560 690 760", "#fff", 2)}${path("M420 180L468 250L420 340L372 250Z", "#e25a4a")}${path("M420 180L468 250L420 250Z", "#ffd36a")}${stroke("M420 340q-16 34 6 60t-6 62", "#e25a4a", 5)}</g><g>${stroke("M1080 200C1060 400 1010 560 930 750", "#fff", 2)}${path("M1046 160q34 -34 68 0q-6 50 -34 64q-28 -14 -34 -64Z", "#5b8fc4")}${stroke("M1080 224q14 30 -6 54", "#5b8fc4", 5)}</g>`}
      <g transform="translate(1190 600)">${rect(0, 0, 360, 190, pick("#f4efe0", "#d9e4ea"))}${rect(-16, -26, 392, 34, "#3a7d5c")}${words(180, 1, 27, "한강마트", "#fff", 'text-anchor="middle"')}${rect(24, 38, 200, 110, pick("#cfe5e2", "#fff3c4"))}${rect(246, 38, 90, 152, pick("#a9cbbd", "#ffe9a8"))}${times(4, (i) => rect(36 + i * 48, 84, 34, 60, ["#d2466a", "#e5b94c", "#5b8fc4", "#7bb053"][i]))}</g>${night ? glow(1380, 700, 330, "#fff0b8", 0.45) : ""}
      ${[[90, 730, 1.15], [1660, 740, 1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${rect(-10, -80, 20, 210, pick("#7a5638", "#1c2b33"))}${[[0, -190, 100], [-70, -130, 74], [72, -134, 78]].map(([a, b, r]) => circle(a, b, r, pick("#6fa35a", "#1f3b34"))).join("")}${circle(-26, -216, 54, pick("#8bbd70", "#2a4c42"))}</g>`).join("")}
      <g transform="translate(330 850)">${path("M-150 30L-60 -8H150L70 30Z", pick("#d2466a", "#7a3350"))}${path("M-150 30L-60 -8H150L70 30Z", "none", `stroke="${pick("#fff3ea", "#b98a9b")}" stroke-width="5" stroke-dasharray="26 18"`)}${rect(-16, -30, 44, 26, pick("#c98f62", "#7a5638"), 'rx="4"')}</g>
      ${night ? `${rect(700, 520, 9, 330, "#0e1a2b")}${glow(704, 520, 260, "#ffe8b0", 0.7)}${circle(704, 516, 16, "#fff6d8")}` : ""}${times(6, (i) => `<g transform="translate(${760 + i * 54} ${690 + (i % 2) * 14})">${path("M-14 0q14 14 30 0l8 -12h-12z", pick("#fff", "#c6d3de"))}${circle(15, -13, 6, pick("#fff", "#c6d3de"))}</g>`)}`,
  };
}

function gym() {
  return {
    name: "The gym, Huam-dong", focus: [800, 500], inks: { band: "#23272f", ink: "#f3f3ee", accent: "#ffa566", muted: "#a5acb8" },
    art: `${blend(["#5b6675", "#444d5b"], (g) => rect(-100, -100, 1800, 1000, g))}${rect(-100, 470, 1800, 330, "#39414e")}
      <g transform="translate(180 90)">${rect(0, 0, 620, 420, "#8e9cac", 'stroke="#2a303a" stroke-width="12"')}${path("M20 410L240 10H340L120 410ZM300 410L520 10H560L340 410Z", "#b7c4d1", 'opacity=".55"')}</g>${rect(860, 90, 330, 300, "#cfe3e8", 'stroke="#2a303a" stroke-width="12"')}<g><clipPath id="gw"><rect x="866" y="96" width="318" height="288"/></clipPath><g clip-path="url(#gw)">${sky("#a9d3dc", "#f2e6c8")}${namsan(1030, 390, 0.7, "#88b08c", "#8c7a70", "#fff0d2")}</g></g>${stroke("M1025 90V390", "#2a303a", 9)}
      <g transform="translate(1260 110)">${rect(0, 0, 270, 330, "#f3eee2")}${words(135, 62, 40, "운동", "#a02c42", 'text-anchor="middle"')}${stroke("M40 100H230", "#2a303a", 9)}${rect(28, 88, 20, 26, "#2a303a")}${rect(222, 88, 20, 26, "#2a303a")}${stroke("M60 190C100 150 170 150 210 190", "#54617a", 12)}${stroke("M50 280L120 236L160 280L226 250", "#54617a", 12)}${words(135, 142, 24, "LIFT", "#2a303a", 'text-anchor="middle"')}${words(135, 222, 24, "HOLD", "#2a303a", 'text-anchor="middle"')}${words(135, 314, 24, "ROW", "#2a303a", 'text-anchor="middle"')}</g>
      ${times(4, (i) => `${stroke(`M${120 + i * 460} -100V40`, "#2a303a", 5)}${rect(20 + i * 460, 40, 200, 16, "#fff6dc")}${glow(120 + i * 460, 56, 220, "#fff3cf", 0.35)}`)}
      ${floor(780, ["#6e5b52", "#4d3f3c"])}${times(8, (i) => stroke(`M${i * 230 - 40} 780L${(i - 3.5) * 330 + 720} 1100`, "#5e4d47", 4))}
      <g transform="translate(120 640)">${rect(0, 0, 330, 16, "#1f242c")}${rect(0, 90, 330, 16, "#1f242c")}${rect(10, -30, 14, 260, "#2a303a")}${rect(306, -30, 14, 260, "#2a303a")}${times(4, (i) => `<g transform="translate(${54 + i * 74} 0)">${rect(-20, -22, 40, 8, "#c3c9d0")}${rect(-30, -36, 14, 34, ["#d2466a", "#e5b94c", "#5b8fc4", "#8d959b"][i], 'rx="4"')}${rect(16, -36, 14, 34, ["#d2466a", "#e5b94c", "#5b8fc4", "#8d959b"][i], 'rx="4"')}</g><g transform="translate(${54 + i * 74} 66)">${circle(0, 0, 25, ["#5b8fc4", "#8d959b", "#d2466a", "#e5b94c"][i])}${circle(0, 0, 8, "#1f242c")}</g>`)}</g>
      ${stroke("M1240 -100V300", "#c3c9d0", 6, 'stroke-dasharray="12 7"')}<g transform="translate(1240 300)">${path("M-48 20C-48 -6 48 -6 48 20V310C48 344 -48 344 -48 310Z", "#a02c42")}${path("M18 0C40 2 48 10 48 20V310C48 330 34 334 18 336Z", "#7d2032")}${rect(-48, 70, 96, 14, "#f3eee2")}${rect(-48, 250, 96, 14, "#f3eee2")}</g>
      <g transform="translate(1330 850)">${rect(0, 24, 300, 14, "#1f242c")}${circle(270, 0, 44, "#8d959b", 'stroke="#1f242c" stroke-width="8"')}${rect(90, 0, 64, 18, "#d2466a", 'rx="8"')}${stroke("M270 0L170 -16", "#e9e4d8", 5)}</g>${path("M500 900H980L1040 990H440Z", "#5b8fa0")}${path("M500 900H980L988 912H492Z", "#7fb0bf")}<g transform="translate(560 852)">${circle(0, 0, 46, "#c9a2ff")}${circle(-14, -16, 13, "#fff", 'opacity=".4"')}</g>`,
  };
}

function bath() {
  return {
    name: "The baths, Yongsan", focus: [800, 500], weather: "", inks: { band: "#f7e8d2", ink: "#35241a", accent: "#a63e0d", muted: "#765c48" },
    art: `${rect(-100, -100, 1800, 1200, "#e0a76a")}${times(19, (i) => rect(-100 + i * 100, -100, 94, 760, i % 3 ? "#e6b074" : "#dca064"))}${rect(-100, 120, 1800, 18, "#b97c44")}
      ${[[60, "소금방", "58°", "#f3d9d0"], [360, "숯방", "71°", "#8a7f78"], [1010, "황토방", "64°", "#cf8a55"], [1310, "얼음방", "4°", "#cfe7f2"]].map(([x, t, d, c]) => `<g transform="translate(${x} 260)">${path("M0 400V130C0 -44 230 -44 230 130V400Z", "#8a5a30")}${path("M22 400V134C22 -14 208 -14 208 134V400Z", c)}${path("M60 400V214C60 130 170 130 170 214V400Z", "#3d281a")}${path("M60 400V214C60 130 170 130 170 214V400Z", "#ffb04a", 'opacity=".28"')}${rect(50, -92, 130, 46, "#fff6e4", 'rx="6"')}${words(115, -59, 29, t, "#5a3a1c", 'text-anchor="middle"')}${circle(212, 60, 32, "#fff6e4", 'stroke="#8a5a30" stroke-width="5"')}${words(212, 70, 25, d, "#5a3a1c", 'text-anchor="middle"')}</g>`).join("")}
      <g transform="translate(690 250)">${rect(0, 0, 220, 330, "#fff6e4", 'rx="10"')}${rect(16, 60, 188, 250, "#cfe0dc")}${words(110, 44, 31, "계란·식혜", "#a02c42", 'text-anchor="middle"')}${times(3, (j) => times(5, (i) => `<ellipse cx="${40 + i * 35}" cy="${110 + j * 74}" rx="13" ry="17" fill="${j === 1 ? "#a8714a" : "#f3e3cf"}"/>`) + rect(20, 128 + j * 74, 180, 7, "#8fa9a4"))}</g>
      ${floor(660, ["#cd9253", "#b47a42"])}${times(8, (j) => stroke(`M-100 ${690 + j * 48}H1700`, "#bd8449", 3) + times(9, (i) => stroke(`M${i * 210 - 60 + (j % 2) * 100} ${690 + j * 48}v48`, "#bd8449", 3)))}
      ${[[170, 800, "#e2a066", 1], [470, 756, "#e2a066", -1], [1130, 770, "#e2a066", 1], [1440, 830, "#e2a066", -1]].map(([x, y, c, s]) => `<g transform="translate(${x} ${y}) scale(${s} 1)">${path("M-130 40C-132 6 -90 -6 -40 -2L90 6C130 10 140 40 120 44Z", c, 'stroke="#a86a34" stroke-width="3"')}${circle(-150, 18, 25, "#e8b999")}${path("M-178 10C-176 -20 -126 -22 -124 10Z", "#fbf4e6")}${circle(-180, 8, 12, "#fbf4e6")}${circle(-122, 8, 12, "#fbf4e6")}${rect(-196, 38, 66, 16, "#b8323f", 'rx="6"')}</g>`).join("")}
      ${times(5, (i) => `<g opacity=".28">${stroke(`M${200 + i * 300} 250q30 -40 0 -80t0 -80t0 -80`, "#fff", 20)}</g>`)}`,
  };
}

function nineteen() {
  const boxes = (x, y, w, seed) => { const roll = dice(seed); let at = 0; let out = ""; while (at < w - 40) { const bw = 34 + roll() * 52; const h = 40 + roll() * 56; out += rect(x + at, y - h, bw, h, ["#e6c9a4", "#c9a2b8", "#d9c4d6", "#8c5f86", "#f1e2cf", "#a9785f"][Math.floor(roll() * 6)], 'rx="4"'); at += bw + 6; } return out; };
  return {
    name: "Nineteen, up one flight", focus: [800, 500], inks: { band: "#2c1527", ink: "#fdeef4", accent: "#ffb089", muted: "#c3a0b2" },
    art: `${blend(["#5c2546", "#43183a"], (g) => rect(-100, -100, 1800, 1200, g))}${times(18, (i) => rect(-90 + i * 100, -100, 46, 900, "#642a4d", 'opacity=".6"'))}
      ${glow(800, 200, 620, "#ff9fb8", 0.4)}${sign(620, 70, 360, 110, "열아홉", "#ff9fc4", "#33102a", { size: 78 })}
      ${[[180, 250], [180, 400], [180, 550], [1020, 250], [1020, 400], [1020, 550]].map(([x, y], i) => `${boxes(x, y + 90, 400, 60 + i)}${rect(x - 14, y + 90, 428, 15, "#8a4a5e")}${rect(x - 14, y + 105, 428, 7, "#33102a")}`).join("")}
      ${path("M-100 -100H140C120 300 170 560 100 1000H-100Z", "#a62a4c")}${times(4, (i) => stroke(`M${-60 + i * 48} -100C${-80 + i * 48} 300 ${-30 + i * 48} 600 ${-70 + i * 48} 1000`, "#842040", 12))}${path("M1700 -100H1460C1480 300 1430 560 1500 1000H1700Z", "#a62a4c")}${times(4, (i) => stroke(`M${1660 - i * 48} -100C${1680 - i * 48} 300 ${1630 - i * 48} 600 ${1670 - i * 48} 1000`, "#842040", 12))}
      ${floor(790, ["#582340", "#371229"])}<g transform="translate(470 690)">${rect(0, 0, 660, 240, "#7a3a4c", 'rx="10"')}${rect(-16, -18, 692, 34, "#a5596a", 'rx="8"')}${times(5, (i) => rect(24 + i * 126, 44, 106, 170, "#6a3042", 'rx="6"'))}</g>
      <g transform="translate(560 640)">${rect(0, 0, 120, 34, "#d8b45e", 'rx="6"')}${rect(14, -44, 92, 48, "#f1d99a", 'rx="6"')}${words(60, -10, 26, "19", "#6a3042", 'text-anchor="middle"')}</g>
      <g transform="translate(940 630)">${circle(0, 14, 34, "#e6a4c0")}${stroke("M-26 2Q0 26 28 8M-30 18Q0 40 32 20M-14 -14Q14 8 26 30", "#c77a9c", 4)}${circle(56, 24, 24, "#a9cbe8")}${stroke("M38 14Q56 34 76 20", "#7ba3c7", 4)}${stroke("M-10 -44L30 30M34 -46L-6 30", "#f1e2cf", 6)}</g>
      <g transform="translate(300 850)">${path("M-60 -40H60L46 60H-46Z", "#33102a")}${leaves(0, -40, 0.8, "#6e8f6a", "#4f7352", "#33102a")}</g>${glow(1290, 180, 180, "#ffd2a0", 0.6)}${circle(1290, 180, 30, "#ffe7bf")}${stroke("M1290 -100V150", "#33102a", 5)}`,
  };
}

function club() {
  const roll = dice(121);
  return {
    name: "Phase, down two flights", focus: [800, 500], inks: { band: "#130f26", ink: "#f4efff", accent: "#ffab86", muted: "#a99fc9" },
    art: `${blend(["#0f0b22", "#241748", "#3a1f5e"], (g) => rect(-100, -100, 1800, 1200, g))}${times(12, (i) => rect(-100 + i * 150, -100, 8, 900, "#1d1440"))}
      ${[[180, "#ff6fae", -26], [480, "#8f7bff", -12], [800, "#ffd36a", 0], [1120, "#5fb8ff", 12], [1420, "#ff6fae", 26]].map(([x, c, a]) => `<g transform="translate(${x} -60) rotate(${a})">${blend([[c, 0, 0.62], [c, 100, 0]], (g) => path("M-20 0H20L170 980H-170Z", g))}</g>${circle(x, -20, 26, c)}`).join("")}
      ${stroke("M800 -100V120", "#6d5fa0", 4)}${glow(800, 200, 300, "#fff", 0.35)}${circle(800, 200, 80, "#8d80c4")}${times(7, (j) => times(9, (i) => { const y = 200 - 66 + j * 22; const half = Math.sqrt(Math.max(0, 80 * 80 - (y - 200) ** 2)); return rect(800 - half + (i * half * 2) / 9, y - 9, (half * 2) / 9 - 3, 18, ["#fff", "#c9beff", "#ffb8d8", "#9fd8ff", "#6f62ac"][Math.floor(roll() * 5)]); }))}
      <g transform="translate(560 420)">${rect(0, 40, 480, 250, "#1a1236", 'rx="10"')}${rect(-20, 24, 520, 26, "#4b3b86", 'rx="8"')}${times(16, (i) => rect(26 + i * 28, 250 - ((i * 47) % 130), 18, 20 + ((i * 47) % 130), ["#ff6fae", "#ffd36a", "#5fb8ff"][i % 3], 'opacity=".9"'))}${circle(110, 14, 46, "#2c2058")}${circle(110, 14, 13, "#ffd36a")}${circle(370, 14, 46, "#2c2058")}${circle(370, 14, 13, "#ff6fae")}${rect(190, -10, 100, 32, "#4b3b86", 'rx="5"')}</g>
      ${[130, 1290].map((x) => `<g transform="translate(${x} 340)">${rect(0, 0, 180, 390, "#120d28", 'rx="10" stroke="#4b3b86" stroke-width="5"')}${circle(90, 90, 54, "#2c2058")}${circle(90, 90, 20, "#8d80c4")}${circle(90, 260, 74, "#2c2058")}${circle(90, 260, 28, "#8d80c4")}</g>`).join("")}
      ${floor(740, ["#2c1d55", "#140e2c"])}${times(5, (j) => times(12, (i) => path(`M${-160 + i * 160 + j * 8} ${752 + j * 56}h140l12 44h-164z`, ["#ff6fae", "#5fb8ff", "#8f7bff", "#ffd36a"][(i * 3 + j * 5) % 4], `opacity="${0.12 + ((i + j) % 3) * 0.1}"`)))}
      ${crowd(860, 29, ["#0d0920", "#140e2c", "#1b1339"], 15, 1)}${times(8, (i) => stroke(`M${80 + i * 210} 700q${(i % 2 ? 1 : -1) * 30} -70 ${(i % 3) * 16 - 10} -130`, "#0d0920", 20))}`,
  };
}

function market() {
  return {
    name: "Mum's market, Mangwon", focus: [800, 520], inks: { band: "#f8ead0", ink: "#33231a", accent: "#a83a10", muted: "#755d47" },
    art: `${rect(-100, -100, 1800, 1200, "#d9c7a6")}${blend(["#fdf6e2", "#e9d6b0"], (g) => path("M560 700V300L800 180L1040 300V700Z", g))}
      ${path("M-100 -100H1700L1040 300L800 180L560 300Z", "#b9d4d2")}${times(9, (i) => stroke(`M${-100 + i * 225} -100L${560 + i * 60} ${300 - (i < 5 ? i : 8 - i) * 30}`, "#7f9c9a", 7))}${stroke("M-100 -40L800 -10L1700 -40M160 60L800 60L1440 60M380 190L800 120L1220 190", "#7f9c9a", 6)}
      ${times(11, (i) => `${stroke(`M${70 + i * 146} -100V${40 + (i % 3) * 26}`, "#8a6a4e", 3)}${rect(38 + i * 146, 40 + (i % 3) * 26, 64, 48, ["#d2466a", "#e5b94c", "#5b8fc4", "#7bb053"][i % 4], 'rx="5"')}`)}
      ${[[-100, 1], [1700, -1]].map(([x, s]) => `<g transform="translate(${x} 0) scale(${s} 1)">${path("M0 150L560 300V730L0 900Z", "#8a5b40")}${path("M0 250L600 340V400L0 370Z", s > 0 ? "#cf4552" : "#3a7d5c")}${times(6, (i) => path(`M${i * 100} ${250 + i * 15}l50 7.500v${112 - i * 9}l-50 -3z`, "#fff6e4"))}${path("M0 390L560 410V640L0 640Z", "#4b3022")}${path("M0 390L560 410V640L0 640Z", "#ffcf84", 'opacity=".28"')}${path("M0 640L590 620V720L0 860Z", "#b98a5c")}</g>`).join("")}
      ${sign(130, 176, 300, 76, "반찬 40", "#fff3d0", "#a02c42", { size: 50, shine: 0 })}${sign(1190, 176, 280, 76, "전·튀김", "#fff3d0", "#2f6b52", { size: 48, shine: 0 })}
      ${times(3, (j) => times(5, (i) => { const x = 10 + i * 100 - j * 10; const y = 650 + j * 52 - i * 6; return `<ellipse cx="${x}" cy="${y + 8}" rx="50" ry="18" fill="#e9e2d2"/><ellipse cx="${x}" cy="${y}" rx="42" ry="17" fill="${["#c8323a", "#6d9a4c", "#e5b94c", "#8a5131", "#e2703d", "#f1e2cf", "#4d6a4c"][(i * 2 + j * 3) % 7]}"/><ellipse cx="${x - 6}" cy="${y - 5}" rx="24" ry="8" fill="#fff" opacity=".22"/>`; }))}
      ${times(3, (j) => times(5, (i) => { const x = 1590 - i * 100 + j * 10; const y = 650 + j * 52 - i * 6; return `${rect(x - 44, y - 12, 88, 34, "#a9785f", 'rx="5"')}${times(4, (k) => circle(x - 30 + k * 20, y - 14, 14, ["#e5b94c", "#c98f3f", "#d2a45a"][(i + k) % 3]))}`; }))}
      ${floor(840, ["#a99578", "#8a7760"])}${times(12, (i) => stroke(`M${i * 150 - 60} 840l${(i - 6) * 20} 260`, "#9c886c", 4))}${path("M620 700H980L1130 1100H470Z", "#cbb58f", 'opacity=".6"')}${times(5, (i) => `<g opacity=".4">${stroke(`M${1240 + i * 60} 600q18 -30 0 -60t0 -60`, "#fff", 12)}</g>`)}`,
  };
}

/** Somebody's room, very late. Nobody's in the picture. That's their business. */
function room() {
  return {
    name: "A room, very late", focus: [800, 480], inks: { band: "#1b1a30", ink: "#f6eefa", accent: "#ffb08a", muted: "#a8a1c2" },
    art: `${blend(["#2c2a4e", "#201e3b"], (g) => rect(-100, -100, 1800, 1200, g))}<clipPath id="rw"><rect x="430" y="90" width="740" height="560"/></clipPath><g clip-path="url(#rw)">${sky("#0f1836", "#2a2e63", "#74527f")}${circle(980, 210, 50, "#fff0cf")}${glow(980, 210, 260, "#fff0cf", 0.4)}${stars(163, 430, 740, 380)}${namsan(720, 560, 0.9, "#1a2147", "#48528a", "#ffe2a8")}${city(650, { count: 12, seed: 131, wall: ["#1b2148", "#232a57"], side: "#161b3c", lit: "#ffd98a", dim: "#2a3163", low: 40, high: 170, wide: [60, 110], chance: 0.22, from: 400, to: 1200 })}</g>
      ${stroke("M430 90H1170V650H430ZM800 90V650", "#4c477c", 16)}${rect(396, 650, 808, 26, "#4c477c")}
      ${path("M330 40H560C520 280 590 480 500 780H300Z", "#6b4a78")}${times(4, (i) => stroke(`M${366 + i * 46} 40C${346 + i * 46} 300 ${386 + i * 34} 520 ${342 + i * 42} 780`, "#553a63", 10))}${path("M1270 40H1040C1080 280 1010 480 1100 780H1300Z", "#6b4a78")}${times(4, (i) => stroke(`M${1234 - i * 46} 40C${1254 - i * 46} 300 ${1214 - i * 34} 520 ${1258 - i * 42} 780`, "#553a63", 10))}${rect(270, 26, 1060, 16, "#8d7aa8", 'rx="8"')}
      ${floor(780, ["#2b2442", "#191530"])}${rect(1330, 610, 210, 26, "#5a4668", 'rx="5"')}${rect(1350, 636, 14, 260, "#443452")}${rect(1506, 636, 14, 260, "#443452")}${glow(1434, 540, 300, "#ffbf80", 0.6)}<g transform="translate(1434 610)">${rect(-26, -56, 52, 56, "#d8c7dd", 'rx="6"')}${path("M0 -64C-14 -82 -4 -98 0 -112C6 -94 16 -80 0 -64Z", "#ffe0a0")}</g>${rect(1360, 590, 40, 20, "#8fbba8", 'rx="4"')}
      <g transform="translate(60 520)">${path("M30 0C30 -20 70 -20 70 0L78 330H22Z", "#443452")}${rect(-10, 320, 130, 16, "#443452")}${path("M0 30C30 10 80 10 104 34L128 210C90 230 30 226 -16 206Z", "#c19a6b")}${path("M60 20C90 14 104 30 104 34L128 210L80 222Z", "#99754c")}${path("M10 150L96 130L112 250L20 262Z", "#7a8fc0")}</g>
      <g transform="translate(560 850)">${path("M-40 10C-40 -16 20 -20 46 -4L60 14C40 26 -20 26 -40 10Z", "#4d3f63")}${path("M50 30C50 4 110 0 136 16L150 34C130 46 70 46 50 30Z", "#5c4b74")}</g><g transform="translate(860 860)">${path("M-36 6C-30 -18 30 -22 52 0L60 16C30 28 -20 26 -36 6Z", "#8c2f5d")}${path("M44 28C52 4 110 2 130 24L136 38C106 48 60 46 44 28Z", "#74264d")}</g>`,
  };
}

function wedding() {
  const lantern = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${stroke("M0 -60V-34", "#5a4135", 3)}${glow(0, 0, 90, "#ffe0a0", 0.5)}<ellipse rx="34" ry="36" fill="${c}"/><ellipse rx="14" ry="36" fill="#fff" opacity=".25"/>${rect(-16, -40, 32, 8, "#5a4135")}${rect(-16, 32, 32, 8, "#5a4135")}${stroke("M0 40V66", "#c22f3f", 5)}</g>`;
  return {
    name: "A courtyard, with everybody in it", focus: [800, 500], weather: "motes", inks: { band: "#fbf0e0", ink: "#34221f", accent: "#a5371a", muted: "#785a50" },
    art: `${sky("#f0c5b6", "#f9dfc0", "#f7efd8")}${hills(420, 60, 37, "#d9bfa8")}${namsan(1220, 430, 0.6, "#c2ad98", "#8c6f66", "#fff0d2")}
      ${path("M-100 330C200 250 420 300 800 262C1180 300 1400 250 1700 330L1660 400H-60Z", "#4c4a56")}${times(34, (i) => stroke(`M${-80 + i * 51} ${306 - Math.abs(i - 17) * -1.600}l${(17 - i) * 1.500} 90`, "#3a3843", 8))}${path("M-100 330C200 250 420 300 800 262C1180 300 1400 250 1700 330L1710 316C1400 232 1180 284 800 244C420 284 200 232 -110 316Z", "#6a6875")}
      ${rect(-60, 398, 1720, 26, "#a34a36")}${rect(-60, 424, 1720, 12, "#3a7d5c")}${times(7, (i) => rect(-30 + i * 270, 434, 34, 380, "#a34a36"))}${times(6, (i) => `${rect(4 + i * 270, 436, 236, 330, "#f6ead2")}${stroke(`M${4 + i * 270 + 59} 436V766M${4 + i * 270 + 118} 436V766M${4 + i * 270 + 177} 436V766M${4 + i * 270} 520H${240 + i * 270}M${4 + i * 270} 600H${240 + i * 270}M${4 + i * 270} 680H${240 + i * 270}`, "#c9ab84", 6)}`)}
      ${stroke("M-100 90C240 230 560 210 800 150C1040 210 1360 230 1700 90", "#5a4135", 4)}${[[60, 200, "#e0788f"], [250, 244, "#f2cf5b"], [450, 250, "#9fb8dc"], [640, 236, "#e0788f"], [960, 236, "#f2cf5b"], [1150, 250, "#e0788f"], [1350, 244, "#9fb8dc"], [1540, 200, "#f2cf5b"]].map(([x, y, c]) => lantern(x, y, c)).join("")}
      ${floor(770, ["#e6d3b3", "#cbb48f"])}${path("M600 770H1000L1130 1100H470Z", "#d9566a")}${path("M620 770H980L1100 1100H500Z", "#e8788a")}
      <g transform="translate(1240 700)">${rect(-130, 0, 260, 120, "#c22f3f")}${rect(-146, -14, 292, 20, "#8e2f45")}${times(5, (i) => circle(-86 + i * 22, -26 - (i % 2) * 18, 13, "#e9a03b"))}${times(4, (i) => circle(34 + i * 20, -26 - (i % 2) * 18, 12, "#b8323f"))}<ellipse cx="-4" cy="-30" rx="14" ry="20" fill="#7bb053"/></g>
      ${[[150, 1], [1450, -1]].map(([x, s]) => `<g transform="translate(${x} 770) scale(${s} 1)">${path("M-50 -20H50L36 110H-36Z", "#7f9bb0")}${times(12, (i) => circle(-50 + (i * 37) % 104, -50 - ((i * 53) % 110), 22, ["#f7bcd2", "#fff6ec", "#e0788f", "#f2cf5b"][i % 4]))}${stroke("M-20 -20Q-30 -90 -60 -150M20 -20Q24 -100 60 -160", "#6e8f5a", 5)}</g>`).join("")}`,
  };
}

export const TOWN = {
  map, mall, euljiro, seongsu, hongdae, park, park_night: () => park({ night: true }), gym, bath, nineteen, club, market, room, wedding,
};
export const MAP = { width: 1000, height: 800 };
