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

// How far down things sit. A softer face is shorter from the eyes to the chin.
const lower = (jaw) => ({ nose: 50 + jaw * 9, mouth: 87 + jaw * 11, chin: 135 + jaw * 15 });

export function outline(jaw) {
  const cheek = 95 + jaw * 3;
  const [jx, jy] = [62 + jaw * 19, 82 - jaw * 2];
  const cx = 11 + jaw * 9;
  const end = lower(jaw).chin;
  const side = (s) => [
    `C${n(s * 62)} -154 ${n(s * 102)} -114 ${n(s * 101)} -46`,
    `C${n(s * 101)} -20 ${n(s * (cheek + 3))} 4 ${n(s * cheek)} 24`,
    `C${n(s * (cheek - 3))} 48 ${n(s * (jx + 10))} ${n(jy - 18)} ${n(s * jx)} ${n(jy)}`,
    `C${n(s * (jx - 14 + jaw * 4))} ${n(jy + 24 + jaw * 2)} ${n(s * (cx + 17 + jaw * 4))} ${n(end - 6)} ${n(s * cx)} ${n(end - 1.5)}`,
    `Q${n(s * cx * 0.5)} ${n(end + 1)} 0 ${n(end)}`,
  ].join("");
  return `M0 -154${side(1)}M0 -154${side(-1)}`;
}

/* --------------------------------------------------------------------- eyes */

