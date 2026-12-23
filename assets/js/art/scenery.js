// Seoul in 2058, drawn in code. Each place is a function that returns:
//
//   name     for the editor
//   inks     four colours the interface borrows while the place is showing
//   weather  "rain", "snow", "motes" or "mist", if there is any
//   focus    [x, y] the point to keep in frame when the screen crops the picture
//   art      SVG in a 1600 x 1000 space, far to near
//
// Places by day have a light band under them, and places by night a dark one.
// tools/check.mjs fails if any of the inks is hard to read.

const WIDTH = 1600;
const HEIGHT = 1000;

/* ------------------------------------------------------------------ helpers */

function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (v) => Math.round(v * 10) / 10;
const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join("");
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const stroke = (d, color, w = 3, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const words = (x, y, size, text, fill, extra = "") => `<text x="${n(x)}" y="${n(y)}" font-family="Do Hyeon, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`;

let uid = 0;
function blend(stops, draw, flat = false) {
  const id = `s${(uid += 1)}`;
  const step = 100 / (stops.length - 1);
  return `<linearGradient id="${id}" x1="0" y1="0" ${flat ? 'x2="1" y2="0"' : 'x2="0" y2="1"'}>${stops.map((stop, i) => {
    const [color, at = i * step, alpha = 1] = [stop].flat();
    return `<stop offset="${n(at)}%" stop-color="${color}" stop-opacity="${alpha}"/>`;
  }).join("")}</linearGradient>${draw(`url(#${id})`)}`;
}
function glow(x, y, r, color, alpha = 0.7, squash = 1) {
  const id = `s${(uid += 1)}`;
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${alpha}"/><stop offset=".45" stop-color="${color}" stop-opacity="${n(alpha * 0.32 * 10) / 10}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * squash)}" fill="url(#${id})"/>`;
}
const sky = (...stops) => blend(stops, (g) => rect(-100, -100, 1800, 1200, g));

/** A range of hills. Seoul has one at the end of every street. */
function hills(y, height, seed, fill) {
  const roll = dice(seed);
  const a = [roll(), roll(), roll(), roll()].map((v) => v * 6.28);
  let d = "M-100 1100";
  for (let x = -100; x <= 1700; x += 20) {
    const t = x / 230;
    d += `L${x} ${n(y - (Math.sin(t * 0.8 + a[0]) + Math.sin(t * 2.1 + a[1]) * 0.42 + Math.abs(Math.sin(t * 3.7 + a[2])) * 0.3 + Math.sin(t * 9 + a[3]) * 0.05) * height)}`;
  }
  return path(`${d}L1700 1100Z`, fill);
}

/** A tower with rows of windows, some of them lit. */
function tower(x, y, w, { wall, side = "", lit, dim, seed = 1, chance = 0.4, cols = 6, row = 22, top = "", base = 1100 }) {
  const roll = dice(seed);
  const cw = w / cols;
  let on = "";
  let off = "";
  for (let j = 0; j < Math.min(46, (base - y - 26) / row); j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const d = `M${n(x + i * cw + cw * 0.2)} ${n(y + 18 + j * row)}h${n(cw * 0.6)}v${n(row * 0.5)}h${n(-cw * 0.6)}z`;
      if (roll() < chance) on += d;
      else off += d;
    }
  }
  const crown = {
    slant: path(`M${x} ${y + 1}L${x + w} ${n(y - w * 0.42)}V${y + 1}Z`, wall),
    garden: `${times(5, (i) => circle(x + w * (0.12 + i * 0.19), y - 6, w * 0.11, side || dim))}`,
    mast: `${rect(x + w * 0.46, y - 74, 5, 76, wall)}${circle(x + w * 0.46 + 2.5, y - 76, 5, "#ff7d45")}`,
    ring: `<ellipse cx="${n(x + w / 2)}" cy="${n(y - 12)}" rx="${n(w * 0.62)}" ry="13" fill="none" stroke="${side || wall}" stroke-width="9"/>`,
  }[top] || "";
  return `${crown}${rect(x, y, w, base - y, wall)}${side ? rect(x + w * 0.74, y, w * 0.26, base - y, side, 'opacity=".55"') : ""}${off ? path(off, dim) : ""}${on ? path(on, lit) : ""}`;
}
function city(y, { count, seed, wall, side, lit, dim, low = 60, high = 260, wide = [60, 130], chance, row = 20, from = -60, to = 1660, base }) {
  const roll = dice(seed);
  const crowns = ["", "", "slant", "garden", "mast", "ring", ""];
  let x = from;
  const step = (to - from) / count;
  return times(count, (i) => {
    const w = wide[0] + roll() * (wide[1] - wide[0]);
    const h = low + roll() ** 1.6 * (high - low);
    x = from + i * step + roll() * step * 0.4;
    return tower(x, y - h, w, { wall: Array.isArray(wall) ? wall[Math.floor(roll() * wall.length)] : wall, side, lit, dim, seed: seed * 31 + i, chance, cols: Math.max(3, Math.round(w / 17)), row, top: crowns[Math.floor(roll() * crowns.length)], base });
  });
}

/** Namsan, and the tower on top of it. */
const namsan = (x, y, s, hill, mast, light) => `<g transform="translate(${x} ${y}) scale(${s})">${path("M-360 0C-240 -40 -150 -128 -40 -146C60 -160 170 -70 360 0Z", hill)}${rect(-7, -262, 14, 120, mast)}${path("M-26 -262H26L18 -238H-18Z", mast)}${rect(-20, -286, 40, 24, light)}${rect(-3, -366, 6, 82, mast)}${circle(0, -368, 6, "#ff7d45")}</g>`;

/** The lanes that delivery drones keep to, a hundred metres up. */
const lanes = (color, seed, y = 190, count = 16) => {
  const roll = dice(seed);
  return `${stroke(`M-100 ${y}C400 ${y - 60} 900 ${y + 50} 1700 ${y - 30}`, color, 1.5, 'opacity=".35"')}${stroke(`M-100 ${y + 70}C500 ${y + 120} 1000 ${y} 1700 ${y + 60}`, color, 1.5, 'opacity=".25"')}${times(count, () => { const x = roll() * 1700 - 50; const low = roll() < 0.5; return circle(x, low ? y + 78 + Math.sin(x / 260) * 22 : y - 8 + Math.sin(x / 300) * 26, 2 + roll() * 2, color); })}`;
};

const river = (y, top, low, shine, seed = 3) => {
  const roll = dice(seed);
  return `${blend([top, low], (g) => rect(-100, y, 1800, 1100 - y, g))}${times(34, () => { const at = roll() ** 1.5; const yy = y + 8 + at * 260; const w = 30 + roll() * 130 * (0.5 + at); return rect(roll() * 1700 - 60, yy, w, 2 + at * 4, shine, `opacity="${n(0.2 + roll() * 0.5)}" rx="2"`); })}`;
};

const bridge = (y, color, lit = "") => `${rect(-100, y, 1800, 16, color)}${times(12, (i) => `${rect(-70 + i * 150, y + 14, 20, 90, color)}${stroke(`M${-60 + i * 150} ${y + 78}Q${15 + i * 150} ${y + 18} ${90 + i * 150} ${y + 78}`, color, 9)}`)}${lit ? times(24, (i) => circle(-60 + i * 75, y - 14, 4, lit) + rect(-61 + i * 75, y - 12, 2, 13, color)) : ""}`;

