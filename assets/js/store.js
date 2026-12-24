// Everything the player keeps on the device: settings, saves, printouts found,
// which lines have been read, and which tips aren't needed any more. Works,
// without remembering, in private mode.

const KEY = "set-point/1";
export const SLOTS = 6;

export const DEFAULTS = {
  size: "m",
  speed: "normal",
  auto: "normal",
  effects: "after",
  timing: true,
  motion: "system",
  sound: false,
  volume: 0.6,
};

const blank = () => ({ settings: { ...DEFAULTS }, auto: null, slots: Array(SLOTS).fill(null), endings: {}, closet: { owned: [], hues: {} }, read: {}, tips: {} });

function open() {
  const empty = blank();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved) return empty;
    return {
      ...empty,
      ...saved,
      settings: { ...DEFAULTS, ...saved.settings },
      slots: empty.slots.map((_, i) => saved.slots?.[i] || null),
    };
  } catch {
    return empty;
  }
}

const data = open();
let timer = 0;

// The editor's preview plays without touching the reader's saves.
const preview = /[?&](scene|draft)\b/.test(location.search);

function write() {
  clearTimeout(timer);
  timer = 0;
  if (preview) return true;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

const later = () => {
  if (!timer) timer = setTimeout(write, 400);
};
addEventListener("pagehide", () => timer && write());

export const store = {
  get settings() { return data.settings; },
  set(name, value) { data.settings[name] = value; write(); },

  get autosave() { return data.auto; },
  setAutosave(save) { data.auto = save; later(); },

  get slots() { return data.slots; },
  setSlot(index, save) { data.slots[index] = save; return write(); },

  get endings() { return data.endings; },
  /** `print` is the reader's chart and body, to draw the printout from. */
  found(id, print) {
    const isNew = !data.endings[id];
    data.endings[id] = print;
    write();
    return isNew;
  },

  // Everything that's hung in the wardrobe at the end of a story, to start another one with.
  get closet() { return data.closet; },
  keep({ owned, hues }) {
    data.closet = { owned: [...new Set([...data.closet.owned, ...Object.keys(owned)])], hues: { ...data.closet.hues, ...hues } };
    write();
  },

  // Lines are read in order, so the furthest one is all we need per passage.
  isRead(passage, i) { return (data.read[passage] ?? -1) >= i; },
  markRead(passage, i) {
    if (this.isRead(passage, i)) return;
    data.read[passage] = i;
    later();
  },

  /** How many times a tip has done its job. */
  tip(id) { return data.tips[id] || 0; },
  tipped(id) { data.tips[id] = store.tip(id) + 1; later(); },

  reset() {
    Object.assign(data, blank());
    write();
  },
};
