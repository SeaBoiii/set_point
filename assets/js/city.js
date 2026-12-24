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
    && (!scene.event || list(scene.event.on).includes(state.scene))
    && (!scene.back || list(scene.back.after).some((before) => state.before?.[before]))
    && (!scene.when || scene.when.includes(part))
    && (scene.again || !state.seen[id])
    && passes(scene.if, state)).map(([id]) => id);
}

/** What's on, these two days: [{ id, at, when, name, note }]. It happens once, to whoever goes there in time. */
export const eventsOn = (story, state) => Object.entries(story.scenes)
  .filter(([id, scene]) => scene.event && list(scene.event.on).includes(state.home?.scene || state.scene) && !state.seen[id] && passes(scene.if, state))
  .map(([id, { at, when = "den", event }]) => ({ id, at: list(at)[0], when, ...event }));

/** Somebody you've met before these two days, who's back: what it says on the place where they are. */
export function familiar(story, state, at) {
  const id = possible(story, { ...state, at }).find((one) => story.scenes[one].back);
  return id ? story.scenes[id].back.name : null;
}

/**
 * Which one it is. `roll` is any whole number. `often` on a scene makes it likelier
 * than the rest. What's on comes before all of them, and then whoever's back.
 */
export function encounter(story, state, roll) {
  const could = possible(story, state);
  const first = could.find((id) => story.scenes[id].event) || could.find((id) => story.scenes[id].back);
  if (first) return first;
  const pot = could.flatMap((id) => Array(story.scenes[id].often || 1).fill(id));
  return pot.length ? pot[Math.abs(Math.floor(roll)) % pot.length] : null;
}

/* ------------------------------------------------------------------- wants */

// Every time there are days off, Saem asks for three things. They're in the
// story, under `city.wants`: { id, text, if, done, at, log }. `done` is a
// condition, and what it counts starts again at nothing when the days off do.

export const ASKED = 3;
/** What it pays for each, and for all of them. */
export const WORTH = { one: 8000, all: 20000 };
export const wantOf = (story, id) => story.city?.wants?.find((want) => want.id === id);

/** What to ask for this time: what hasn't been asked for lately, in an order that `seed` settles. */
export function asks(story, state, seed) {
  const before = [...state.asked.map(({ id }) => id), ...state.log.map(([, id]) => id)];
  const could = (story.city?.wants || []).filter((want) => passes(want.if, state));
  const mix = (id) => [...`${seed}${id}`].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const rank = ({ id }) => (before.includes(id) ? 2 : 0) + mix(id) / 2 ** 32;
  // Not two of a kind: `kind` is quick, long, both or people.
  const some = [];
  for (const want of [...could].sort((a, b) => rank(a) - rank(b))) if (some.length < ASKED && !some.some(({ kind }) => kind === want.kind)) some.push(want);
  return some.map(({ id }) => ({ id }));
}

/** Everything that's been counted since the days off began. */
const since = ({ tally, mark }) => Object.fromEntries(Object.entries(tally).map(([name, times]) => [name, times - (mark[name] || 0)]));
export const isMet = (want, state) => passes(want.done, { ...state, tally: since(state) });

/** Everything that a place has to offer somebody, for the checker. */
export const offers = (story, place) => [
  ...(story.wardrobe?.shops || []), ...(story.wardrobe?.jobs || []), ...(story.city?.acts || []),
].filter(({ at }) => list(at).includes(place));