function sign(x, y, w, h, text, fill, back, { size = h * 0.62, upright = false, shine = 0.35 } = {}) {
  const letters = [...text];
  return `${shine ? glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.9, fill, shine, h > w ? 1 : 0.7) : ""}${rect(x, y, w, h, back, `rx="5" stroke="${fill}" stroke-width="4"`)}${upright
    ? letters.map((letter, i) => words(x + w / 2, y + (h / letters.length) * (i + 0.5) + size * 0.36, size, letter, fill, 'text-anchor="middle"')).join("")
    : words(x + w / 2, y + h / 2 + size * 0.36, size, text, fill, 'text-anchor="middle"')}`;
}

const leaves = (x, y, s, a, b, pot) => `<g transform="translate(${x} ${y}) scale(${s})">${path("M0 0C-20 -60 -70 -80 -92 -62C-66 -46 -40 -20 -4 0Z", a)}${path("M0 0C14 -74 62 -104 88 -92C70 -62 40 -24 6 0Z", a)}${path("M0 0C-22 -80 -12 -140 8 -160C24 -120 16 -60 6 0Z", b)}${path("M0 0C-40 -36 -96 -34 -110 -10C-74 -8 -30 -4 0 2Z", b)}${path("M2 0C40 -44 86 -44 106 -24C70 -16 32 -4 4 2Z", b)}${path("M-34 -2H36L28 56H-26Z", pot)}</g>`;

/* ------------------------------------------------------------------- places */

const NIGHT = { band: "#14202c", ink: "#eef4ef", accent: "#ff9c6b", muted: "#93a9ad" };

function skyline() {
  return {
    name: "Seoul, from the river", focus: [800, 520],
    inks: { band: "#f3ede0", ink: "#1f2a2c", accent: "#b13f12", muted: "#5d6b69" },
    art: `${sky("#f7b48b", "#fbd3a8", "#f6e6c8", "#dfe8d6")}${circle(1130, 392, 88, "#fff3d6")}${circle(1130, 392, 150, "#fff3d6", 'opacity=".28"')}
      ${hills(520, 74, 4, "#d9b9a2")}${hills(560, 52, 9, "#c2a898")}${lanes("#b6603a", 7, 150, 20)}${namsan(610, 602, 0.8, "#a59a8a", "#8c6f66", "#fff0d2")}
      ${city(640, { count: 26, seed: 5, wall: ["#c4ab9c", "#b79f94", "#cfb7a5"], side: "#a68d84", lit: "#fff1cf", dim: "#ae968b", low: 40, high: 260, wide: [46, 90], chance: 0.24, row: 17 })}
      ${city(690, { count: 15, seed: 21, wall: ["#8fa79b", "#7f988e", "#a0b3a5"], side: "#6c867d", lit: "#ffe9b8", dim: "#748e85", low: 60, high: 330, wide: [70, 130], chance: 0.28, row: 20 })}
      ${bridge(694, "#5c7a72", "#fff1cf")}${river(716, "#cfe0cf", "#8fb5a6", "#fff6de", 8)}
      ${path("M-100 960C200 900 420 942 700 950C1000 960 1300 900 1700 930V1100H-100Z", "#4c7265")}`,
  };
}

function clinic({ snow = false } = {}) {
  const cold = snow;
  return {
    name: snow ? "The clinic, week twelve" : "The clinic, floor 31", focus: [820, 480], weather: "",
    inks: cold ? { band: "#e9eff0", ink: "#1d2a30", accent: "#17655a", muted: "#566a70" } : { band: "#e4eee7", ink: "#1b2c28", accent: "#a93c12", muted: "#53695f" },
    art: `${cold ? sky("#c9d4dc", "#dde5e8", "#eef1ee") : sky("#8fa6a4", "#b3c4bc", "#d3dccd")}${hills(430, 60, 6, cold ? "#b4c2cb" : "#8ba39d")}${namsan(470, 520, 0.6, cold ? "#a4b4bd" : "#7a948d", "#7f9296", "#fff3da")}
      ${city(560, { count: 22, seed: 12, wall: cold ? ["#a9bac4", "#b7c6cd", "#9cafba"] : ["#7f9a94", "#8fa8a0", "#728d88"], side: cold ? "#8fa3af" : "#647f7a", lit: "#ffe9bd", dim: cold ? "#94a8b3" : "#6d8883", low: 40, high: 300, wide: [50, 100], chance: 0.3, row: 17 })}
      ${bridge(566, cold ? "#7b909c" : "#59736f")}${river(588, cold ? "#cfdbe0" : "#a9c0b6", cold ? "#a5b9c2" : "#7b9a90", "#f7fbf4", 5)}
      ${cold ? times(60, (i) => circle((i * 271) % 1600, (i * 157) % 720, 3 + (i % 4), "#fff", 'opacity=".9"')) : stroke(times(42, (i) => `M${(i * 233) % 1640} ${(i * 131) % 660}l-10 ${40 + (i % 5) * 16}`), "#eaf3ee", 2, 'opacity=".55"')}
      ${rect(-100, -100, 1800, 130, "#f6faf6")}${rect(-100, 26, 1800, 12, "#cfe0d6")}${times(5, (i) => rect(-14 + i * 400, 30, 22, 720, "#eff5f0") + rect(4 + i * 400, 30, 6, 720, "#c6d8cd"))}${rect(-100, 742, 1800, 22, "#f7fbf8")}
      ${blend(["#d8e6dc", "#bcd1c5"], (g) => rect(-100, 762, 1800, 340, g))}${stroke("M-100 800H1700", "#a5bfb1", 3)}
      ${glow(1240, 360, 260, "#6fd9ba", 0.35)}<g transform="translate(1110 230)">${rect(0, 0, 260, 330, "#fdfffd", 'rx="16" stroke="#a5bfb1" stroke-width="5"')}${rect(18, 18, 224, 196, "#17332e", 'rx="8"')}${stroke(snow ? "M34 170C70 160 90 90 130 80C170 74 190 60 226 54" : "M34 170H226", "#ff7d45", 7)}${stroke(snow ? "M34 176C80 170 100 130 140 124C180 120 200 96 226 92" : "M34 180H226", "#6fd9ba", 7)}${words(34, 60, 30, "7", "#dff5ea")}${words(18, 262, 34, "온샘", "#2c7a80")}${words(18, 300, 22, "ONSAEM", "#7d9a90")}</g>
      <g>${path("M90 640C90 596 126 580 190 580H470C530 580 560 604 566 650L580 760H90Z", "#7fb09f")}${path("M90 640C90 610 110 596 150 592L172 760H90Z", "#5f9282")}${rect(74, 750, 540, 46, "#9ec7b7", 'rx="14"')}${rect(112, 794, 22, 220, "#5f7f74")}${rect(548, 794, 22, 220, "#5f7f74")}</g>
      ${leaves(1480, 770, 1.35, "#5c9a7c", "#3f7a61", "#f1ede2")}`,
  };
}