// Drawn for the right-hand eye, with the outer corner at +x, and mirrored.
function eye(side, face, look, ex, key) {
  const { iris, skin, lash = 0.5 } = face;
  const w = 27.5 + look.eye * 2.8;
  const h = 15.5 + look.eye * 11;
  const top = h * ex.open;
  const low = h * 0.64;
  const up = 3.5 + (1 - look.eye) * 1.5; // the outer corner sits higher than the inner one
  const thick = 3.6 + lash * 2.8 + look.eye * 0.6;
  const at = `translate(${side * 46.5} 5) scale(${side} 1)`;
  if (ex.open <= 0.05) {
    return `<g transform="${at}">${shape(`M${-w} 4C${-w * 0.6} -15 ${w * 0.5} -16 ${w + 3} -1L${w + 6 + lash * 4} -5C${w * 0.6} ${-20 - thick * 0.5} ${-w * 0.6} ${-18 - thick * 0.4} ${-w} 4Z`, INK)}${line(`M${-w * 0.5} 13Q2 18 ${w * 0.62} 11`, skin.deep, 2, 'opacity=".6"')}</g>`;
  }
  const lid = `C${n(-w * 0.8)} ${n(-top * 0.52)} ${n(-w * 0.44)} ${n(-top)} ${n(-w * 0.04)} ${n(-top)}C${n(w * 0.46)} ${n(-top)} ${n(w * 0.84)} ${n(-top * 0.6)} ${n(w)} ${n(-up)}`;
  const open = `M${n(-w)} 6${lid}C${n(w * 0.92)} ${n(low * 0.66)} ${n(w * 0.48)} ${n(low)} ${n(w * 0.06)} ${n(low)}C${n(-w * 0.42)} ${n(low)} ${n(-w * 0.8)} ${n(low * 0.66)} ${n(-w)} 6Z`;
  const [rx, ry] = [14.6 + look.eye * 3.8, 16.2 + look.eye * 5.6];
  const [gx, gy] = [(ex.gaze || 0) * side - 0.5, (ex.gazeY || 0) + (1 - Math.min(1, ex.open)) * 3 - 0.5];
  const spikes = lash > 0.52 ? [[0.62, -0.86, 7], [0.82, -0.62, 8.5], [0.97, -0.34, 9]].map(([x, y, size]) => shape(`M${n(w * x - 3)} ${n(top * y - 2)}Q${n(w * x + size * 0.7)} ${n(top * y - size * 0.7)} ${n(w * x + size + lash * 3)} ${n(top * y - size * 1.1)}Q${n(w * x + size * 0.8)} ${n(top * y - size * 0.3)} ${n(w * x + 3)} ${n(top * y + 3)}Z`, INK)).join("") : "";
  return `<g transform="${at}">
    ${look.lip > 0.45 ? `<ellipse cx="6" cy="${n(-top * 0.7)}" rx="${n(w * 1.15)}" ry="${n(h * 0.62)}" fill="url(#${key.slice(0, -1)}u)" opacity="${n((look.lip - 0.45) * 0.9)}"/>` : ""}
    <clipPath id="${key}"><path d="${open}"/></clipPath>
    ${shape(open, skin.sclera)}
    <g clip-path="url(#${key})">
      <ellipse cx="${n(gx)}" cy="${n(gy)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#${key.slice(0, -1)}i)" stroke="${mix(iris, "#140a10", 0.72)}" stroke-width="2.200"/>
      <ellipse cx="${n(gx)}" cy="${n(gy + ry * 0.55)}" rx="${n(rx * 0.62)}" ry="${n(ry * 0.32)}" fill="${mix(iris, "#ffdca0", 0.6)}" opacity=".7"/>
      <ellipse cx="${n(gx)}" cy="${n(gy - 0.5)}" rx="${n(rx * 0.42)}" ry="${n(ry * 0.46)}" fill="#160b12"/>
      <path d="M-40 ${n(-top - 14)}H40V${n(-top * 0.3)}Q0 ${n(-top * 0.66)} -40 ${n(-top * 0.1)}Z" fill="${mix(INK, skin.shade, 0.25)}" opacity=".36"/>
      <ellipse cx="${n(gx - side * rx * 0.36)}" cy="${n(gy - ry * 0.4)}" rx="${n(rx * 0.3)}" ry="${n(ry * 0.27)}" fill="#fff"/>
      <circle cx="${n(gx + side * rx * 0.42)}" cy="${n(gy + ry * 0.38)}" r="${n(rx * 0.13)}" fill="#fff" opacity=".9"/>
      <circle cx="${n(gx + side * rx * 0.14)}" cy="${n(gy + ry * 0.68)}" r="${n(rx * 0.07)}" fill="#fff" opacity=".75"/>
    </g>
    ${line(`M${n(w * 0.98)} ${n(-up + 1)}C${n(w * 0.9)} ${n(low * 0.7)} ${n(w * 0.5)} ${n(low + 0.6)} ${n(w * 0.1)} ${n(low + 0.6)}`, mix(skin.line, INK, 0.4), 1.6 + lash * 0.5, 'opacity=".62"')}
    ${lash > 0.6 ? line(`M${n(w * 0.84)} ${n(low * 0.62)}l3.500 4M${n(w * 0.6)} ${n(low * 0.88)}l2.400 4.400M${n(w * 0.36)} ${n(low + 0.5)}l1.200 4`, INK, 1.4, 'opacity=".6"') : ""}
    ${shape(`M${n(-w - 1.5)} 7.500${lid}L${n(w + 4 + lash * 4.5)} ${n(-up - 4.5 - lash * 3.5)}C${n(w * 0.94)} ${n(-top * 0.74 - thick * 0.9)} ${n(w * 0.5)} ${n(-top - thick)} ${n(-w * 0.04)} ${n(-top - thick * 0.9)}C${n(-w * 0.5)} ${n(-top - thick * 0.62)} ${n(-w * 0.88)} ${n(-top * 0.52 - 1)} ${n(-w - 1.5)} 7.500Z`, INK)}
    ${spikes}
    ${line(`M${n(-w * 0.7)} ${n(-top * 0.8 - 7)}C${n(-w * 0.34)} ${n(-top - thick - 5.5)} ${n(w * 0.5)} ${n(-top - thick - 6)} ${n(w * 0.98)} ${n(-top * 0.5 - 8)}`, skin.line, 1.8, `opacity="${n(0.4 + look.eye * 0.25)}"`)}
    ${line(`M${n(-w * 0.62)} ${n(low + 6.5)}Q${n(w * 0.05)} ${n(low + 11)} ${n(w * 0.66)} ${n(low + 5)}`, skin.deep, 1.8, `opacity="${n(0.2 + look.lip * 0.16)}"`)}
    <g class="blink"><path d="${open}" transform="scale(1.14 1.34)" fill="${skin.base}"/>${line(`M${n(-w)} 6C${n(-w * 0.5)} ${n(low + 2)} ${n(w * 0.5)} ${n(low + 1)} ${n(w + 3)} 0`, INK, thick * 0.9)}</g>
  </g>`;
}

