// One rig for every face: the same construction, lit from the upper left. A
// shape (see body.js) moves its jaw, brow, eyes, lips, neck and shoulders, and
// an expression moves the rest, so anyone can wear any expression.
//
// The drawing space is 800 x 1000. The face is centred on (400, 326), between
// the eyes: the crown is at -152 and the chin at about 145.

const n = (v) => Math.round(v * 10) / 10;
export const mix = (a, b, at) => {
  const [x, y] = [a, b].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, at))).toString(16).padStart(2, "0")).join("")}`;
};
export const line = (d, color, width = 3, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const shape = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;

export const EXPRESSIONS = {
  neutral: { brow: 0, tilt: 0, open: 0.94, gaze: 0, smile: 0.12, mouth: "closed", head: 0 },
  warm: { brow: -3, tilt: -3, open: 0.8, gaze: 0, smile: 0.8, mouth: "closed", head: -2.5, blush: 0.6 },
  laugh: { brow: -6, tilt: -3, open: 0, gaze: 0, smile: 1, mouth: "laugh", head: -4, blush: 0.7 },
  amused: { brow: -4, tilt: -1, open: 0.78, gaze: 4, smile: 0.7, mouth: "smirk", head: 3 },
  guarded: { brow: 3, tilt: 4, open: 0.74, gaze: 7, smile: -0.2, mouth: "closed", head: 1.5 },
  hurt: { brow: -1, tilt: -9, open: 0.78, gaze: -3, gazeY: 4, smile: -0.6, mouth: "closed", head: -3 },
  tired: { brow: 1, tilt: -5, open: 0.5, gaze: 0, gazeY: 3, smile: -0.15, mouth: "closed", head: -3 },
  serious: { brow: 4, tilt: 5, open: 0.88, gaze: 0, smile: -0.14, mouth: "closed", head: 0 },
  surprised: { brow: -11, tilt: -4, open: 1.18, gaze: 0, smile: 0, mouth: "open", head: 1 },
  away: { brow: 0, tilt: -3, open: 0.72, gaze: -10, gazeY: 2, smile: -0.05, mouth: "closed", head: -5 },
  soft: { brow: -2, tilt: -4, open: 0.82, gaze: 0, smile: 0.42, mouth: "closed", head: -3, blush: 0.45 },
};

export const SKIN = {
  porcelain: { base: "#fbe0cf", shade: "#ecb9a4", deep: "#d1907f", line: "#7d4040", blush: "#f0907f", lip: "#d9776f", sclera: "#fffaf5" },
  warm: { base: "#f7d3b6", shade: "#e3a685", deep: "#c67f63", line: "#74382f", blush: "#ea8468", lip: "#cd6a5c", sclera: "#fff8ef" },
  sun: { base: "#e6b088", shade: "#c98560", deep: "#a86345", line: "#5d2c22", blush: "#d86f50", lip: "#b9584b", sclera: "#fff5ea" },
  aged: { base: "#f1cdb0", shade: "#d9a281", deep: "#b97c60", line: "#6e3a30", blush: "#e08b72", lip: "#bf6d62", sclera: "#fdf5ea" },
};
const INK = "#2b1a26";

/* ------------------------------------------------------------------ outline */

export function outline(jaw) {
  const cheek = 97 + jaw * 3;
  const [jx, jy] = [61 + jaw * 25, 92 - jaw * 2];
  const cx = 13 + jaw * 17;
  const end = 143 + jaw * 6;
  const side = (s) => [
    `C${n(s * 62)} -154 ${n(s * 104)} -114 ${n(s * 103)} -46`,
    `C${n(s * 103)} -20 ${n(s * (cheek + 3))} 6 ${n(s * cheek)} 28`,
    `C${n(s * (cheek - 3))} 56 ${n(s * (jx + 8))} ${n(jy - 16)} ${n(s * jx)} ${n(jy)}`,
    `C${n(s * (jx - 12))} ${n(jy + 20)} ${n(s * (cx + 15))} ${n(end - 7)} ${n(s * cx)} ${n(end - 1.5)}`,
    `Q${n(s * cx * 0.5)} ${n(end + 1)} 0 ${n(end)}`,
  ].join("");
  return `M0 -154${side(1)}M0 -154${side(-1)}`;
}

/* --------------------------------------------------------------------- eyes */

function eye(side, face, look, ex, key) {
  const { iris, skin, lash = 0.5 } = face;
  const h = 13 + look.eye * 9;
  const w = 25;
  const top = h * ex.open;
  const at = `translate(${side * 47} ${4}) scale(${side} 1)`;
  const heavy = 4.2 + lash * 2.6 + look.eye * 1.2;
  if (ex.open <= 0.05) {
    return `<g transform="${at}">${line("M-24 5C-14 -11 12 -13 27 1", INK, heavy)}${line("M-15 14Q2 19 18 12", skin.line, 2, 'opacity=".45"')}</g>`;
  }
  const open = `M${-w} 5C${-w * 0.7} ${n(-top * 0.86)} ${w * 0.34} ${n(-top * 1.22)} ${w + 1} -4C${w * 0.82} ${n(h * 0.52)} ${-w * 0.2} ${n(h * 0.8)} ${-w} 5Z`;
  const r = 14.6 + look.eye * 5;
  const [gx, gy] = [(ex.gaze || 0) * side + 0.5, (ex.gazeY || 0) - 2];
  return `<g transform="${at}">
    <clipPath id="${key}"><path d="${open}"/></clipPath>
    ${shape(open, skin.sclera)}
    <g clip-path="url(#${key})">
      <circle cx="${gx}" cy="${gy}" r="${n(r)}" fill="${mix(iris, "#1a0d14", 0.45)}"/>
      <circle cx="${gx}" cy="${gy + 3}" r="${n(r * 0.8)}" fill="${iris}"/>
      <ellipse cx="${gx}" cy="${gy + r * 0.52}" rx="${n(r * 0.58)}" ry="${n(r * 0.34)}" fill="${mix(iris, "#ffe2b0", 0.45)}" opacity=".75"/>
      <circle cx="${gx}" cy="${gy}" r="${n(r * 0.42)}" fill="${INK}"/>
      <path d="M-34 ${n(-top - 14)}H34V${n(-top * 0.34)}Q0 ${n(-top * 0.62)} -34 ${n(-top * 0.2)}Z" fill="${INK}" opacity=".3"/>
      <circle cx="${n(gx - side * r * 0.36)}" cy="${n(gy - r * 0.38)}" r="${n(r * 0.27)}" fill="#fff"/>
      <circle cx="${n(gx + side * r * 0.4)}" cy="${n(gy + r * 0.36)}" r="${n(r * 0.12)}" fill="#fff" opacity=".85"/>
    </g>
    <path d="M${-w - 1} 6.500C${-w * 0.72} ${n(-top * 0.9)} ${w * 0.34} ${n(-top * 1.3)} ${w + 3} -5.500L${n(w + 5 + lash * 5)} ${n(-9 - lash * 4)}C${w * 0.9} ${n(-top - heavy * 0.7)} ${-w * 0.1} ${n(-top - heavy * 1.1)} ${-w * 0.62} ${n(-top * 0.62 - 2)}C${-w * 0.86} ${n(-top * 0.3)} ${-w} 1 ${-w - 1} 6.500Z" fill="${INK}"/>
    ${line(`M${-w * 0.74} ${n(-top * 0.66 - 9)}C${-w * 0.3} ${n(-top - 11.5)} ${w * 0.5} ${n(-top - 11)} ${w + 2} ${n(-top * 0.42 - 9)}`, skin.line, 2, 'opacity=".62"')}
    ${line(`M${w * 0.92} 3C${w * 0.62} ${n(h * 0.62)} ${w * 0.2} ${n(h * 0.72)} ${-w * 0.3} ${n(h * 0.66)}`, INK, 1.7, 'opacity=".5"')}
    <g class="blink"><path d="${open}" transform="scale(1.12 1.3)" fill="${skin.base}"/>${line("M-25 6C-12 15 12 15 27 3", INK, heavy * 0.85)}</g>
  </g>`;
}

function brow(side, face, look, ex) {
  const thick = 5 + look.brow * 9;
  const lift = -36 - look.eye * 3 + look.brow * 5 + ex.brow;
  return `<g transform="translate(${side * 48} ${n(lift)}) scale(${side} 1) rotate(${1 - ex.tilt})">
    <path d="M-29 ${n(3 + thick * 0.12)}C-14 ${n(-3 - thick * 0.22)} 8 ${n(-7 - thick * 0.3)} 35 ${n(3 - look.brow * 2)}C18 ${n(-3 + thick * 0.14)} 2 ${n(-3 + thick * 0.5)} -28 ${n(3 + thick * 0.92)}Q-31 ${n(3 + thick * 0.5)} -29 ${n(3 + thick * 0.12)}Z" fill="${face.brow}"/></g>`;
}

/* -------------------------------------------------------------------- mouth */

function mouth(face, look, ex) {
  const { skin } = face;
  const s = ex.smile;
  const tint = mix(mix(skin.shade, skin.lip, 0.45), skin.lip, look.lip);
  const deep = mix(tint, INK, 0.42);
  const w = 27 + s * 6 + look.jaw * 4;
  const y = 98;
  const corner = y - s * 8;
  if (ex.mouth === "laugh") {
    return `<path d="M${-w - 1} ${y - 9}Q0 ${y + 1} ${w + 1} ${y - 9}C${w - 2} ${y + 12} 14 ${y + 24} 0 ${y + 24}C-14 ${y + 24} ${-w + 2} ${y + 12} ${-w - 1} ${y - 9}Z" fill="#5b1f2c"/>
      <path d="M${-w + 3} ${y - 7}Q0 ${y + 2} ${w - 3} ${y - 7}Q${w - 5} ${y + 1} ${w - 9} ${y + 4}Q0 ${y + 10} ${-w + 9} ${y + 4}Q${-w + 5} ${y + 1} ${-w + 3} ${y - 7}Z" fill="#fffaf4"/>
      <path d="M-14 ${y + 20}Q0 ${y + 10} 14 ${y + 20}Q0 ${y + 27} -14 ${y + 20}Z" fill="#e0716d"/>
      ${line(`M${-w - 1} ${y - 9}Q0 ${y + 1} ${w + 1} ${y - 9}`, INK, 2.6)}`;
  }
  if (ex.mouth === "open") {
    return `<ellipse cx="0" cy="${y + 2}" rx="12" ry="${n(12 + look.lip * 2)}" fill="${tint}"/><ellipse cx="0" cy="${y + 3}" rx="8.500" ry="9" fill="#5b1f2c"/><path d="M-7 ${y - 2}Q0 ${y - 7} 7 ${y - 2}Q0 ${y + 1} -7 ${y - 2}Z" fill="#fffaf4"/>`;
  }
  const lift = ex.mouth === "smirk" ? 6 : 0;
  const [l, r] = [corner + lift * 0.35, corner - lift];
  const mid = y + s * 3;
  const up = 3.2 + look.lip * 4.4;
  const low = 5 + look.lip * 6.4;
  return `<path d="M${n(-w)} ${n(l)}C${n(-w * 0.5)} ${n(mid - up - 1)} -9 ${n(mid - up - 2.5)} 0 ${n(mid - up)}C9 ${n(mid - up - 2.5)} ${n(w * 0.5)} ${n(mid - up - 1)} ${n(w)} ${n(r)}Q0 ${n(mid + 3)} ${n(-w)} ${n(l)}Z" fill="${mix(tint, skin.deep, 0.35)}" opacity="${n(0.45 + look.lip * 0.55)}"/>
    <path d="M${n(-w * 0.82)} ${n(l + 1.5)}Q0 ${n(mid + 3)} ${n(w * 0.82)} ${n(r + 1.5)}C${n(w * 0.45)} ${n(mid + low + 1)} ${n(-w * 0.45)} ${n(mid + low + 1)} ${n(-w * 0.82)} ${n(l + 1.5)}Z" fill="${tint}" opacity="${n(0.5 + look.lip * 0.5)}"/>
    ${line(`M-10 ${n(mid + low * 0.62)}Q-2 ${n(mid + low * 0.8)} 7 ${n(mid + low * 0.6)}`, "#fff", 2.4, `opacity="${n(0.12 + look.lip * 0.4)}"`)}
    ${line(`M${n(-w - 1)} ${n(l)}Q${n(-w * 0.4)} ${n(mid + 2.5)} 0 ${n(mid + 0.6)}Q${n(w * 0.4)} ${n(mid + 2.5)} ${n(w + 1)} ${n(r)}`, deep, 2.6)}
    ${s > 0.3 ? line(`M${n(-w - 6)} ${n(l - 6)}q-4 6 1 11M${n(w + 6)} ${n(r - 6)}q4 6 -1 11`, skin.line, 1.8, 'opacity=".5"') : ""}
    ${line(`M-9 ${n(mid + low + 7)}Q0 ${n(mid + low + 9)} 9 ${n(mid + low + 7)}`, skin.deep, 2, 'opacity=".45"')}`;
}

/* --------------------------------------------------------------------- face */

export function head(face, look, ex, key) {
  const { skin } = face;
  const d = outline(look.jaw);
  const nose = 8 + look.jaw * 3.5;
  const ears = [-1, 1].map((s) => `<g transform="translate(${s * 101} 12) scale(${s} 1)">
    ${shape("M-4 -26C10 -36 22 -28 20 -8C19 10 10 32 -2 32Z", s < 0 ? skin.base : skin.shade, `stroke="${skin.line}" stroke-width="2.600"`)}
    ${line("M3 -16C13 -20 14 -4 7 8", skin.deep, 2.2)}</g>`).join("");
  return `${ears}
    ${shape(d, skin.base)}
    <clipPath id="${key}f"><path d="${d}"/></clipPath>
    <g clip-path="url(#${key}f)">
      ${shape(`M112 -150V160H-6C34 142 58 118 66 86C72 56 88 40 90 8C92 -24 82 -60 96 -100Z`, skin.shade)}
      ${shape("M-112 -160H112V-78C60 -98 -40 -100 -112 -58Z", skin.shade, 'opacity=".85"')}
      <ellipse cx="-54" cy="44" rx="25" ry="13" fill="${skin.blush}" opacity="${n(0.16 + (ex.blush || 0) * 0.4 + look.lip * 0.12 - look.flat * 0.14)}"/>
      <ellipse cx="54" cy="44" rx="25" ry="13" fill="${skin.blush}" opacity="${n(0.2 + (ex.blush || 0) * 0.4 + look.lip * 0.12 - look.flat * 0.14)}"/>
      ${look.flat > 0.1 ? [-1, 1].map((s) => shape(`M${s * 26} 20Q${s * 46} 34 ${s * 68} 19Q${s * 48} 27 ${s * 26} 20Z`, "#7a5468", `opacity="${n(look.flat * 0.55)}"`)).join("") : ""}
      ${look.stubble ? `<filter id="${key}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.200"/></filter><g fill="${face.hair}" filter="url(#${key}b)" opacity="${n(0.08 + look.stubble * 0.27)}"><path fill-rule="evenodd" d="M-112 30C-94 84 -74 92 -48 84C-34 72 -16 78 0 80C16 78 34 72 48 84C74 92 94 84 112 30V176H-112ZM-37 98C-22 86 22 86 37 98C24 115 -24 115 -37 98Z"/></g>` : ""}
      ${face.marks || ""}
    </g>
    ${shape(`M4 8C8 26 ${n(nose + 6)} 46 ${n(nose + 4)} 60Q4 66 0 64C6 52 0 26 4 8Z`, skin.shade, 'opacity=".9"')}
    ${line(`M${n(-nose)} 61Q${n(-nose * 0.4)} 67 0 66Q${n(nose * 0.5)} 67 ${n(nose + 2)} 60`, skin.line, 2.4, 'opacity=".8"')}
    ${line(`M-2 50Q-4 55 -3 58`, "#fff", 3, 'opacity=".45"')}
    ${line(d.replace(/M0 -154/g, (m, at) => (at ? "M0 -154" : m)), skin.line, 3)}
    ${eye(-1, face, look, ex, `${key}l`)}${eye(1, face, look, ex, `${key}r`)}
    ${brow(-1, face, look, ex)}${brow(1, face, look, ex)}
    ${mouth(face, look, ex)}`;
}

/* --------------------------------------------------------------------- hair */

/** A lock of hair: a tapered leaf from root to tip, bent sideways. */
export function lock(x0, y0, x1, y1, width, bend, fill, extra = "") {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const size = Math.hypot(dx, dy) || 1;
  const [px, py] = [-dy / size, dx / size];
  const at = (along, off) => `${n(x0 + dx * along + px * (off + bend * Math.sin(along * Math.PI)))} ${n(y0 + dy * along + py * (off + bend * Math.sin(along * Math.PI)))}`;
  const half = width / 2;
  return shape(`M${at(0, -half * 0.7)}C${at(0.3, -half * 1.2)} ${at(0.72, -half * 0.9)} ${at(1, 0)}C${at(0.7, half)} ${at(0.3, half * 1.2)} ${at(0, half * 0.7)}Z`, fill, extra);
}

/* --------------------------------------------------------------------- body */

/** Where neck and shoulders fall, for whatever is worn over them. */
export function frame(look) {
  const neck = 43 + look.neck * 21;
  const wide = 176 + look.shoulder * 84;
  const drop = 262 - look.neck * 16;
  return { neck, wide, drop, chest: look.chest, waist: 128 + look.shoulder * 44 - look.chest * 6 };
}

export function neck(face, look) {
  const { skin } = face;
  const f = frame(look);
  const [w, d] = [f.neck, f.drop];
  return `${shape(`M${-w} 96C${-w} 150 ${-w - 4} 186 ${-w - 34} 206L${n(-f.wide * 0.72)} ${d - 18}V340H${n(f.wide * 0.72)}V${d - 18}L${w + 34} 206C${w + 4} 186 ${w} 150 ${w} 96Z`, skin.base)}
    ${shape(`M${-w} 118C${-w * 0.5} 164 ${w * 0.4} 176 ${w} 150V96H${-w}Z`, skin.shade)}
    ${shape(`M${n(w * 0.42)} 150C${n(w * 0.5)} 200 ${n(w * 0.5)} 230 ${n(w * 0.2)} 262L${n(f.wide * 0.7)} 300V${d - 18}L${w + 34} 206C${w + 4} 186 ${w} 160 ${w} 120Z`, skin.shade, 'opacity=".75"')}
    ${line(`M${-w} 108C${-w} 150 ${-w - 4} 186 ${-w - 34} 206M${w} 108C${w} 150 ${w + 4} 186 ${w + 34} 206`, skin.line, 3)}
    ${line(`M-16 252Q-40 246 -74 252M16 254Q42 248 78 254`, skin.deep, 3, `opacity="${n(0.75 - look.chest * 0.15)}"`)}
    ${line(`M${n(-w * 0.62)} 168Q-20 214 -10 248M${n(w * 0.62)} 172Q22 214 12 248`, skin.deep, 2.4, `opacity="${n(0.25 + look.neck * 0.45)}"`)}
    ${look.apple > 0.3 ? `${shape("M-9 176Q0 190 10 176Q8 200 0 202Q-8 200 -9 176Z", skin.deep, `opacity="${n(look.apple * 0.5)}"`)}${line("M-8 178Q0 186 8 178", skin.base, 2.4, 'opacity=".6"')}` : ""}`;
}