function flat({ day = false } = {}) {
  return {
    name: day ? "Haebangchon flat, morning" : "Haebangchon flat, night", focus: [760, 480],
    inks: day ? { band: "#f5ead7", ink: "#2c211b", accent: "#a5400f", muted: "#716052" } : { band: "#1e2130", ink: "#f7efe2", accent: "#ffa96e", muted: "#a5a2b2" },
    art: `${blend(day ? ["#efdcbf", "#e6c9a4"] : ["#3d3b52", "#2e2c42"], (g) => rect(-100, -100, 1800, 1200, g))}
      <clipPath id="fw${day}"><rect x="420" y="120" width="620" height="430"/></clipPath><g clip-path="url(#fw${day})">${day ? sky("#bfe0dc", "#e8efd8", "#fbeecb") : sky("#101a30", "#2b2f55", "#8a5468")}${day ? "" : circle(910, 200, 34, "#fff0d2")}
      ${namsan(760, 470, 0.86, day ? "#7fa78f" : "#1b2440", day ? "#8c9c98" : "#46507a", "#ffe2a8")}${lanes(day ? "#d98a5e" : "#ffb98a", 11, 190, 12)}
      ${times(5, (j) => times(9, (i) => { const x = 400 + i * 82 + (j % 2) * 34; const y = 430 + j * 30; const lit = (i * 7 + j * 5) % 3 === 0; return rect(x, y, 70, 60, day ? ["#d9a98a", "#e8d2ae", "#c8b8a0"][(i + j) % 3] : ["#2a2f4e", "#343659", "#242a46"][(i + j) % 3]) + path(`M${x - 6} ${y}h82l-10 -16h-62z`, day ? "#4f8f83" : "#20385a") + rect(x + 14, y + 16, 16, 18, lit ? "#ffd98c" : day ? "#8fa79b" : "#1b203a") + rect(x + 42, y + 16, 16, 18, lit && !day ? "#ffb768" : day ? "#9db3a6" : "#1b203a"); }))}</g>
      ${stroke("M420 120H1040V550H420ZM730 120V550M420 330H1040", day ? "#fff8ea" : "#59546f", 16)}${rect(396, 550, 670, 24, day ? "#fff8ea" : "#59546f")}
      ${day ? path("M1040 560L1400 1000H760L420 560Z", "#fff6d8", 'opacity=".4"') : glow(300, 330, 420, "#ffb768", 0.55)}
      ${rect(-100, 690, 1800, 26, day ? "#c98f62" : "#6a4a4c")}${blend(day ? ["#a8683f", "#8a5131"] : ["#49323d", "#33232e"], (g) => rect(-100, 714, 1800, 400, g))}${times(6, (i) => `${rect(-60 + i * 330, 748, 300, 300, day ? "#b97a4d" : "#533a45")}${rect(60 + i * 330, 772, 60, 8, day ? "#f1d9ae" : "#a98a70")}`)}
      ${stroke("M300 -100V200", day ? "#7b5a44" : "#171626", 6)}${path("M220 270C224 216 260 196 300 196C340 196 376 216 380 270Z", day ? "#e2703d" : "#ef8a5a")}${rect(214, 268, 172, 10, "#fff0cf")}
      <g transform="translate(1180 560)">${rect(0, 0, 210, 130, day ? "#f7f2e6" : "#cfc8d6", 'rx="24"')}${rect(16, -26, 178, 40, day ? "#e6dfcf" : "#b2abbd", 'rx="18"')}${rect(66, 46, 78, 34, "#17332e", 'rx="8"')}${words(105, 72, 26, day ? "7:10" : "2:46", "#6fd9ba", 'text-anchor="middle"')}</g>
      <g transform="translate(560 640)">${path("M-70 -36H70C70 22 40 50 0 50C-40 50 -70 22 -70 -36Z", "#3b3f49")}${rect(-84, -48, 168, 16, "#575c68", 'rx="7"')}${path("M78 -44h84q10 0 10 7t-10 7h-84z", "#7b4a2c")}</g>
      ${leaves(1500, 636, 1.05, "#6ea082", "#4b7d63", day ? "#d98a5e" : "#a4583a")}${times(3, (i) => `${rect(90 + i * 66, 600 - (i % 2) * 24, 48, 92 + (i % 2) * 24, ["#8fbba8", "#d99a2b", "#b9566b"][i], 'rx="8"')}${rect(94 + i * 66, 590 - (i % 2) * 24, 40, 14, "#efe6d4", 'rx="5"')}`)}
      <g transform="translate(1290 200)">${rect(0, 0, 190, 250, day ? "#fbf3e2" : "#59546f")}${circle(95, 104, 58, "none", 'stroke="#3f9e6c" stroke-width="20"')}${words(95, 224, 34, "2호선", day ? "#3f6f56" : "#c9e6d6", 'text-anchor="middle"')}</g>`,
  };
}

function mirror({ night = false } = {}) {
  const a = night ? "#2c4a4c" : "#a9cbbd";
  const b = night ? "#36595a" : "#bcd8cb";
  return {
    name: night ? "Bathroom mirror, night" : "Bathroom mirror", focus: [800, 470],
    inks: night ? { band: "#12282b", ink: "#ecf7f0", accent: "#ffa474", muted: "#8fb0ab" } : { band: "#e6f0e8", ink: "#1b2c28", accent: "#a93c12", muted: "#526a60" },
    art: `${rect(-100, -100, 1800, 1200, a)}${times(9, (j) => times(16, (i) => rect(-60 + i * 112, -80 + j * 112, 104, 104, (i * 3 + j * 5) % 7 === 0 ? b : (i + j * 2) % 5 === 0 ? (night ? "#254043" : "#9cc0b1") : a, 'rx="5"')))}
      ${stroke(times(9, (j) => `M-100 ${-84 + j * 112}H1700`) + times(16, (i) => `M${-64 + i * 112} -100V1000`), night ? "#1f3739" : "#d3e6db", 5)}
      ${glow(800, 400, 640, night ? "#ffd9a8" : "#fffbe9", night ? 0.34 : 0.6)}${rect(376, 40, 848, 760, night ? "#ffe3b5" : "#fffdf3", 'rx="60"')}
      <clipPath id="mm${night}"><rect x="400" y="64" width="800" height="712" rx="42"/></clipPath><g clip-path="url(#mm${night})">${blend(night ? ["#4b6a68", "#35504f"] : ["#d9e9e0", "#bdd6ca"], (g) => rect(380, 40, 840, 760, g))}${rect(980, 40, 200, 760, night ? "#2b4341" : "#a9c6b8")}${rect(1000, 40, 160, 760, night ? "#233836" : "#9ab9aa")}${circle(1022, 440, 11, "#e7bd5b")}${path("M400 540L760 64H900L440 776H400Z", "#fff", 'opacity=".16"')}${path("M960 776L1200 440V560L1060 776Z", "#fff", 'opacity=".12"')}</g>
      ${rect(-100, 836, 1800, 40, night ? "#7d9a93" : "#f7fbf6")}${rect(-100, 874, 1800, 240, night ? "#1d3436" : "#8fb5a4")}
      <g transform="translate(230 836)">${rect(-34, -92, 68, 92, night ? "#ef8a5a" : "#e2703d", 'rx="10"')}${stroke("M-12 -92L-30 -170M10 -92L24 -176", night ? "#cfe0d6" : "#3b7780", 11)}${rect(-44, -196, 22, 34, "#fff", 'rx="5" transform="rotate(-12 -33 -178)"')}${rect(16, -202, 22, 34, "#fff", 'rx="5" transform="rotate(9 27 -184)"')}</g>
      <g transform="translate(1390 836)">${rect(-44, -74, 88, 74, "#fbf3e2", 'rx="12"')}${rect(-44, -52, 88, 24, "#6fb39c")}${rect(56, -118, 44, 118, night ? "#9a93b5" : "#8a86a6", 'rx="10"')}${rect(66, -138, 24, 22, "#4b465f")}</g>`,
  };
}