function brow(side, face, look, ex) {
  const thick = 4.6 + look.brow * 7.6;
  const lift = -38 - look.eye * 7.5 + look.brow * 5 + ex.brow;
  const arch = 5.5 - look.brow * 2.4;
  return `<g transform="translate(${side * 48.5} ${n(lift)}) scale(${side} 1) rotate(${n(-ex.tilt - look.brow * 3.5)})">
    <path d="M-28 ${n(2 + thick * 0.1)}C-14 ${n(-1 - thick * 0.3)} 4 ${n(-arch - thick * 0.42)} 15 ${n(-arch - thick * 0.3)}C24 ${n(-arch * 0.6 - thick * 0.1)} 31 ${n(1 - look.brow * 2)} 37 ${n(6 - look.brow * 2)}C28 ${n(1.5 + thick * 0.12)} 20 ${n(-arch + thick * 0.5)} 11 ${n(-arch + thick * 0.62)}C-2 ${n(-arch * 0.4 + thick * 0.62)} -16 ${n(1.5 + thick * 0.7)} -27 ${n(2 + thick * 0.92)}Q-31 ${n(2 + thick * 0.5)} -28 ${n(2 + thick * 0.1)}Z" fill="${mix(face.brow, face.skin.deep, 0.34 - Math.min(0.34, look.brow * 0.42))}"/></g>`;
}

/* --------------------------------------------------------------- nose, mouth */

function nose(face, look) {
  const { skin } = face;
  const y = lower(look.jaw).nose;
  const w = 7.6 + look.jaw * 3.6;
  return `${shape(`M7 -20C4 -4 5 18 ${n(w + 3)} ${n(y - 8)}Q${n(w + 5)} ${n(y + 1)} 2 ${n(y + 3)}C6 ${n(y - 14)} 1 10 7 -20Z`, skin.shade, `opacity="${n(0.42 + look.jaw * 0.4)}"`)}
    ${shape(`M${n(-w * 0.8)} ${n(y + 3)}Q0 ${n(y + 9.5)} ${n(w * 0.9)} ${n(y + 3)}Q${n(w * 0.3)} ${n(y + 6)} 0 ${n(y + 5.5)}Q${n(-w * 0.3)} ${n(y + 6)} ${n(-w * 0.8)} ${n(y + 3)}Z`, skin.deep, 'opacity=".8"')}
    ${line(`M${n(-w - 0.5)} ${n(y - 1)}Q${n(-w - 1)} ${n(y + 4)} ${n(-w * 0.45)} ${n(y + 4)}M${n(w + 1)} ${n(y - 2)}Q${n(w + 1.5)} ${n(y + 3.5)} ${n(w * 0.55)} ${n(y + 4)}`, skin.line, 1.9, `opacity="${n(0.42 + look.jaw * 0.3)}"`)}
    ${line(`M-2 ${n(4 - look.jaw * 8)}Q-3.500 ${n(y * 0.4)} -2.500 ${n(y - 16)}`, "#fff", 3.4, `opacity="${n(0.2 + look.jaw * 0.1)}"`)}
    <ellipse cx="-1.500" cy="${n(y - 5)}" rx="3.400" ry="2.600" fill="#fff" opacity=".62"/>`;
}

