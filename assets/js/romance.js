// The people you can fall for. No DOM. Who they are, and what they say, is in
// data/story.json, under `romance`.
//
// Points are the `heart` meter, from 0 to 100, one for each of them. What you are
// to each other goes up a step at a time, and is kept in `ties`:
//
//   0 nothing yet   1 been out together   2 one night   3 more than one
//   4 official      5 married
//
// Everybody has a type, which is a condition on the levels: that's what gets the
// first night, and what makes it official. After that they've stopped looking.
// Everybody also likes to lead, or to follow, or to take turns. You can be
// official with as many of them as will have you. You can only marry one.

import { passes } from "./conditions.js";
import { partOf } from "./city.js";

export const TIES = ["Nothing yet", "Been out together", "One night", "More than one night", "Official", "Married"];
export const WAYS = { leads: "Likes to lead", follows: "Likes to be led", turns: "Likes taking turns" };
/** How you can talk to somebody: go first, let them, or neither. */
export const MOVES = ["lead", "follow", "talk"];
const PASSED = [{ t: 2 }, { e: 2 }, { t: 1, e: 1 }];

export const DATED = 1;
export const NIGHT = 2;
export const STEADY = 3;
export const OFFICIAL = 4;
export const MARRIED = 5;

export const partnerOf = (story, who) => story.romance?.people.find((person) => person.who === who);
export const dateOf = (story, id) => {
  for (const person of story.romance?.people || []) {
    const date = person.dates.find((one) => one.id === id);
    if (date) return { person, date };
  }
  return {};
};
export const heartOf = (state, who) => state.meters.heart?.[who] || 0;
export const tieOf = (state, who) => state.ties?.[who] || 0;
export const isKnown = (person, state) => passes(person.if, state);
export const isType = (person, state) => passes(person.type, state);
export const spouse = (state) => Object.keys(state.ties || {}).find((who) => state.ties[who] === MARRIED) || null;
export const partners = (state) => Object.keys(state.ties || {}).filter((who) => state.ties[who] >= OFFICIAL);

/** Whether a move is the one they were hoping for. */
export const suits = (person, state, move) => ({ leads: move === 1, follows: move === 0, turns: move !== 2 && state.turns?.[person.who] !== move }[person.way]);

/** What a talk is worth. It's more when you're their type, and more if you let them be how they are. */
export function talkWorth(person, state, move) {
  return (move === 2 ? 4 : suits(person, state, move) ? 7 : 2) + (isType(person, state) ? 2 : 0);
}
export const talkEffects = (move) => ({ level: PASSED[move] });

/** What's in the way of the next thing. `here` is whether you're with them, or can ring them. */
export function wants(story, state, person, step) {
  const { needs, rings } = story.romance;
  const points = heartOf(state, person.who);
  const tie = tieOf(state, person.who);
  const type = isType(person, state);
  const part = partOf(state.clock);
  const out = [];
  const short = (need) => { if (points < need) out.push({ why: "points", need, have: points }); };
  if (step === "date") short(needs.date);
  if (step === "night") {
    short(tie >= NIGHT && tie < STEADY ? needs.steady : needs.night);
    if (tie < DATED) out.push({ why: "date" });
    if (tie < OFFICIAL && !type) out.push({ why: "type" });
    if (part === "d") out.push({ why: "late" });
  }
  if (step === "official") {
    if (tie >= OFFICIAL) return [{ why: "done" }];
    short(needs.official);
    if (tie < DATED) out.push({ why: "date" });
    if (!type) out.push({ why: "type" });
  }
  if (step === "marry") {
    const already = spouse(state);
    if (already) return [{ why: already === person.who ? "done" : "married", who: already }];
    short(needs.marry);
    if (tie < OFFICIAL) out.push({ why: "official" });
    if (!state.owned[rings]) out.push({ why: "rings" });
  }
  return out;
}

/** What a night is worth: more for their type, for what's underneath, and for having brought an umbrella. */
export function nightWorth(story, person, state) {
  const { umbrella } = story.romance;
  return 8 + (isType(person, state) ? 3 : 0) + (state.worn.under && state.worn.under === person.fancies ? 3 : 0) + (state.owned[umbrella] ? 2 : 0);
}
export const dateWorth = (person, state) => 9 + (isType(person, state) ? 4 : 0);

/** How it turned out, for the last page: [{ who, tie, line }], best first. */
export function outcomes(story, state) {
  return (story.romance?.people || [])
    .map((person) => ({ who: person.who, tie: tieOf(state, person.who), line: person.after?.[tieOf(state, person.who)] }))
    .filter(({ line }) => line)
    .sort((a, b) => b.tie - a.tie);
}