function studio() {
  return {
    name: "Recording booth, Euljiro", focus: [800, 480], inks: { band: "#2a1b20", ink: "#fbeee2", accent: "#ffa26a", muted: "#bd9d95" },
    art: `${blend(["#5a3434", "#3b2228"], (g) => rect(-100, -100, 1800, 1200, g))}${times(8, (j) => times(12, (i) => { const [x, y] = [-60 + i * 148, -70 + j * 104]; return path(`M${x} ${y}h136v92h-136z`, (i + j) % 2 ? "#6b3f3b" : "#4a2a2e") + path(`M${x} ${y}l68 46l68 -46zM${x} ${y + 92}l68 -46l68 46z`, (i + j) % 2 ? "#7d4b43" : "#573236", 'opacity=".8"'); }))}
      ${rect(150, 150, 560, 380, "#1a1216", 'rx="16"')}<clipPath id="booth"><rect x="172" y="172" width="516" height="336" rx="8"/></clipPath><g clip-path="url(#booth)">${rect(170, 170, 520, 340, "#2d3a44")}${glow(560, 250, 240, "#ffd9a0", 0.6)}${times(6, (i) => rect(190 + i * 84, 392, 66, 16, "#4d6170", 'rx="4"') + circle(200 + i * 84, 440, 9, i % 2 ? "#ff7d45" : "#6fd9ba") + circle(232 + i * 84, 440, 9, "#8ba0ad"))}${rect(170, 460, 520, 60, "#17212a")}${circle(330, 330, 46, "#17212a")}${path("M250 460C254 392 288 376 330 376C372 376 406 392 410 460Z", "#17212a")}${path("M280 322a50 50 0 0 1 100 0", "none", 'stroke="#ff7d45" stroke-width="10"')}</g>
      ${sign(806, 176, 250, 76, "녹음 중", "#ff6d4a", "#2b1115", { size: 44, shine: 0.5 })}
      <g transform="translate(1190 160)">${rect(0, 0, 250, 300, "#f1e6d2", 'rx="6" transform="rotate(2)"')}${words(30, 52, 27, "2호선 안내방송", "#3f6f56", 'transform="rotate(2)"')}${circle(130, 170, 74, "none", 'stroke="#3f9e6c" stroke-width="16"')}${times(12, (i) => circle(130 + Math.cos(i * 0.5236) * 74, 170 + Math.sin(i * 0.5236) * 74, 7, "#fff", 'stroke="#23402f" stroke-width="3"'))}</g>
      <g>${stroke("M1080 1000V640C1080 560 1040 520 960 500", "#0f0b0e", 18)}${rect(880, 420, 92, 150, "#20191d", 'rx="42" stroke="#77676b" stroke-width="6"')}${stroke("M888 470H964M888 490H964M888 510H964", "#9d8b8d", 5)}${circle(800, 494, 66, "#120d10", 'opacity=".55" stroke="#3b2f33" stroke-width="8"')}</g>
      ${rect(-100, 800, 1800, 320, "#23161a")}${rect(-100, 792, 1800, 16, "#7d4b43")}`,
  };
}

function stall({ closed = false } = {}) {
  const roll = dice(44);
  return {
    name: closed ? "Nari's stall, after closing" : "Nari's stall, Dongdaemun", focus: [800, 470], weather: closed ? "" : "motes",
    inks: { band: "#33200f", ink: "#fff1da", accent: "#ffc25c", muted: "#cda97e" },
    art: `${blend(closed ? ["#4a3324", "#2d1f1b"] : ["#8a5a2e", "#5c3a20"], (g) => rect(-100, -100, 1800, 1200, g))}
      ${times(5, (j) => `${rect(-100, 60 + j * 128, 640, 12, "#3b2614")}${times(12, (i) => { const w = 44; const h = 60 + roll() * 46; return rect(-84 + i * 52, 60 + j * 128 - h, w, h, ["#c2502d", "#8fbba8", "#d99a2b", "#efe6d4", "#6a57a3", "#b9566b", "#2f6b62", "#e8b89a"][Math.floor(roll() * 8)], 'rx="6"'); })}`)}
      ${rect(1010, 60, 700, 14, "#3b2614")}${times(10, (i) => { const x = 1046 + i * 62; const colour = ["#2f3d4c", "#efe6d4", "#8fbba8", "#c2502d", "#d99a2b", "#4d3f73", "#f3d7c8", "#2f6b62", "#b9b7bd", "#93404f"][i]; const h = 330 + (i % 3) * 44; return stroke(`M${x + 26} 72V96`, "#2a1a0e", 5) + path(`M${x + 26} 92C${x + 6} 108 ${x - 10} 122 ${x - 12} 146L${x - 6} ${96 + h}H${x + 56}L${x + 64} 146C${x + 62} 122 ${x + 46} 108 ${x + 26} 92Z`, colour, 'stroke="#2a1a0e" stroke-width="3"'); })}
      ${sign(604, 66, 340, 92, closed ? "수선 · 내일" : "수선 · 24시", "#ffd36a", "#3a1c12", { size: 54, shine: closed ? 0.15 : 0.5 })}
      ${closed ? "" : `${glow(770, 330, 520, "#ffd98c", 0.55)}${stroke("M770 158V240", "#2a1a0e", 6)}${path("M690 300C694 258 730 240 770 240C810 240 846 258 850 300Z", "#2f6b62")}${rect(684, 298, 172, 10, "#fff6d8")}`}
      <g transform="translate(640 560)">${path("M0 150V30C0 -10 26 -34 70 -34H250C280 -34 296 -14 296 14V60H240V26H84C70 26 64 34 64 50V150Z", "#2f3d4c", 'stroke="#141a22" stroke-width="4"')}${circle(292, 14, 34, "#475a6e", 'stroke="#141a22" stroke-width="4"')}${rect(30, -2, 26, 78, "#e7bd5b", 'rx="4"')}${rect(-40, 146, 400, 26, "#1f2a37", 'rx="6"')}${stroke("M32 76V146", "#cfd6da", 5)}</g>
      ${rect(-100, 730, 1800, 24, "#a5713f")}${blend(["#6e4626", "#4a2e1a"], (g) => rect(-100, 752, 1800, 360, g))}${path("M980 736C1080 690 1240 700 1330 734L1370 800H950Z", "#8fbba8")}${path("M1080 730C1160 706 1230 712 1290 734L1300 770H1070Z", "#a9cdbd")}
      ${times(7, (i) => `${rect(120 + i * 58, 676, 38, 56, ["#ff7d45", "#6fd9ba", "#fbf3e2", "#b9566b", "#d99a2b", "#4d3f73", "#8fbba8"][i])}${rect(114 + i * 58, 666, 50, 12, "#e6d3b3", 'rx="4"')}${rect(114 + i * 58, 726, 50, 8, "#e6d3b3", 'rx="4"')}`)}`,
  };
}