function mouth(face, look, ex, key) {
  const { skin } = face;
  const s = ex.smile;
  const tint = mix(mix(skin.shade, skin.lip, 0.5), skin.lip, Math.min(1, look.lip));
  const deep = mix(tint, INK, 0.5);
  const w = 23.5 + s * 5.5 + look.jaw * 2.5;
  const y = lower(look.jaw).mouth;
  const corner = y - s * 7;
  if (ex.mouth === "laugh") {
    return `<path d="M${n(-w - 1)} ${y - 9}Q0 ${y + 1} ${n(w + 1)} ${y - 9}C${n(w - 2)} ${y + 11} 13 ${y + 22} 0 ${y + 22}C-13 ${y + 22} ${n(-w + 2)} ${y + 11} ${n(-w - 1)} ${y - 9}Z" fill="#5b1f2c"/>
      <path d="M${n(-w + 3)} ${y - 7}Q0 ${y + 2} ${n(w - 3)} ${y - 7}Q${n(w - 5)} ${y + 1} ${n(w - 9)} ${y + 4}Q0 ${y + 9} ${n(-w + 9)} ${y + 4}Q${n(-w + 5)} ${y + 1} ${n(-w + 3)} ${y - 7}Z" fill="#fffaf4"/>
      <path d="M-13 ${y + 18}Q0 ${y + 10} 13 ${y + 18}Q0 ${y + 24} -13 ${y + 18}Z" fill="#e0716d"/>
      ${line(`M${n(-w - 1)} ${y - 9}Q0 ${y + 1} ${n(w + 1)} ${y - 9}`, INK, 2.6)}
      ${line(`M${n(-w + 5)} ${y + 8}C${n(-w * 0.4)} ${y + 28} ${n(w * 0.4)} ${y + 28} ${n(w - 5)} ${y + 8}`, tint, 2 + look.lip * 3.4, `opacity="${n(0.4 + look.lip * 0.5)}"`)}`;
  }
  if (ex.mouth === "open") {
    return `<ellipse cx="0" cy="${n(y + 2)}" rx="11.500" ry="${n(11 + look.lip * 2.4)}" fill="${tint}"/><ellipse cx="0" cy="${n(y + 2.5)}" rx="7.800" ry="8" fill="#5b1f2c"/><path d="M-6.500 ${n(y - 2)}Q0 ${n(y - 6.5)} 6.500 ${n(y - 2)}Q0 ${n(y + 1)} -6.500 ${n(y - 2)}Z" fill="#fffaf4"/>`;
  }
  const lift = ex.mouth === "smirk" ? 6 : 0;
  const [l, r] = [corner + lift * 0.35, corner - lift];
  const mid = y + s * 2.4;
  const up = 4 + look.lip * 4;
  const low = 6.4 + look.lip * 5.8;
  return `<path d="M${n(-w)} ${n(l)}C${n(-w * 0.62)} ${n(mid - up * 0.55)} ${n(-w * 0.36)} ${n(mid - up - 1.6)} -6 ${n(mid - up - 1.2)}Q0 ${n(mid - up + 1.6)} 6 ${n(mid - up - 1.2)}C${n(w * 0.36)} ${n(mid - up - 1.6)} ${n(w * 0.62)} ${n(mid - up * 0.55)} ${n(w)} ${n(r)}Q${n(w * 0.4)} ${n(mid + 2.6)} 0 ${n(mid + 1.6)}Q${n(-w * 0.4)} ${n(mid + 2.6)} ${n(-w)} ${n(l)}Z" fill="${mix(tint, skin.deep, 0.32)}" opacity="${n(0.5 + look.lip * 0.45)}"/>
    <path d="M${n(-w * 0.86)} ${n(l + 1.4)}Q0 ${n(mid + 3)} ${n(w * 0.86)} ${n(r + 1.4)}C${n(w * 0.56)} ${n(mid + low + 0.5)} ${n(w * 0.2)} ${n(mid + low + 1.6)} 0 ${n(mid + low + 1.6)}C${n(-w * 0.2)} ${n(mid + low + 1.6)} ${n(-w * 0.56)} ${n(mid + low + 0.5)} ${n(-w * 0.86)} ${n(l + 1.4)}Z" fill="url(#${key}m)" opacity="${n(0.55 + look.lip * 0.42)}"/>
    <ellipse cx="-3" cy="${n(mid + low * 0.66)}" rx="${n(w * 0.3)}" ry="${n(1 + look.lip * 1.3)}" fill="#fff" opacity="${n(0.14 + look.lip * 0.42)}"/>
    ${line(`M${n(-w - 0.5)} ${n(l)}Q${n(-w * 0.42)} ${n(mid + 2.8)} -5 ${n(mid + 1)}Q0 ${n(mid + 2.6)} 5 ${n(mid + 1)}Q${n(w * 0.42)} ${n(mid + 2.8)} ${n(w + 0.5)} ${n(r)}`, deep, 2.3)}
    ${s > 0.3 ? line(`M${n(-w - 4)} ${n(l - 3)}q-2.500 3.500 .5 6.500M${n(w + 4)} ${n(r - 3)}q2.500 3.500 -.5 6.500`, skin.line, 1.5, 'opacity=".4"') : ""}
    ${shape(`M-9 ${n(mid + low + 6)}Q0 ${n(mid + low + 9.5)} 9 ${n(mid + low + 6)}Q0 ${n(mid + low + 7)} -9 ${n(mid + low + 6)}Z`, skin.deep, 'opacity=".5"')}`;
}

