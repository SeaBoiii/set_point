// The brushes for the scenery: skies, hills, towers, signs, and the river.
// Everything's in a 1600 x 1000 space.

export const WIDTH = 1600;
export const HEIGHT = 1000;

/* ------------------------------------------------------------------ helpers */

export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const n = (v) => Math.round(v * 10) / 10;
export const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join("");
export const rect = (x, y, w, h, fill, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
export const circle = (x, y, r, fill, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
export const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const stroke = (d, color, w = 3, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const words = (x, y, size, text, fill, extra = "") => `<text x="${n(x)}" y="${n(y)}" font-family="Do Hyeon, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`;

let uid = 0;
export function blend(stops, draw, flat = false) {
  const id = `s${(uid += 1)}`;
  const step = 100 / (stops.length - 1);
  return `<linearGradient id="${id}" x1="0" y1="0" ${flat ? 'x2="1" y2="0"' : 'x2="0" y2="1"'}>${stops.map((stop, i) => {
    const [color, at = i * step, alpha = 1] = [stop].flat();
    return `<stop offset="${n(at)}%" stop-color="${color}" stop-opacity="${alpha}"/>`;
  }).join("")}</linearGradient>${draw(`url(#${id})`)}`;
}
export function glow(x, y, r, color, alpha = 0.7, squash = 1) {
  const id = `s${(uid += 1)}`;
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${alpha}"/><stop offset=".45" stop-color="${color}" stop-opacity="${n(alpha * 0.32 * 10) / 10}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * squash)}" fill="url(#${id})"/>`;
}
export const sky = (...stops) => blend(stops, (g) => rect(-100, -100, 1800, 1200, g));

/** A range of hills. Seoul has one at the end of every street. */
export function hills(y, height, seed, fill) {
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
export function tower(x, y, w, { wall, side = "", lit, dim, seed = 1, chance = 0.4, cols = 6, row = 22, top = "", base = 1100 }) {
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
export function city(y, { count, seed, wall, side, lit, dim, low = 60, high = 260, wide = [60, 130], chance, row = 20, from = -60, to = 1660, base }) {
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
export const namsan = (x, y, s, hill, mast, light) => `<g transform="translate(${x} ${y}) scale(${s})">${path("M-360 0C-240 -40 -150 -128 -40 -146C60 -160 170 -70 360 0Z", hill)}${rect(-7, -262, 14, 120, mast)}${path("M-26 -262H26L18 -238H-18Z", mast)}${rect(-20, -286, 40, 24, light)}${rect(-3, -366, 6, 82, mast)}${circle(0, -368, 6, "#ff7d45")}</g>`;

/** The lanes that delivery drones keep to, a hundred metres up. */
export const lanes = (color, seed, y = 190, count = 16) => {
  const roll = dice(seed);
  return `${stroke(`M-100 ${y}C400 ${y - 60} 900 ${y + 50} 1700 ${y - 30}`, color, 1.5, 'opacity=".35"')}${stroke(`M-100 ${y + 70}C500 ${y + 120} 1000 ${y} 1700 ${y + 60}`, color, 1.5, 'opacity=".25"')}${times(count, () => { const x = roll() * 1700 - 50; const low = roll() < 0.5; return circle(x, low ? y + 78 + Math.sin(x / 260) * 22 : y - 8 + Math.sin(x / 300) * 26, 2 + roll() * 2, color); })}`;
};

export const river = (y, top, low, shine, seed = 3) => {
  const roll = dice(seed);
  return `${blend([top, low], (g) => rect(-100, y, 1800, 1100 - y, g))}${times(34, () => { const at = roll() ** 1.5; const yy = y + 8 + at * 260; const w = 30 + roll() * 130 * (0.5 + at); return rect(roll() * 1700 - 60, yy, w, 2 + at * 4, shine, `opacity="${n(0.2 + roll() * 0.5)}" rx="2"`); })}`;
};

export const bridge = (y, color, lit = "") => `${rect(-100, y, 1800, 16, color)}${times(12, (i) => `${rect(-70 + i * 150, y + 14, 20, 90, color)}${stroke(`M${-60 + i * 150} ${y + 78}Q${15 + i * 150} ${y + 18} ${90 + i * 150} ${y + 78}`, color, 9)}`)}${lit ? times(24, (i) => circle(-60 + i * 75, y - 14, 4, lit) + rect(-61 + i * 75, y - 12, 2, 13, color)) : ""}`;

export function sign(x, y, w, h, text, fill, back, { size = h * 0.62, upright = false, shine = 0.35 } = {}) {
  const letters = [...text];
  return `${shine ? glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.9, fill, shine, h > w ? 1 : 0.7) : ""}${rect(x, y, w, h, back, `rx="5" stroke="${fill}" stroke-width="4"`)}${upright
    ? letters.map((letter, i) => words(x + w / 2, y + (h / letters.length) * (i + 0.5) + size * 0.36, size, letter, fill, 'text-anchor="middle"')).join("")
    : words(x + w / 2, y + h / 2 + size * 0.36, size, text, fill, 'text-anchor="middle"')}`;
}

export const leaves = (x, y, s, a, b, pot) => `<g transform="translate(${x} ${y}) scale(${s})">${path("M0 0C-20 -60 -70 -80 -92 -62C-66 -46 -40 -20 -4 0Z", a)}${path("M0 0C14 -74 62 -104 88 -92C70 -62 40 -24 6 0Z", a)}${path("M0 0C-22 -80 -12 -140 8 -160C24 -120 16 -60 6 0Z", b)}${path("M0 0C-40 -36 -96 -34 -110 -10C-74 -8 -30 -4 0 2Z", b)}${path("M2 0C40 -44 86 -44 106 -24C70 -16 32 -4 4 2Z", b)}${path("M-34 -2H36L28 56H-26Z", pot)}</g>`;