function wall({ night = false } = {}) {
  const roll = dice(17);
  const holds = ["#ff7d45", "#6fd9ba", "#ffd36a", "#f3ede0", "#8f79d6", "#e06a7f"];
  return {
    name: night ? "Climbing hall, lights down" : "Climbing hall, Mullae", focus: [820, 470], weather: "motes",
    inks: night ? { band: "#1d2028", ink: "#f3f0e8", accent: "#ff9c6b", muted: "#9aa3ad" } : { band: "#ece7db", ink: "#25272c", accent: "#ad3f13", muted: "#636158" },
    art: `${blend(night ? ["#2f343f", "#23262f"] : ["#cfc9bb", "#b1ab9e"], (g) => rect(-100, -100, 1800, 1200, g))}${path("M-100 -100H1700V90L1500 20L1300 90L1100 20L900 90L700 20L500 90L300 20L100 90L-100 20Z", night ? "#191c23" : "#7b776d")}${times(8, (i) => path(`M${108 + i * 200} 84L${292 + i * 200} 22V-20L${108 + i * 200} 44Z`, night ? "#3f5f7e" : "#e9f3ee"))}
      ${path("M-100 120L330 60L460 1100H-100Z", night ? "#4a4f5b" : "#8f9aa0")}${path("M330 60L820 170L760 1100H460Z", night ? "#5a606d" : "#b4bdbf")}${path("M820 170L1240 40L1290 1100H760Z", night ? "#434854" : "#96a1a6")}${path("M1240 40L1700 130V1100H1290Z", night ? "#363a45" : "#7f8b91")}
      ${times(76, () => { const x = roll() * 1640 - 20; const y = 150 + roll() * 640; const s = 9 + roll() * 20; const c = holds[Math.floor(roll() * holds.length)]; const a = Math.floor(roll() * 360); return `<g transform="translate(${n(x)} ${n(y)}) rotate(${a}) scale(${n(s / 20)})">${path("M-20 6C-24 -12 -6 -24 10 -18C26 -12 26 10 12 18C0 24 -16 20 -20 6Z", c, night ? 'opacity=".75"' : "")}${circle(2, 0, 5, "#22252c", 'opacity=".6"')}</g>`; })}
      ${stroke("M560 -40C548 300 580 620 540 860", "#c2502d", 9)}${stroke("M1080 -40C1100 240 1060 560 1092 860", "#2c7a80", 9)}
      ${night ? glow(560, 200, 520, "#ffcf96", 0.4) : path("M640 60L980 60L1240 900H420Z", "#fff9e4", 'opacity=".22"')}
      ${blend(night ? ["#2c4a56", "#1f3540"] : ["#4c8a92", "#366a72"], (g) => path("M-100 860C400 840 1200 840 1700 860V1100H-100Z", g))}${stroke("M-100 902C400 884 1200 884 1700 902", night ? "#41687a" : "#7fb3b8", 6)}
      <g transform="translate(1390 742)">${rect(0, 0, 150, 130, night ? "#7b4a2c" : "#a96a3f", 'rx="6"')}${rect(0, 40, 150, 10, "#5c3a20")}${words(75, 100, 30, "문래", "#f3ede0", 'text-anchor="middle"')}</g>`,
  };
}

