// What Garam can wear, and be handed. Everything here is painted: the pictures
// are in assets/art/garam, and tools/art/garam.py makes them.

import { LAYERS } from "./layers.js";

export const TOPS = Object.keys(LAYERS.tops);
/** What goes in the bag, or underneath. Anything for underneath is painted as the bag that it comes in, and never on Garam. */
export const THINGS = ["silk", "harness", "matching", "reds", "banana", "coffee", "tea", "kimbap", "shake", "umbrellas", "thunder", "candle", "feather", "cuffs", "dice", "chocolate", "book", "frog", "ring", "cabbage", "cup", "blanket", "horn", "puzzle", "rings"];
/** Lipstick is part of the face, so it isn't in LAYERS. */
export const isPainted = ({ id, slot }) => (slot === "top" ? TOPS.includes(id) : slot === "bag" || slot === "under" ? THINGS.includes(id) : id === "tint" || Object.hasOwn(LAYERS.pieces, id));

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