/* --------------------------------------------------------------------- face */

// The soft light: one set of gradients to a portrait, named after its key.
const light = (face, look, key) => {
  const { skin, iris } = face;
  const tint = mix(mix(skin.shade, skin.lip, 0.5), skin.lip, Math.min(1, look.lip));
  return `<defs>
    <linearGradient id="${key}s" gradientUnits="userSpaceOnUse" x1="-70" y1="-60" x2="112" y2="70"><stop offset="0" stop-color="${mix(skin.base, "#fff6ea", 0.4)}"/><stop offset=".45" stop-color="${skin.base}"/><stop offset=".8" stop-color="${mix(skin.base, skin.shade, 0.5)}"/><stop offset="1" stop-color="${skin.shade}"/></linearGradient>
    <linearGradient id="${key}n" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="30" y2="300"><stop offset="0" stop-color="${mix(skin.shade, skin.deep, 0.28)}"/><stop offset=".45" stop-color="${mix(skin.base, skin.shade, 0.5)}"/><stop offset="1" stop-color="${skin.base}"/></linearGradient>
    <linearGradient id="${key}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(iris, "#140a10", 0.66)}"/><stop offset=".5" stop-color="${iris}"/><stop offset="1" stop-color="${mix(iris, "#ffd9a0", 0.42)}"/></linearGradient>
    <linearGradient id="${key}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(tint, "#a02238", 0.3 * look.lip)}"/><stop offset="1" stop-color="${mix(tint, skin.base, 0.24)}"/></linearGradient>
    <radialGradient id="${key}c"><stop offset="0" stop-color="${skin.blush}"/><stop offset=".45" stop-color="${skin.blush}" stop-opacity=".55"/><stop offset="1" stop-color="${skin.blush}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${key}u"><stop offset="0" stop-color="${mix(skin.blush, skin.deep, 0.3)}" stop-opacity=".75"/><stop offset="1" stop-color="${skin.blush}" stop-opacity="0"/></radialGradient>
  </defs>`;
};

