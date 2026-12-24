// Small ink signs for the map, the clock and the buttons. No DOM.
// Everything's drawn in a 24 × 24 box, in whatever colour the text is.

const stroke = (d) => `<path d="${d}"/>`;
const solid = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`;

export const ICONS = {
  // the parts of a day
  d: `<circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>${stroke("M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.300l1.8 1.800M16.9 16.900l1.8 1.800M18.7 5.300l-1.8 1.800M7.1 16.900l-1.8 1.8")}`,
  e: `${solid("M5.5 16a6.5 6.5 0 0 1 13 0z")}${stroke("M2.5 16h19M7 20h10M12 3.5V6M4.5 7.5l1.7 1.600M19.5 7.5l-1.7 1.6")}`,
  n: solid("M19.8 14.700A8.3 8.3 0 0 1 9.3 4.200a8.3 8.3 0 1 0 10.5 10.5z"),
  // the places
  home: `${stroke("M3.5 11.5 12 4l8.5 7.5M6 10v10h12V10")}${solid("M10 20v-5h4v5z")}`,
  mall: `${stroke("M5 8.5h14l1 12H4zM8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5")}`,
  euljiro: `${stroke("M12 3v6M12 15v6M3 12h6M15 12h6M5.6 5.600l4.2 4.200M14.2 14.200l4.2 4.2")}${solid("M12 9.5 13.2 12 12 14.5 10.8 12z")}`,
  seongsu: stroke("M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.700M8 3.5c-1 1 1 2 0 3M12.5 3.5c-1 1 1 2 0 3"),
  hongdae: `${stroke("M9 17.5V5.5l10-2v11.8")}${solid("M6.5 15a2.7 2.5 0 1 0 .1 5 2.7 2.5 0 0 0-.1-5zM16.5 13a2.7 2.5 0 1 0 .1 5 2.7 2.5 0 0 0-.1-5z")}`,
  park: `${stroke("M12 13v8M8 21h8")}${solid("M12 2.5 6 10h2.5L5 15h14l-3.5-5H18z")}`,
  gym: stroke("M8 12h8M6 6.5v11M18 6.5v11M3 9.5v5M21 9.5v5"),
  bath: stroke("M4 13h16a8 6.5 0 0 1-16 0zM8 3.5c-1.5 1.5 1.5 3 0 5M12 3.5c-1.5 1.5 1.5 3 0 5M16 3.5c-1.5 1.5 1.5 3 0 5"),
  nineteen: `<text x="12" y="16.5" text-anchor="middle" font-family="Do Hyeon, sans-serif" font-size="13" fill="currentColor" stroke="none">19</text><circle cx="12" cy="12" r="9.5"/>`,
  club: `<circle cx="12" cy="13.5" r="7"/>${stroke("M12 2v4.5M5.5 11.5h13M5.5 15.5h13M12 6.5c-3.5 4-3.5 10 0 14M12 6.5c3.5 4 3.5 10 0 14")}`,
  wall: `${stroke("M4 21 9 3h11v18z")}${solid("M11 7.5l3-1 1 2.5-3 1zM15 13l2.5-.5.5 2.5-2.5.5zM9 15l2.5.5-.5 2.5-2.5-.5z")}`,
  market: stroke("M4 9 5.5 4h13L20 9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M5.5 12v8.5h13V12"),
  clinic: stroke("M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"),
  pier: stroke("M12 7v13.5M12 7a2 2 0 1 0-.1-4A2 2 0 0 0 12 7zM8 10.5h8M4 13.5c0 4 3.5 7 8 7s8-3 8-7"),
  pin: `<circle cx="12" cy="12" r="4"/>`,
  // the buttons
  heart: solid("M12 20.5C5 15.5 2.5 12 2.5 8.5A4.8 4.8 0 0 1 12 6.800a4.8 4.8 0 0 1 9.5 1.700c0 3.5-2.5 7-9.5 12z"),
  star: solid("M12 2.8l2.7 5.900 6.400.700-4.800 4.300 1.400 6.300L12 16.800 6.300 20l1.400-6.300-4.800-4.300 6.400-.700z"),
  go: stroke("M4 12h15M13 6l6 6-6 6"),
  back: stroke("M20 12H5M11 6l-6 6 6 6"),
  next: stroke("M5 6l6 6-6 6M12.5 6l6 6-6 6"),
  ring: stroke("M6 3.5h3.5l1.5 5-2 1.5a11 11 0 0 0 5 5l1.5-2 5 1.5V18a2.5 2.5 0 0 1-2.5 2.5A14.5 14.5 0 0 1 3.5 6 2.5 2.5 0 0 1 6 3.5z"),
  hanger: stroke("M9.5 6.5a2.5 2.5 0 1 1 3.5 2.300c-.7.3-1 .7-1 1.400L3 16.5c-1 .7-.6 2 .5 2h17c1.1 0 1.5-1.3.5-2l-9-6.3"),
  computer: stroke("M4 4.5h16v11H4zM9 20h6M12 15.5V20"),
  scissors: stroke("M8 8.5 20 18M8 15.5 20 6M6 9a2.7 2.7 0 1 0 0-5.400A2.7 2.7 0 0 0 6 9zM6 20.400A2.7 2.7 0 1 0 6 15a2.7 2.7 0 0 0 0 5.400z"),
  needle: stroke("M20 4 9 15M20 4c-2.5 0-3.5 1-3.5 3.5M9 15c-3 3 1 5-2 6.5-2 .8-3.5-1-2.5-3"),
  bag: stroke("M5 9.5h14v11H5zM8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5M5 13.5h14M12 13.5v2.5"),
  // the menu, and the dressing room
  you: `<circle cx="12" cy="8" r="4"/>${stroke("M4.5 20.5a7.5 7.5 0 0 1 15 0")}`,
  wardrobe: stroke("M9.5 6.5a2.5 2.5 0 1 1 3.5 2.300c-.7.3-1 .7-1 1.400L3 16.5c-1 .7-.6 2 .5 2h17c1.1 0 1.5-1.3.5-2l-9-6.3"),
  people: stroke("M12 20C5.5 15.300 3 12 3 8.700A4.5 4.5 0 0 1 12 7.200a4.5 4.5 0 0 1 9 1.500C21 12 18.5 15.300 12 20z"),
  saves: stroke("M6 3.5h12v17l-6-4.500-6 4.500z"),
  log: stroke("M4 5.500h16M4 10h16M4 14.500h10M4 19h7"),
  auto: `<circle cx="12" cy="12" r="9"/>${solid("M10 8.200v7.600l6-3.800z")}`,
  skip: stroke("M5 6l6 6-6 6M12.500 6l6 6-6 6"),
  menu: stroke("M4 7h16M4 12h16M4 17h16"),
  tap: `${stroke("M9.500 13.500V6.300a1.700 1.700 0 0 1 3.400 0v5.200l4.300 1c1.300.3 2 1.400 1.800 2.700l-.6 3.300a3 3 0 0 1-3 2.500h-2.600a4 4 0 0 1-3.300-1.800L6.600 15.400c-.9-1.500.9-2.900 2-1.900zM6.300 8.500a5 5 0 1 1 9.800-.2")}`,
  begin: solid("M7.500 4.800v14.400c0 .8.900 1.300 1.600.9l11-7.200c.6-.4.6-1.300 0-1.700l-11-7.200c-.7-.5-1.600 0-1.600.8z"),
  again: stroke("M4.500 12a7.500 7.500 0 1 0 2.400-5.500M4.500 4v4.500H9"),
  printouts: stroke("M6 3h12v18l-2-1.500-2 1.500-2-1.500L10 21l-2-1.500L6 21zM9 8h6M9 12h6"),
  full: stroke("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"),
  sound: `${solid("M4 9.500v5h3.500L12 19V5L7.500 9.500z")}${stroke("M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11")}`,
  mute: `${solid("M4 9.500v5h3.500L12 19V5L7.500 9.500z")}${stroke("M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5")}`,
  plus: stroke("M12 5v14M5 12h14"),
  more: stroke("M9 5l7 7-7 7"),
  settings: `${stroke("M4 7h8M18 7h2M4 17h2M12 17h8")}<circle cx="15" cy="7" r="2.8"/><circle cx="9" cy="17" r="2.8"/>`,
  close: stroke("M6 6l12 12M18 6 6 18"),
  tick: stroke("M5 12.5l4.5 4.5L19 7.5"),
  none: stroke("M5.700 18.300 18.300 5.700M12 3a9 9 0 1 0 .1 0z"),
  slot_head: `${stroke("M5.5 15.500V13a6.5 6.5 0 0 1 13 0v2.5M2.5 15.500h19v2.500h-19z")}`,
  slot_hair: stroke("M4 8.500h16M5 8.500V5h14v3.500M6 8.500V19M9 8.500V19M12 8.500V19M15 8.500V19M18 8.500V19"),
  slot_face: `<circle cx="6.8" cy="13" r="3.8"/><circle cx="17.2" cy="13" r="3.8"/>${stroke("M10.500 12.200a2 2 0 0 1 3 0M3 12l1-4M21 12l-1-4")}`,
  slot_lips: stroke("M2.500 12c3-3 5-5 7-5 1.200 0 1.800.8 2.500.8S13.300 7 14.500 7c2 0 4 2 7 5-3 3.500-6 5.500-9.500 5.500S5.500 15.500 2.500 12zM2.500 12c4 .6 6.500 1 9.500 1s5.500-.4 9.500-1"),
  slot_ear: `${stroke("M12 3.500v5")}<circle cx="12" cy="14" r="5.500"/>`,
  slot_over: stroke("M9 3.500 4.500 6v14.500H11V9zM15 3.500 19.500 6v14.500H13V9zM9 3.500 12 9l3-5.500M7 14h1.500M15.500 14H17"),
  slot_top: stroke("M8.500 4 3 7l1.800 4.500L7 10.500V20h10v-9.500l2.200 1L21 7l-5.500-3a3.500 3.500 0 0 1-7 0z"),
  slot_neck: `${stroke("M4 4c1 6 4 9.500 8 9.500S19 10 20 4")}<circle cx="12" cy="17" r="3.200"/>`,
  slot_under: stroke("M12 9C9 4.500 4.500 4.500 4.500 7.500S9 11 12 9zM12 9c3-4.500 7.500-4.500 7.500-1.500S15 11 12 9zM5 12h14v8.500H5zM12 9v11.500"),
  slot_bag: stroke("M5 9.500h14v11H5zM8.500 9.500V7a3.500 3.500 0 0 1 7 0v2.500M5 13.500h14M12 13.500v2.5"),
  claw: `${stroke("M12 2.5V9M12 9c-4 0-6 3-5.5 7l3 2.5M12 9c4 0 6 3 5.5 7l-3 2.5")}${solid("M12 7.5a2 2 0 1 0 .1 4 2 2 0 0 0-.1-4z")}`,
};

export const icon = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id] || ICONS.pin}</svg>`;

