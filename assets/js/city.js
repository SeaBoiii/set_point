// The city: where there is to go on a day off, when it's open, and what might
// happen there. No DOM. The places themselves are in data/story.json, under `city`.
//
// A day has three parts, and going anywhere takes up one of them. Something
// usually happens when you get there: a scene with that place in its `at`.

import { passes } from "./conditions.js";

const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

export const PARTS = ["d", "e", "n"];
export const PART_NAMES = { d: "Daytime", e: "Evening", n: "Night" };
export const partOf = (clock) => PARTS[clock % PARTS.length];

export const placeOf = (story, id) => story.city?.places?.find((place) => place.id === id);
export const actOf = (story, id) => story.city?.acts?.find((act) => act.id === id);

export const openAt = ({ open = "den" }, part) => open.includes(part);

/** Whether a shop, a job or something to do is here, and at this time of day. */
export const allows = ({ at, when = "den" }, place, part) => list(at).includes(place.id) && when.includes(part);

/** The picture of a place, by the time of day. */
export const sightOf = ({ bg }, part) => (typeof bg === "string" ? bg : bg[part] || Object.values(bg)[0]);

export const shopsAt = (story, place, part) => (story.wardrobe?.shops || []).filter((shop) => allows(shop, place, part));

/**
 * How likely something is to come off, from 1 to 99. `odds` is a level that
 * helps ("t", "e", or "both" for the two together), or a plain number.
 */
export function chanceOf(odds, { t = 0, e = 0 } = {}) {
  if (typeof odds === "number") return odds;
  const level = { t, e, both: (t + e) / 2, low: 100 - Math.max(t, e) }[odds] ?? 50;
  return Math.round(18 + level * 0.74);
}

/** Every encounter that could happen now, where the reader is. */
export function possible(story, state) {
  const part = partOf(state.clock);
  return Object.entries(story.scenes).filter(([id, scene]) => scene.at
    && list(scene.at).includes(state.at)
    && (!scene.when || scene.when.includes(part))
    && (scene.again || !state.seen[id])
    && passes(scene.if, state)).map(([id]) => id);
}

/** Which one it is. `roll` is any whole number. `often` on a scene makes it likelier than the rest. */
export function encounter(story, state, roll) {
  const pot = possible(story, state).flatMap((id) => Array(story.scenes[id].often || 1).fill(id));
  return pot.length ? pot[Math.abs(Math.floor(roll)) % pot.length] : null;
}

/** Everything that a place has to offer somebody, for the checker. */
export const offers = (story, place) => [
  ...(story.wardrobe?.shops || []), ...(story.wardrobe?.jobs || []), ...(story.city?.acts || []),
].filter(({ at }) => list(at).includes(place));