/** `cast` is the shadow of the hair, if the hair knows its own. */
export function head(face, look, ex, key, cast) {
  const { skin } = face;
  const d = outline(look.jaw);
  const { chin } = lower(look.jaw);
  const pink = 0.17 + (ex.blush || 0) * 0.38 + look.lip * 0.15 - look.flat * 0.24;
  const ears = [-1, 1].map((s) => `<g transform="translate(${s * 99} 10) scale(${s} 1)">
    ${shape("M-4 -24C9 -33 20 -26 18 -8C17 9 9 29 -3 29Z", s < 0 ? skin.base : skin.shade, `stroke="${skin.line}" stroke-width="2.200"`)}
    ${line("M3 -15C12 -19 13 -4 6 8", skin.deep, 2.2)}</g>`).join("");
  return `${light(face, look, key)}${ears}
    ${shape(d, `url(#${key}s)`)}
    <clipPath id="${key}f"><path d="${d}"/></clipPath>
    <g clip-path="url(#${key}f)">
      ${cast ? shape(cast, mix(skin.shade, skin.deep, 0.2), 'opacity=".62"') : shape("M-112 -160H112V-74C60 -94 -40 -96 -112 -54Z", skin.shade, 'opacity=".85"')}
      ${shape(`M108 -30C98 20 92 52 ${n(66 + look.jaw * 18)} ${n(84 + look.jaw * 6)}C52 112 30 ${n(chin - 6)} 4 ${n(chin + 4)}H120Z`, skin.shade, 'opacity=".55"')}
      ${look.jaw > 0.4 ? [-1, 1].map((s) => shape(`M${s * 99} 26C${s * 84} 44 ${s * 70} 62 ${s * 54} 74C${s * 66} 76 ${s * 80} 76 ${s * 92} 62Z`, skin.shade, `opacity="${n((look.jaw - 0.4) * (s < 0 ? 0.6 : 0.9))}"`)).join("") : ""}
      <ellipse cx="-56" cy="42" rx="36" ry="21" fill="url(#${key}c)" opacity="${n(Math.max(0.05, pink))}"/>
      <ellipse cx="56" cy="42" rx="36" ry="21" fill="url(#${key}c)" opacity="${n(Math.max(0.05, pink * 1.05))}"/>
      ${look.lip > 0.55 ? `<ellipse cx="-66" cy="26" rx="13" ry="5" fill="#fff" opacity="${n((look.lip - 0.5) * 0.55)}" transform="rotate(-24 -66 26)"/>` : ""}
      ${look.flat > 0.1 ? [-1, 1].map((s) => shape(`M${s * 26} 21Q${s * 46} 35 ${s * 68} 20Q${s * 48} 28 ${s * 26} 21Z`, "#7a5468", `opacity="${n(look.flat * 0.5)}"`)).join("") : ""}
      ${look.stubble ? `<filter id="${key}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.600"/></filter><g fill="${face.hair}" filter="url(#${key}b)" opacity="${n(0.07 + look.stubble * 0.25)}"><path fill-rule="evenodd" d="M-112 30C-94 84 -76 94 -50 86C-36 74 -16 80 0 82C16 80 36 74 50 86C76 94 94 84 112 30V180H-112ZM-38 100C-22 88 22 88 38 100C24 117 -24 117 -38 100Z"/></g>` : ""}
      ${face.marks || ""}
    </g>
    ${nose(face, look)}
    ${line(d.replace(/M0 -154/g, (m, at) => (at ? "M0 -154" : m)), skin.line, 2.4)}
    ${eye(-1, face, look, ex, `${key}l`)}${eye(1, face, look, ex, `${key}r`)}
    ${brow(-1, face, look, ex)}${brow(1, face, look, ex)}
    ${mouth(face, look, ex, key)}`;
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

/**
 * A ribbon of hair through some points: narrow at the root, widest `peak` of the
 * way along, and coming to a point. `from` and `to` take a piece of it.
 */
export function ribbon(points, width, fill, { extra = "", peak = 0.4, from = 0, to = 1, root = 0.35, tip = 0 } = {}) {
  const last = points.length - 1;
  const spot = (at) => {
    const k = Math.min(last - 1e-6, Math.max(0, at) * last);
    const i = Math.floor(k);
    const u = k - i;
    const p = [i - 1, i, i + 1, i + 2].map((j) => points[Math.max(0, Math.min(last, j))]);
    return [0, 1].map((axis) => 0.5 * (2 * p[1][axis] + (p[2][axis] - p[0][axis]) * u + (2 * p[0][axis] - 5 * p[1][axis] + 4 * p[2][axis] - p[3][axis]) * u * u + (3 * p[1][axis] - p[0][axis] - 3 * p[2][axis] + p[3][axis]) * u ** 3));
  };
  const steps = Math.max(6, last * 4);
  const [one, two] = [[], []];
  for (let step = 0; step <= steps; step += 1) {
    const k = step / steps;
    const at = from + (to - from) * k;
    const [x, y] = spot(at);
    const [ax, ay] = spot(at - 0.01);
    const [bx, by] = spot(at + 0.01);
    const size = Math.hypot(bx - ax, by - ay) || 1;
    const swell = k < peak ? root + (1 - root) * Math.sin((k / peak) * Math.PI * 0.5) : tip + (1 - tip) * Math.cos(((k - peak) / (1 - peak)) * Math.PI * 0.5) ** 0.8;
    const off = (width / 2) * swell;
    one.push([x - ((by - ay) / size) * off, y + ((bx - ax) / size) * off]);
    two.unshift([x + ((by - ay) / size) * off, y - ((bx - ax) / size) * off]);
  }
  const run = (list) => list.slice(1).map(([x, y], i) => `Q${n(list[i][0])} ${n(list[i][1])} ${n((x + list[i][0]) / 2)} ${n((y + list[i][1]) / 2)}`).join("");
  const all = [...one, ...two];
  return shape(`M${n(all[0][0])} ${n(all[0][1])}${run(all)}Z`, fill, extra);
}

/* --------------------------------------------------------------------- body */

/** Where neck and shoulders fall, for whatever is worn over them. */
export function frame(look) {
  const neck = 37 + look.neck * 24;
  const wide = 172 + look.shoulder * 86;
  const drop = 262 - look.neck * 18;
  return { neck, wide, drop, chest: look.chest, waist: 128 + look.shoulder * 44 - look.chest * 6 };
}

export function neck(face, look, key) {
  const { skin } = face;
  const f = frame(look);
  const [w, d] = [f.neck, f.drop];
  const { chin } = lower(look.jaw);
  const flesh = `M${-w} 90C${-w} 150 ${-w - 3} 188 ${-w - 34} 208L${n(-f.wide * 0.72)} ${d - 18}V340H${n(f.wide * 0.72)}V${d - 18}L${w + 34} 208C${w + 3} 188 ${w} 150 ${w} 90Z`;
  return `${shape(flesh, `url(#${key}n)`)}
    ${shape(`M${-w} 104C${n(-w * 0.7)} ${n(chin + 16)} ${n(-w * 0.1)} ${n(chin + 38)} ${n(w * 0.5)} ${n(chin + 34)}C${n(w * 0.62)} ${n(chin + 62)} ${n(w * 0.5)} ${n(chin + 92)} ${n(w * 0.3)} 256L${w + 34} 212C${w + 3} 188 ${w} 150 ${w} 96H${-w}Z`, skin.deep, 'opacity=".34"')}
    ${line(`M${-w} 108C${-w} 150 ${-w - 3} 188 ${-w - 34} 208M${w} 108C${w} 150 ${w + 3} 188 ${w + 34} 208`, skin.line, 2.4)}
    ${line(`M-14 254Q-40 246 -78 252M14 256Q42 248 82 254`, skin.deep, 2.8, `opacity="${n(0.72 - look.chest * 0.2)}"`)}
    ${line(`M${n(-w * 0.62)} 172Q-20 214 -9 250M${n(w * 0.62)} 174Q22 214 11 250`, skin.deep, 2.2, `opacity="${n(0.2 + look.neck * 0.42)}"`)}
    ${look.apple > 0.3 ? `${shape("M-9 178Q0 192 10 178Q8 202 0 204Q-8 202 -9 178Z", skin.deep, `opacity="${n(look.apple * 0.42)}"`)}${line("M-8 180Q0 188 8 180", skin.base, 2.2, 'opacity=".5"')}` : ""}`;
}