function table() {
  return {
    name: "Above the shop, Mangwon", focus: [800, 520], inks: { band: "#3a1c1d", ink: "#fff0df", accent: "#ffb866", muted: "#d3a294" },
    art: `${blend(["#e0a872", "#c98a5a"], (g) => rect(-100, -100, 1800, 1200, g))}${rect(-100, 560, 1800, 14, "#8a5131")}
      <g>${times(3, (k) => `<g transform="translate(${90 + k * 250} 70)">${rect(0, 0, 226, 420, "#fbf1dc")}${stroke("M0 0H226V420H0ZM56 0V420M113 0V420M170 0V420M0 84H226M0 168H226M0 252H226M0 336H226", "#7b4a2c", 7)}</g>`)}</g>${path("M90 70H816V490H90Z", "#ffe7a8", 'opacity=".28"')}
      <g transform="translate(980 90)">${rect(0, 0, 200, 150, "#6b3b22", 'rx="4"')}${rect(12, 12, 176, 126, "#f3e6cf")}${circle(70, 78, 24, "#d9a281")}${circle(130, 84, 20, "#e3b08e")}${path("M36 138C40 104 100 104 104 138ZM100 138C104 110 156 110 160 138Z", "#5c84a6")}</g>
      <g transform="translate(1250 70)">${rect(0, 0, 250, 330, "#fbf1dc", 'stroke="#7b4a2c" stroke-width="6"')}${words(125, 66, 46, "추석", "#b1401f", 'text-anchor="middle"')}${times(4, (j) => times(6, (i) => words(28 + i * 38, 126 + j * 50, 24, `${((j * 6 + i) % 30) + 1}`, (j * 6 + i) % 7 === 4 ? "#b1401f" : "#5d4c3a")))}</g>
      ${glow(800, 200, 620, "#fff0c4", 0.5)}${stroke("M800 -100V60", "#5c3a20", 6)}${path("M660 150C670 84 730 60 800 60C870 60 930 84 940 150Z", "#fff6e0")}${rect(654, 148, 292, 10, "#c98a5a")}
      ${path("M60 720C260 660 1340 660 1540 720L1660 1100H-60Z", "#7b4326")}${path("M60 720C260 660 1340 660 1540 720C1340 772 260 772 60 720Z", "#a9643a")}
      ${[[300, 722, 74, "#f7f2e6", "#e6b34c"], [470, 706, 60, "#2f3d4c", "#7fb069"], [640, 730, 84, "#f7f2e6", "#c2502d"], [820, 708, 64, "#8fbba8", "#fbf1dc"], [1000, 732, 82, "#f7f2e6", "#8a5131"], [1170, 706, 58, "#2f3d4c", "#e8873f"], [1320, 724, 70, "#f7f2e6", "#6f9f57"]].map(([x, y, r, dish, food]) => `<ellipse cx="${x}" cy="${y + 9}" rx="${r}" ry="${n(r * 0.36)}" fill="#5c2f1a" opacity=".5"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n(r * 0.36)}" fill="${dish}"/><ellipse cx="${x}" cy="${y - 5}" rx="${n(r * 0.74)}" ry="${n(r * 0.26)}" fill="${food}"/><ellipse cx="${x - 8}" cy="${y - 11}" rx="${n(r * 0.4)}" ry="${n(r * 0.13)}" fill="#fff" opacity=".22"/>`).join("")}
      ${times(5, (i) => path(`M${570 + i * 44} 790C${566 + i * 44} 764 ${606 + i * 44} 760 ${610 + i * 44} 788C${606 + i * 44} 804 ${578 + i * 44} 804 ${570 + i * 44} 790Z`, ["#f3ede0", "#b9d0a0", "#f0c3c0", "#f3ede0", "#d8c08a"][i], 'stroke="#8a5131" stroke-width="2.500"'))}`,
  };
}

function roof() {
  const roll = dice(90);
  return {
    name: "Mum's roof, Chuseok moon", focus: [860, 440], inks: { band: "#1b2140", ink: "#f8f1e0", accent: "#ffc56e", muted: "#a3a9c9" },
    art: `${sky("#141a3a", "#263163", "#5b5487", "#b97d85")}${times(46, () => circle(roll() * 1600, roll() * 430, 1 + roll() * 1.6, "#fff6dc", 'opacity=".7"'))}${glow(1130, 260, 330, "#ffe9b0", 0.7)}${circle(1130, 260, 116, "#fff3cf")}${circle(1096, 236, 22, "#f3dfa9", 'opacity=".7"')}${circle(1160, 296, 32, "#f3dfa9", 'opacity=".6"')}${circle(1170, 218, 12, "#f3dfa9", 'opacity=".6"')}
      ${hills(600, 60, 13, "#3d4273")}${namsan(420, 650, 0.7, "#343a69", "#5d6293", "#ffe2a8")}${city(700, { count: 24, seed: 33, wall: ["#2b3160", "#333a6c", "#262b55"], side: "#1f2449", lit: "#ffd28a", dim: "#222750", low: 40, high: 220, wide: [50, 110], chance: 0.42, row: 18 })}${lanes("#ffb98a", 3, 480, 14)}
      ${path("M-100 760H1700V1100H-100Z", "#2f4a45")}${path("M-100 760H1700V786H-100Z", "#48695f")}${rect(-100, 640, 1800, 9, "#141a33")}${rect(-100, 690, 1800, 6, "#141a33")}${times(15, (i) => rect(-70 + i * 122, 640, 9, 126, "#141a33"))}
      ${times(5, (i) => `<g transform="translate(${120 + i * 112} ${800 + (i % 2) * 18})">${path("M-46 -58C-58 -20 -50 40 -30 60H30C50 40 58 -20 46 -58Z", i % 2 ? "#4f2f28" : "#633b30")}<ellipse cx="0" cy="-60" rx="48" ry="13" fill="#7b4c3d"/>${path("M-40 -66C-30 -84 30 -84 40 -66Z", "#4a2b25")}${path("M-34 -40C-42 -10 -38 20 -28 40", "none", 'stroke="#a86f58" stroke-width="5" opacity=".6"')}</g>`)}
      ${stroke("M900 660C1060 720 1260 720 1460 650", "#d9d3c0", 3)}${[[960, "#efe6d4"], [1060, "#b9566b"], [1160, "#8fbba8"], [1290, "#efe6d4"]].map(([x, c]) => path(`M${x} 690h62v88c-20 8 -42 8 -62 0z`, c, 'opacity=".92"')).join("")}`,
  };
}

function train({ dawn = false } = {}) {
  return {
    name: dawn ? "Line 2 over the river, dusk" : "Line 2, last train", focus: [800, 460],
    inks: dawn ? { band: "#2f2440", ink: "#fbeee6", accent: "#ffb07c", muted: "#b9a5bd" } : { band: "#0f231d", ink: "#eaf7ee", accent: "#7fe0b0", muted: "#8db3a2" },
    art: `${rect(-100, -100, 1800, 1200, dawn ? "#d9cbbd" : "#b9cfc4")}<clipPath id="tr${dawn}"><path d="M70 130H730V560H70ZM870 130H1530V560H870Z"/></clipPath><g clip-path="url(#tr${dawn})">${dawn ? sky("#5a4a86", "#c5688a", "#ff9f6a", "#ffd79a") : sky("#0a1330", "#16244c", "#34376a")}${dawn ? circle(1150, 430, 60, "#fff0c4") : circle(330, 210, 30, "#fff3cf")}
      ${hills(430, 40, 2, dawn ? "#8a4a78" : "#1a2450")}${city(470, { count: 24, seed: 71, wall: dawn ? ["#6d3f70", "#7b4877"] : ["#182250", "#1f2a5c", "#141c44"], side: dawn ? "#5a3363" : "#101838", lit: "#ffd28a", dim: dawn ? "#5f3765" : "#121a40", low: 30, high: 210, wide: [44, 90], chance: 0.5, row: 16, base: 480 })}${river(476, dawn ? "#d9788a" : "#182a58", dawn ? "#6a4a80" : "#0e1838", dawn ? "#ffe2b0" : "#ffcf8a", 9)}${times(5, (i) => path(`M${-60 + i * 380} 600L${100 + i * 380} 90h16L${-30 + i * 380} 600Z`, dawn ? "#4a2c55" : "#0c142e", 'opacity=".75"'))}</g>
      ${stroke("M70 130H730V560H70ZM870 130H1530V560H870Z", "#5f7f74", 14)}${rect(744, 60, 112, 700, dawn ? "#c9b8aa" : "#a5beb2")}${stroke("M800 60V760", "#5f7f74", 6)}${rect(764, 150, 28, 230, "#17332e", 'rx="8"')}${rect(808, 150, 28, 230, "#17332e", 'rx="8"')}
      ${rect(-100, 30, 1800, 62, "#17332e")}${rect(-100, 88, 1800, 10, "#3f9e6c")}${words(800, 74, 36, "이번 역은  을지로3가", "#7fe0b0", 'text-anchor="middle"')}
      ${rect(-100, 14, 1800, 10, "#5f7f74")}${times(9, (i) => `${stroke(`M${60 + i * 190} 20V150`, "#e9dfc9", 8)}<circle cx="${60 + i * 190}" cy="176" r="26" fill="none" stroke="#ff9c6b" stroke-width="11"/>`)}
      ${rect(-100, 566, 1800, 40, dawn ? "#c9b8aa" : "#a5beb2")}${blend(["#3f9e6c", "#2f7f56"], (g) => `${path("M30 630C30 604 46 596 76 596H700C730 596 746 604 746 630V780H30Z", g)}${path("M854 630C854 604 870 596 900 596H1524C1554 596 1570 604 1570 630V780H854Z", g)}`)}${stroke(times(4, (i) => `M${194 + i * 142} 604V770`) + times(4, (i) => `M${1018 + i * 142} 604V770`), "#2a6b4a", 5)}${path("M20 776H756V840H20ZM844 776H1580V840H844Z", "#256545")}
      ${blend(dawn ? ["#8f7f86", "#5f5262"] : ["#5f7f74", "#3d5a51"], (g) => rect(-100, 840, 1800, 280, g))}`,
  };
}

function platform() {
  return {
    name: "Euljiro 3-ga platform", focus: [800, 470], inks: { band: "#12322a", ink: "#ecf7ee", accent: "#8fe6b8", muted: "#93b8a6" },
    art: `${blend(["#e6e4d4", "#c9cdbd"], (g) => rect(-100, -100, 1800, 1200, g))}${times(12, (j) => times(20, (i) => rect(-90 + i * 90, 110 + j * 46, 86, 42, (i * 5 + j * 3) % 11 === 0 ? "#b4c9b6" : (i + j) % 6 === 0 ? "#dcdccb" : "#e9e7d8")))}
      ${rect(-100, -100, 1800, 170, "#3d4a46")}${times(6, (i) => rect(40 + i * 280, 26, 200, 14, "#fffbe9") + glow(140 + i * 280, 40, 190, "#fffbe9", 0.4, 0.5))}
      ${rect(220, 150, 1160, 128, "#fbf9ef", 'rx="8"')}${rect(220, 196, 1160, 36, "#3f9e6c")}${rect(660, 134, 280, 160, "#fff", 'rx="80" stroke="#3f9e6c" stroke-width="16"')}${words(800, 214, 50, "을지로3가", "#23402f", 'text-anchor="middle"')}${words(800, 254, 25, "Euljiro 3-ga", "#5d6b69", 'text-anchor="middle"')}${words(310, 184, 27, "을지로4가", "#5d6b69")}${words(1290, 184, 27, "을지로입구", "#5d6b69", 'text-anchor="end"')}
      ${times(4, (i) => `<g transform="translate(${50 + i * 400} 340)">${rect(0, 0, 300, 480, "#8fb5a8", 'opacity=".35"')}${rect(0, 0, 146, 480, "#17332e", 'opacity=".82"')}${rect(154, 0, 146, 480, "#17332e", 'opacity=".82"')}${stroke("M0 0H300V480H0ZM150 0V480", "#8b9a94", 10)}${path("M20 470L110 20H140L60 470Z", "#fff", 'opacity=".12"')}${rect(60, 226, 26, 60, "#6fd9ba", 'rx="6" opacity=".8"')}</g>`)}${times(5, (i) => rect(-36 + i * 400, 300, 74, 540, "#c2c8b8") + rect(26 + i * 400, 300, 12, 540, "#9ea894"))}
      ${blend(["#a9ae9f", "#838a7e"], (g) => rect(-100, 836, 1800, 280, g))}${rect(-100, 852, 1800, 30, "#ffcf4d")}${times(64, (i) => circle(-80 + i * 28, 867, 6, "#d9a21f"))}`,
  };
}

function board() {
  return {
    name: "Onsaem, floor 60", focus: [800, 460], inks: { band: "#e9e6e9", ink: "#26242c", accent: "#8a3a12", muted: "#65616e" },
    art: `${sky("#e9c9b4", "#f3ddc6", "#eee7da")}${circle(330, 330, 70, "#fff6e0")}${hills(640, 50, 15, "#d3bcb0")}${city(720, { count: 20, seed: 52, wall: ["#cdb9ae", "#c2aea6", "#d6c4b7"], side: "#b19d96", lit: "#fff6dc", dim: "#bba79e", low: 10, high: 170, wide: [50, 110], chance: 0.3, row: 16 })}${river(712, "#e6dccb", "#cbbfb0", "#fff", 6)}
      ${times(4, (i) => rect(-10 + i * 530, -100, 12, 900, "#bcb8c0"))}${rect(-100, 40, 1800, 6, "#bcb8c0")}
      <g transform="translate(980 130)">${glow(230, 180, 420, "#6fd9ba", 0.3)}${rect(0, 0, 460, 330, "#ffffff", 'opacity=".88" rx="14"')}${words(32, 66, 40, "SAEM SELECT", "#2c7a80")}${words(32, 104, 24, "당신이 고르는 당신", "#77727f")}${rect(32, 140, 396, 14, "#e4e0e6", 'rx="7"')}${rect(32, 140, 250, 14, "#ff7d45", 'rx="7"')}${circle(282, 147, 18, "#fff", 'stroke="#ff7d45" stroke-width="8"')}${rect(32, 196, 396, 14, "#e4e0e6", 'rx="7"')}${rect(32, 196, 130, 14, "#4fb899", 'rx="7"')}${circle(162, 203, 18, "#fff", 'stroke="#4fb899" stroke-width="8"')}${times(3, (i) => rect(32 + i * 136, 250, 122, 46, ["#f3ede0", "#e4eee7", "#ece9f2"][i], 'rx="10"') + words(93 + i * 136, 281, 22, ["집중", "평온", "추진"][i], "#55505e", 'text-anchor="middle"'))}</g>
      ${path("M-100 846C300 790 1300 790 1700 846V1100H-100Z", "#4b4855")}${path("M-100 846C300 790 1300 790 1700 846C1300 884 300 884 -100 846Z", "#77727f")}${path("M200 838C500 812 1000 810 1300 832L1200 846C900 830 500 832 260 850Z", "#a29daa", 'opacity=".7"')}
      <g transform="translate(420 812)">${path("M-34 -52H34L28 0C26 10 -26 10 -28 0Z", "#f7f5f2")}<ellipse cx="0" cy="-52" rx="34" ry="9" fill="#cfe3da"/></g>${rect(560, 796, 150, 14, "#fff", 'transform="rotate(-3 560 796)"')}`,
  };
}

function bank() {
  return {
    name: "Han River, evening", focus: [820, 470], inks: { band: "#33233f", ink: "#fdefe2", accent: "#ffae78", muted: "#bda6c0" },
    art: `${sky("#4f4a86", "#a75f8f", "#f58b6b", "#ffd08e")}${glow(560, 500, 380, "#ffe7b0", 0.7)}${circle(560, 500, 74, "#fff2cc")}${hills(560, 60, 18, "#8a5487")}${city(610, { count: 24, seed: 61, wall: ["#5f3f78", "#6d4780", "#553a6e"], side: "#483160", lit: "#ffd890", dim: "#4f3568", low: 30, high: 300, wide: [46, 100], chance: 0.46, row: 17 })}${lanes("#ffe0b8", 5, 180, 18)}${bridge(600, "#3f2b58", "#ffe3a8")}${rect(560, 578, 330, 24, "#d9d3e0", 'rx="8"')}${times(9, (i) => rect(574 + i * 35, 583, 24, 10, "#ffe9b0"))}${rect(560, 596, 330, 5, "#3f9e6c")}
      ${river(622, "#e58a7c", "#4a3568", "#ffeabf", 14)}${path("M-100 850C240 800 540 838 860 846C1200 856 1420 800 1700 826V1100H-100Z", "#2c3d49")}${path("M-100 850C240 800 540 838 860 846C1200 856 1420 800 1700 826V846C1420 824 1200 878 860 868C540 860 240 824 -100 872Z", "#4b6a64")}
      ${times(70, (i) => { const x = (i * 181) % 1640 - 20; const y = 880 + ((i * 37) % 60); const h = 60 + ((i * 53) % 70); return stroke(`M${x} ${y}q${(i % 5) * 4 - 8} ${-h * 0.6} ${(i % 7) * 5 - 15} ${-h}`, i % 3 ? "#5d8073" : "#7a9a82", 4) + (i % 3 ? "" : `<ellipse cx="${x + (i % 7) * 5 - 15}" cy="${y - h - 8}" rx="7" ry="20" fill="#e6c9a4"/>`); })}
      <g transform="translate(1180 800)">${rect(0, 0, 330, 16, "#8a5131")}${rect(0, -70, 330, 14, "#a9643a")}${rect(0, -42, 330, 14, "#a9643a")}${rect(24, -72, 12, 150, "#1f2a37")}${rect(294, -72, 12, 150, "#1f2a37")}</g>`,
  };
}

function pier() {
  return {
    name: "Nine's ferry, Yeouinaru", focus: [820, 460], weather: "mist", inks: { band: "#e3ebea", ink: "#1c2b33", accent: "#a4400f", muted: "#51666d" },
    art: `${sky("#a9c3cc", "#cfdcd8", "#f0e6d2")}${hills(500, 60, 25, "#a7bcc0")}${city(600, { count: 22, seed: 81, wall: ["#9fb4b9", "#adc0c2", "#92a9b0"], side: "#839ba4", lit: "#fff1cf", dim: "#8aa1a9", low: 30, high: 250, wide: [46, 96], chance: 0.26, row: 17 })}${bridge(604, "#738d96")}${river(626, "#bfd2d0", "#7f9fa4", "#fff", 19)}
      <g transform="translate(250 470)">${path("M-40 270H1010L950 400C940 420 920 430 900 430H90C50 430 30 410 10 380Z", "#23374f")}${rect(-40, 262, 1050, 20, "#ff7d45")}${rect(80, 120, 760, 146, "#fbf8ef", 'stroke="#23374f" stroke-width="5"')}${times(7, (i) => rect(116 + i * 102, 154, 72, 64, "#2c5f66", 'rx="8"') + path(`M${122 + i * 102} 212L${160 + i * 102} 158h18L${146 + i * 102} 212Z`, "#fff", 'opacity=".25"'))}${path("M200 122L236 20H560L590 122Z", "#fbf8ef", 'stroke="#23374f" stroke-width="5"')}${path("M250 104L270 40H400V104ZM414 104V40H534L552 104Z", "#ffe2a8")}${rect(640, 30, 60, 92, "#ff7d45")}${rect(640, 50, 60, 20, "#fbf8ef")}${stroke("M300 20V-90M300 -84L560 20", "#23374f", 5)}${path("M302 -84h70l-14 18l14 18h-70z", "#3f9e6c")}${words(460, 350, 64, "아홉호", "#fbf8ef", 'text-anchor="middle"')}</g>
      ${rect(-100, 900, 1800, 210, "#8a6a4e")}${times(14, (i) => rect(-90 + i * 130, 900, 122, 210, i % 3 ? "#977557" : "#a5825f"))}${rect(-100, 890, 1800, 14, "#5c4332")}${times(4, (i) => `${rect(150 + i * 420, 800, 34, 130, "#5c4332", 'rx="6"')}${rect(144 + i * 420, 792, 46, 18, "#3d2c22", 'rx="6"')}`)}${stroke("M170 830C300 890 460 890 588 830C720 890 880 890 1008 830C1140 890 1300 890 1428 830", "#efe6d4", 8)}`,
  };
}

function stairs({ snow = false } = {}) {
  const dark = snow;
  return {
    name: snow ? "Haebangchon steps, first snow" : "Haebangchon steps, night", focus: [800, 480], weather: snow ? "snow" : "",
    inks: snow ? { band: "#24304a", ink: "#f4f6f8", accent: "#ffb98a", muted: "#a4b2c9" } : NIGHT,
    art: `${snow ? sky("#2e3b62", "#58648c", "#a4a3bd") : sky("#0f1830", "#28315c", "#75506f")}${hills(420, 50, 28, snow ? "#5d6a92" : "#232c56")}${namsan(800, 480, 0.95, snow ? "#7c88ab" : "#1d2549", snow ? "#8f9abb" : "#4b5588", "#ffe2a8")}${lanes("#ffc9a0", 13, 150, 12)}
      ${times(6, (j) => [-1, 1].map((s) => { const w = 250 + j * 46; const x = s < 0 ? 560 - j * 116 - w : 1040 + j * 116; const y = 400 + j * 62 - (j % 2) * 40; const c = dark ? ["#4a4f70", "#5b5674", "#3f4666"][(j + (s > 0 ? 1 : 0)) % 3] : ["#2b3052", "#3a3458", "#232a49"][(j + (s > 0 ? 1 : 0)) % 3]; return `${rect(x, y, w, 700, c)}${path(`M${x - 12} ${y}h${w + 24}l-16 -26h${-w + 8}z`, snow ? "#eef2f6" : "#1b2342")}${times(3, (i) => rect(x + 26 + i * (w / 3.2), y + 46, 44, 52, (i + j) % 2 ? "#ffcf84" : dark ? "#363b5a" : "#1b2140", 'rx="3"'))}`; }).join(""))}
      ${sign(262, 470, 56, 210, "해방촌", "#ff8f5e", "#2b1420", { size: 44, upright: true, shine: 0.45 })}${sign(1280, 520, 190, 62, "커피 0시", "#7fe6c8", "#10292a", { size: 36, shine: 0.45 })}
      ${times(13, (i) => { const w = 260 + i * 66; const y = 520 + i * 40 + i * i * 0.7; const h = 42 + i * 1.6; return rect(800 - w / 2, y, w, h, snow ? "#8d97b6" : "#3b3f62") + rect(800 - w / 2, y, w, h * 0.42, snow ? "#f4f7fa" : "#565b84"); })}
      ${rect(1010, 330, 9, 520, "#14182c")}${stroke("M1014 334C1014 300 960 296 940 312", "#14182c", 9)}${glow(938, 330, 260, "#ffdf9e", 0.75)}${circle(938, 324, 14, "#fff6d8")}${stroke("M-100 240C300 330 620 260 1016 380C1240 330 1480 250 1700 270M-100 280C340 360 660 300 1016 392", "#14182c", 4)}`,
  };
}

const DRAW = {
  skyline, clinic, clinic_snow: () => clinic({ snow: true }), flat, flat_day: () => flat({ day: true }), mirror, mirror_night: () => mirror({ night: true }),
  studio, stall, stall_closed: () => stall({ closed: true }), wall, wall_night: () => wall({ night: true }), table, roof,
  train, train_dusk: () => train({ dawn: true }), platform, board, bank, pier, stairs, stairs_snow: () => stairs({ snow: true }),
};
const made = new Map();

export const hasScenery = (id) => Object.hasOwn(DRAW, id);
export function scenery(id) {
  if (!hasScenery(id)) return null;
  if (!made.has(id)) made.set(id, { id, ...DRAW[id]() });
  return made.get(id);
}
export const SCENERY = Object.keys(DRAW).map((id) => ({ id, get name() { return scenery(id).name; } }));

/** The part of the picture to show in a box of this shape, keeping `focus` in it. */
export function framing(id, width, height) {
  const [fx, fy] = scenery(id).focus;
  const ratio = width / height;
  const [w, h] = ratio > WIDTH / HEIGHT ? [WIDTH, WIDTH / ratio] : [HEIGHT * ratio, HEIGHT];
  const at = (focus, size, whole) => n(Math.max(0, Math.min(whole - size, focus - size / 2)));
  return `${at(fx, w, WIDTH)} ${at(fy, h, HEIGHT)} ${n(w)} ${n(h)}`;
}

// The same place can be on the page twice, so each copy gets ids of its own.
let copies = 0;
export function place(id, width = 3, height = 2) {
  if (!hasScenery(id)) return "";
  const mark = `x${(copies += 1)}`;
  return `<svg data-bg="${id}" viewBox="${framing(id, width, height)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${scenery(id).art.replace(/(id="|url\(#)(\w+)/g, `$1$2${mark}`)}</svg>`;
}
export const sceneryThumb = (id) => place(id, 3, 2);
