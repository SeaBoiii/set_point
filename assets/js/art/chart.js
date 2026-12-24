// The reader's two levels over the twelve weeks. An SVG string, with no DOM.
//
// `trace` is what the engine keeps: [["Prologue", 20, 20], ["Prologue", 25, 19], …]

const COLOURS = { day: ["#c9460f", "#0f8570"], night: ["#ee6a35", "#3fb598"] };
const WEEKS = ["Prologue", "Week Two", "Week Four", "Week Six", "Week Eight", "Week Ten", "Week Twelve"];
const n = (v) => Math.round(v * 10) / 10;

/** Older saves have points from days off that don't say which week it was. It was the last one named. */
const dated = (trace) => trace.reduce((all, [label, ...levels]) => [...all, [WEEKS.includes(label) ? label : all.at(-1)?.[0] || label, ...levels]], []);

/** The last level in each chapter: [["Prologue", 30, 19], ["Week Two", 41, 18], …] */
export function byChapter(trace) {
  const last = new Map();
  for (const [label, t, e] of dated(trace)) last.set(label, [t, e]);
  return [...last].map(([label, [t, e]]) => [label, t, e]);
}

/** `mode` is the paper it's printed on. `labels: false` leaves only the lines. */
export function chart(trace, { mode = "day", width = 640, height = 220, labels = true, size = 15 } = {}) {
  if (!trace?.length) return "";
  const [orange, green] = COLOURS[mode];
  const weeks = WEEKS;
  const [left, right, top, bottom] = labels ? [size * 1.9, size * 3.4, size * 0.8, size * 1.9] : [6, 10, 8, 8];
  const wide = width - left - right;
  const tall = height - top - bottom;
  const y = (level) => n(top + tall * (1 - level / 100));
  // Two weeks to a chapter, with its choices spread evenly along them.
  const counts = {};
  const step = wide / weeks.length;
  const points = dated(trace).map(([label, t, e]) => {
    const week = Math.max(0, weeks.indexOf(label));
    counts[week] = (counts[week] ?? -1) + 1;
    return { week, at: counts[week], t, e };
  }).map(({ week, at, t, e }) => [n(left + step * (week + (at + 0.5) / (counts[week] + 1))), t, e]);
  points.unshift([left, points[0][1], points[0][2]]);
  const draw = (id) => `M${points.map((point) => `${point[0]} ${y(point[id])}`).join("L")}`;
  const [endX, endT, endE] = points.at(-1);
  // Two numbers side by side at the end, pushed apart when the lines meet.
  let [ty, ey] = [y(endT), y(endE)];
  const gap = size * 1.25 - Math.abs(ty - ey);
  if (gap > 0) {
    const up = endT >= endE ? -1 : 1;
    ty += (up * gap) / 2;
    ey -= (up * gap) / 2;
  }
  const word = (x, at, text, anchor = "start", extra = "") => `<text x="${n(x)}" y="${n(at)}" text-anchor="${anchor}" font-size="${size}" fill="currentColor" ${extra}>${text}</text>`;
  const said = byChapter(trace).map(([label, t, e]) => `${label}: testosterone ${t}, estrogen ${e}`).join(". ");
  const grid = [0, 50, 100].map((level) => `<path d="M${left} ${y(level)}H${n(left + wide)}" stroke="currentColor" stroke-width="1" opacity=".22"/>${labels ? word(left - size * 0.45, y(level) + size * 0.34, level, "end", 'opacity=".72"') : ""}`).join("");
  const hover = labels ? byChapter(trace).map(([label, t, e]) => {
    const week = weeks.indexOf(label);
    return week < 0 ? "" : `<rect x="${n(left + step * week)}" y="${n(top)}" width="${n(step)}" height="${n(tall)}" fill="transparent"><title>${label}: T ${t}, E ${e}</title></rect>`;
  }).join("") : "";
  const dot = (level, colour) => `<circle cx="${endX}" cy="${y(level)}" r="5" fill="${colour}" stroke="var(--under, transparent)" stroke-width="2"/>`;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${said}" xmlns="http://www.w3.org/2000/svg">
    ${grid}${labels ? weeks.map((_, week) => word(left + step * week, height - size * 0.3, week ? `${width < 420 ? "" : "wk "}${week * 2}` : width < 420 ? "wk 0" : "Aug", "start", 'opacity=".72"')).join("") : ""}
    <path d="${draw(2)}" fill="none" stroke="${green}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${draw(1)}" fill="none" stroke="${orange}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${dot(endE, green)}${dot(endT, orange)}
    ${labels ? `${word(endX + size * 0.7, ty + size * 0.34, `T ${endT}`)}${word(endX + size * 0.7, ey + size * 0.34, `E ${endE}`)}` : ""}${hover}
  </svg>`;
}
