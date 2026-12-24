// What Garam can wear, and be handed. Everything here is painted: the pictures
// are in assets/art/garam, and tools/art/garam.py makes them.

import { LAYERS } from "./layers.js";

export const TOPS = Object.keys(LAYERS.tops);
/** What goes in the bag, or underneath. Anything for underneath is painted as the bag that it comes in, and never on Garam. */
export const THINGS = ["silk", "harness", "matching", "reds", "banana", "coffee", "tea", "kimbap", "shake", "umbrellas", "thunder", "candle", "feather", "cuffs", "dice", "chocolate", "book", "frog", "ring", "cabbage", "cup", "blanket", "horn", "puzzle", "rings",
  "lace", "vests", "ducks", "trunks", "ivory", "corset", "stockings", "squash", "bralette", "sports", "pyjamas", "garters", "duet", "velvet", "lavender", "parcel"];
/** Lipsticks: what each one does to the red that was painted. garam.py reads these. */
export const LIPS = {
  tint: "#b4343c",
  nude: "#a8665a",
  berry: "#8a2c56",
  brick: "#99452f",
  cherry: "#571a2a",
};
/** What goes on over the clothes, and is worn open. */
export const OVERS = Object.keys(LAYERS.overs || {});
export const isPainted = ({ id, slot, hues = [] }) => ({ top: TOPS, over: OVERS, bag: THINGS, under: THINGS, lips: Object.keys(LIPS) }[slot] || Object.keys(LAYERS.pieces)).includes(id) && hues.every((hue) => LAYERS.hues?.[id]?.includes(hue));

/** The colours that plain things can be turned to. An item says which in its `hues`. garam.py reads these. */
export const HUES = {
  coal: { name: "Coal", color: "#33343d" },
  cream: { name: "Cream", color: "#e9dfc9" },
  sky: { name: "Sky", color: "#8aa3b8" },
  navy: { name: "Navy", color: "#38466b" },
  moss: { name: "Moss", color: "#6d7450" },
  rose: { name: "Rose", color: "#c48a96" },
  plum: { name: "Plum", color: "#6d4560" },
  rust: { name: "Rust", color: "#95533a" },
};

/** Garam's haircuts, and the colours they come in: [base, dark, light]. garam.py reads these. */
export const CUTS = Object.keys(LAYERS.hair);
export const DYES = {
  own: ["#4b3630", "#251a18", "#a5836f"],
  black: ["#23222c", "#0f0f16", "#7483a4"],
  chestnut: ["#6b4030", "#3a2019", "#c99a74"],
  honey: ["#c9975a", "#80552c", "#f6dea6"],
  silver: ["#b4b6c2", "#73768a", "#fbfbff"],
  rose: ["#d58ba0", "#8d4c65", "#ffd9e1"],
  ink: ["#34487c", "#192546", "#92aade"],
  wine: ["#7b2b46", "#411226", "#d47f98"],
};