/** What's on the computer tonight: a small drawing for each thing to watch. */
const scene = (sky, body) => `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${sky}" d="M0 0h160v90H0z"/>${body}</svg>`;
const INK = "#1f2a2c";
export const VIDEOS = {
  watch_fails: scene("#8fc3d8", `<path fill="#3f7f9c" d="M0 62h160v28H0z"/><path fill="#8a5a34" d="M0 54h78v8H0zM14 62h6v28h-6zM54 62h6v28h-6z"/><g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M100 30 90 42l14 6M90 42 78 34M100 30l12 8M100 30l-2-10"/></g><circle cx="96" cy="15" r="7" fill="#f2c9a5" stroke="${INK}" stroke-width="2.5"/><path fill="#fff5e4" stroke="${INK}" stroke-width="2.5" d="M118 22h22v12h-22z"/><path fill="#d2466a" d="M126 14h6v8h-6z"/>`),
  watch_train: scene("#e9d9a8", `<path fill="#b9c98a" d="M0 50h160v40H0z"/><path fill="#8fa86c" d="M0 50 40 34l34 16 30-22 56 22z"/><path fill="none" stroke="${INK}" stroke-width="3" d="M66 90 78 50M94 90 82 50"/><path stroke="#6b4a2c" stroke-width="3" d="M60 84h40M65 73h30M69 64h22M73 57h14"/><path fill="none" stroke="${INK}" stroke-width="2" d="M118 60V22M108 28h20"/>`),
  watch_boxing: scene("#3a2b4f", `<path fill="#e9e2d2" d="M0 70h160v20H0z"/><path stroke="#d9564a" stroke-width="3" d="M0 34h160M0 48h160"/><g stroke="${INK}" stroke-width="2.5"><rect x="42" y="26" width="26" height="24" rx="10" fill="#d9564a"/><rect x="92" y="26" width="26" height="24" rx="10" fill="#4f7fc4"/></g><path fill="none" stroke="#fff5e4" stroke-width="3" stroke-linecap="round" d="M80 18v8M72 22l4 6M88 22l-4 6"/>`),
  watch_clock: scene("#d8c9b4", `<circle cx="58" cy="46" r="30" fill="#fff8ea" stroke="${INK}" stroke-width="3"/><path fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" d="M58 46V28M58 46l13 7"/><g fill="none" stroke="#8a5a34" stroke-width="4"><circle cx="112" cy="34" r="9"/><circle cx="132" cy="58" r="12"/><circle cx="104" cy="66" r="6"/></g><path stroke="${INK}" stroke-width="3" stroke-linecap="round" d="M140 14 120 28"/>`),
  watch_cook: scene("#c9a06b", `<path fill="#4a3a33" d="M24 48h112c0 24-24 34-56 34S24 72 24 48z"/><ellipse cx="80" cy="48" rx="56" ry="11" fill="#e07a2f" stroke="${INK}" stroke-width="3"/><path stroke="#8a5a34" stroke-width="7" stroke-linecap="round" d="m96 46 34-38"/><path fill="none" stroke="#fff5e4" stroke-width="3" stroke-linecap="round" d="M48 30c-6-6 6-10 0-18M70 28c-6-6 6-10 0-18"/>`),
  watch_more: scene("#22262f", `<g fill="none" stroke="#8b93a5" stroke-width="3"><path d="M22 22h46v28H22zM56 34h46v28H56zM90 46h46v28H90z"/></g><path fill="#8b93a5" d="m106 52 14 8-14 8z"/>`),
};
