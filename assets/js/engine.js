// The story engine. Pure logic, no DOM: the player, the editor, the tests and
// the checker in tools/ all run on this one file.
//
// A story is { characters, extras, meters, start, scenes }. A scene is
//   { label, title, place, bg, image, text, enter, skip, next, choices, free, ending }
// and its `text` is a small script with one beat per line. See README.md. A scene
// with an `at` is an encounter: it can happen when the reader goes there.
//
// The story names its own meters, and what each one measures:
//   { level: { t: 20, e: 20 }, bond: { taeo: 40 } }

import { passes } from "./conditions.js";
import { PARTS, WORTH, actOf, allows, asks, chanceOf, encounter, isMet, openAt, partOf, placeOf, sightOf, wantOf } from "./city.js";
import { DATED, MARRIED, NIGHT, OFFICIAL, STEADY, dateOf, dateWorth, heartOf, isKnown, nightWorth, partnerOf, talkEffects, talkWorth, tieOf, wants } from "./romance.js";
import { BAG, FIRST, SLOTS, barsTo, dressed, fits, itemOf, jobOf, liftOf, sells, shopOf, wage, won } from "./wardrobe.js";

export { conditionNames, parseCondition, passes } from "./conditions.js";

const CHANNELS = ["text", "voice"];

/** The reader's own person. Not in the cast list, but can stand on the stage. */
export const YOU = "you";

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

// -------------------------------------------------------------------- script

const LINE = /^([^:“"*@[\]()]{1,32}?)\s*(?:\((\w+)\)|\[(\w+)\])?:\s+(.+)$/u;

/** Turn a scene's text into a list of beats and stage directions. */
export function parseScript(text, story) {
  const cast = new Map();
  for (const c of story.characters || []) {
    cast.set(c.name.toLowerCase(), c);
    cast.set(c.id.toLowerCase(), c);
  }
  const extras = new Set([YOU, ...(story.extras || []).map((name) => name.toLowerCase())]);
  const beats = [];

  for (let line of String(text || "").replace(/\r/g, "").split("\n")) {
    line = line.trim();
    if (!line) continue;
    let condition;
    const guard = line.match(/^\[if ([^\]]+)\]\s*/);
    if (guard) {
      condition = guard[1].trim();
      line = line.slice(guard[0].length);
      if (!line) continue;
    }
    const add = (beat) => beats.push(condition ? { ...beat, if: condition } : beat);

    const direction = line.match(/^@(\w+)\s*(.*)$/);
    if (direction) {
      const [, name, rest] = direction;
      if (name === "bg") add({ kind: "bg", bg: rest.trim() });
      else if (name === "stage") add({ kind: "stage", stage: parseStage(rest) });
      else if (name === "log") add({ kind: "log", most: Number(rest) || 5 });
      else add({ kind: "unknown", text: line });
      continue;
    }

    const spoken = line.match(LINE);
    if (spoken) {
      const [, rawName, expression, channel, body] = spoken;
      const name = rawName.trim();
      const character = cast.get(name.toLowerCase());
      if (character || extras.has(name.toLowerCase()) || expression || channel) {
        add({
          kind: CHANNELS.includes(channel) ? channel : /[“"]/.test(body) ? "speech" : "action",
          name: character?.name || name,
          who: character?.id || (name.toLowerCase() === YOU ? YOU : null),
          ...(expression ? { expression } : {}),
          text: body,
        });
        continue;
      }
    }
    add({ kind: "narration", text: line });
  }
  return beats;
}

/** "you taeo:hurt nari.coat:soft" → [{ id, expression, outfit }] */
export function parseStage(source) {
  return source.split(/\s+/).filter(Boolean).map((part) => {
    const [actor, expression = "neutral"] = part.split(":");
    const [id, outfit = ""] = actor.split(".");
    return { id, expression, outfit };
  });
}

// ------------------------------------------------------------------- effects

/** The levels again, after something has gone on, come off or changed underneath. */
function level(state, trying = false) {
  if (!state.base) return state;
  const { t, e } = dressed(state.base, state.lift);
  // Every level the reader has been at, for the chart at the end. Trying things
  // on in front of a mirror counts once.
  const [, lastT, lastE] = state.trace.at(-1) || [];
  const past = trying && state.trying ? state.trace.slice(0, -1) : state.trace;
  const trace = t === lastT && e === lastE ? state.trace : [...past, [state.label, t, e]];
  return { ...state, meters: { ...state.meters, level: { t, e } }, trace, trying };
}

/** There's one haircut at a time, and one colour: hair_bob takes the place of hair_long. */
function onlyOne(flags, flag) {
  const kind = ["hair_", "dye_"].find((start) => flag.startsWith(start));
  return kind ? Object.fromEntries(Object.entries(flags).filter(([other]) => !other.startsWith(kind))) : flags;
}

/** The first cut and the first colour cost nothing. Nor does one that somebody else is paying for. */
export const isFree = ({ tally, flags }, verb) => !tally[`did.${verb}`] || Boolean(flags[`treat_${verb}`]);

const more = (counts, id, by = 1) => {
  const next = { ...counts, [id]: (counts[id] || 0) + by };
  if (next[id] <= 0) delete next[id];
  return next;
};
/** One more of something, or one more to put on. There's only ever one of each thing to wear. */
const keep = (state, story, id) => ({ ...state, owned: itemOf(story, id)?.slot === BAG ? more(state.owned, id) : { ...state.owned, [id]: 1 } });

/** What's on, and what was drunk or put to use since breakfast. */
function lifted(state, story) {
  const lift = liftOf(story, state.worn);
  for (const id of Object.keys(state.buffs)) {
    for (const level of ["t", "e"]) lift[level] += itemOf(story, id)?.use?.lift?.[level] || 0;
  }
  return { ...state, lift };
}

/**
 * What a change to a level comes to. The implant answers less, the more there is:
 * up to 30 it's all there, and by 100 there's hardly any. Going down is always
 * the whole of it. The body keeps the fractions, and the tubes show whole numbers.
 */
export const answer = (delta, now) => (delta > 0 && now > EASY ? delta * Math.max(LEAST, 1 - ((now - EASY) / (100 - EASY)) * (1 - LEAST)) : delta);
const EASY = 30;
const LEAST = 0.05;

/** `gets` goes into the wardrobe, or the bag. `gives` goes straight on. */
function applyEffects(state, { effects, set, pay, cost, gets, gives }, story) {
  let { meters, flags, base } = state;
  const now = meters.level;
  const changes = [];
  if (effects) {
    meters = { ...meters };
    for (const [meter, deltas] of Object.entries(effects)) {
      if (!meters[meter]) continue;
      const body = meter === "level" && base;
      const target = body ? (base = { ...base }) : (meters[meter] = { ...meters[meter] });
      for (const [id, delta] of Object.entries(deltas || {})) {
        if (!(id in target)) continue;
        target[id] = body ? Math.max(0, Math.min(100, Math.round((target[id] + answer(Number(delta || 0), target[id])) * 100) / 100)) : clamp(target[id] + Number(delta || 0));
        if (delta && !body) changes.push({ id, meter, delta: Number(delta) });
      }
    }
  }
  if (set?.length) {
    flags = { ...flags };
    for (const flag of set) {
      if (flag.startsWith("!")) delete flags[flag.slice(1)];
      else flags = { ...onlyOne(flags, flag), [flag]: 1 };
    }
  }
  state = { ...state, meters, flags, base };
  if (pay || cost) state.purse = Math.max(0, state.purse + (pay || 0) - (cost || 0));
  for (const id of [...(gets || []), ...(gives || [])]) state = keep(state, story, id);
  for (const id of gives || []) state = puton(state, story, id);
  const next = level(state);
  // What the tubes will show, and not what was asked for.
  if (base) {
    const moved = Object.keys(effects?.level || {}).map((id) => ({ id, meter: "level", delta: next.meters.level[id] - now[id] }));
    changes.unshift(...moved.filter(({ delta }) => delta));
  }
  return { state: next, changes };
}

function puton(state, story, id) {
  const item = itemOf(story, id);
  if (!item) return state;
  return lifted({ ...state, worn: { ...state.worn, [item.slot]: id } }, story);
}

function takeoff(state, story, slot) {
  const { [slot]: gone, ...rest } = state.worn;
  const worn = slot === "top" ? { ...rest, top: FIRST } : rest;
  return lifted({ ...state, worn }, story);
}

/** Everyone's in bed. Whatever was in the bottle wears off, and the post comes. */
function asleep(state, story) {
  if (Object.keys(state.buffs).length) state = level(lifted({ ...state, buffs: {} }, story), true);
  if (!state.post.length) return state;
  return state.post.reduce((next, id) => keep(next, story, id), { ...state, post: [], arrived: state.post });
}

/** Give Saem what it asked for, if they have. The last of the three pays best. */
function relieved(state, story) {
  const day = state.home?.scene || state.scene;
  if (!story.scenes[day]?.free) return state;
  let next = state;
  for (const { id, met } of state.asked) {
    const want = wantOf(story, id);
    if (met || !want || !isMet(want, state)) continue;
    const asked = next.asked.map((one) => (one.id === id ? { ...one, met: 1 } : one));
    const all = asked.every((one) => one.met);
    next = applyEffects({ ...next, asked, log: [...next.log, [state.label, id]], tally: more(next.tally, "relief"), glad: [...(next === state ? [] : next.glad), id] },
      { pay: WORTH.one + (all ? WORTH.all : 0), effects: { bond: { baek: 1 } } }, story).state;
  }
  return next;
}

/** Tick off anything on the list that's been done, and pay for it. */
function ticked(state, story) {
  state = relieved(state, story);
  let next = state;
  for (const { id, if: when, pay, gets } of story.city?.list || []) {
    if (next.done[id] || !passes(when, next)) continue;
    next = applyEffects({ ...next, done: { ...next.done, [id]: 1 }, fresh: [...(next === state ? [] : next.fresh), id] }, { pay, gets }, story).state;
  }
  return next;
}

/** Resolve script + state into the beats a reader will actually see. */
function perform(script, state, bg, stage, story) {
  const beats = [];
  for (const line of script) {
    if (!passes(line.if, state)) continue;
    if (line.kind === "bg") {
      bg = line.bg;
      continue;
    }
    if (line.kind === "stage") {
      stage = line.stage;
      continue;
    }
    if (line.kind === "unknown") continue;
    if (line.kind === "log") {
      // What Saem's heard them be glad about, on their days off.
      for (const [week, id] of state.log.slice(-line.most)) beats.push({ kind: "narration", text: `*${week}. ${story.city.wants.find((want) => want.id === id)?.log || id}*`, bg, stage });
      continue;
    }
    if (line.who && line.expression) {
      const known = stage.some((actor) => actor.id === line.who);
      stage = known
        ? stage.map((actor) => (actor.id === line.who ? { ...actor, expression: line.expression } : actor))
        : [...stage, { id: line.who, expression: line.expression, outfit: "" }];
    }
    beats.push({ ...line, bg, stage });
  }
  return { beats, bg, stage };
}

/**
 * The order that a scene's choices are shown in. The quick one isn't always
 * first, or there'd be nothing to read. It's always the same for the same scene,
 * and one that takes its time comes last. `ordered` leaves them as they're written,
 * except that one that's marked `last` is.
 */
export function lineUp(id, scene, choices) {
  const end = ({ last, pace }) => (last ? 2 : pace === "long" ? 1 : 0);
  if (scene.ordered) return [...choices].sort((a, b) => Number(Boolean(a.last)) - Number(Boolean(b.last)));
  let seed = [...id].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const mixed = [...choices];
  for (let at = mixed.length - 1; at > 0; at -= 1) {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 1) >>> 0;
    const other = (seed >>> 8) % (at + 1);
    [mixed[at], mixed[other]] = [mixed[other], mixed[at]];
  }
  return mixed.sort((a, b) => end(a) - end(b));
}

/** What became of everybody, for the last page: the first line that's true of each of them. [{ who, bg, name, text }] */
export const afterwards = (story, state) => (story.after || [])
  .filter((one) => passes(one.if, state))
  .map(({ who, bg, name, lines }) => ({ who, bg, name, text: lines.find((line) => passes(line.if, state))?.text }))
  .filter(({ text }) => text);

// ---------------------------------------------------------------------- game

const SAVED = ["scene", "pick", "i", "meters", "flags", "seen", "path", "trace", "base", "owned", "worn", "hues", "altered", "purse", "clock", "at", "busy", "home", "buffs", "shifts", "gave", "tally", "done", "post", "ties", "turns", "guest", "talked", "asked", "mark", "log", "brought"];

export class Game {
  constructor(story) {
    this.story = story;
    this.scripts = new Map();
    this.history = [];
    this.state = null;
  }

  static blank(story) {
    const meters = {};
    for (const [meter, values] of Object.entries(story.meters || {})) {
      meters[meter] = Object.fromEntries(Object.entries(values).map(([id, value]) => [id, clamp(value)]));
    }
    return {
      scene: null, label: "", pick: null, i: 0, meters, flags: {}, seen: {}, path: [], trace: [],
      // What's underneath the clothes, what they add to it, and what's in the wardrobe.
      base: meters.level ? { ...meters.level } : null, lift: { t: 0, e: 0 },
      owned: { [FIRST]: 1 }, worn: { top: FIRST }, hues: {}, altered: {}, purse: story.wardrobe?.purse || 0, shed: [],
      // The city: how much of the days off has gone, where the reader is, and what they've done there.
      // `home` is the day off to come back to, while something's happening.
      clock: 0, days: 0, at: null, busy: false, home: null, buffs: {}, shifts: {}, gave: {}, tally: {}, done: {}, fresh: [], post: [], arrived: [],
      // Who's come along, who's been talked to on this visit, and what they all are to you by now.
      guest: null, talked: {}, ties: {}, turns: {},
      // Everything that had been seen when these days off began. Nobody comes back the same day.
      before: {},
      // What Saem's asked for, what had been counted when it asked, everything it's been given, and what's new.
      asked: [], mark: {}, log: [], glad: [],
      // What came along from the last time through.
      brought: null,
    };
  }

  script(key, text) {
    if (!this.scripts.has(key)) this.scripts.set(key, parseScript(text, this.story));
    return this.scripts.get(key);
  }

  /**
   * `assume` starts as if things had happened already: { flags, meters: { level: { t: 80 } } }.
   * `brought` is a wardrobe from another time through: { owned: ["beret"], hues }.
   */
  start(sceneId = this.story.start, assume = {}) {
    const state = Game.blank(this.story);
    for (const flag of assume.flags || []) state.flags[flag] = 1;
    for (const [meter, values] of Object.entries(assume.meters || {})) {
      for (const [id, value] of Object.entries(values)) if (id in (state.meters[meter] || {})) state.meters[meter][id] = clamp(value);
    }
    const { t = 0, e = 0 } = state.meters.level || {};
    if (state.base) state.base = { t, e };
    state.trace = [[this.story.scenes[sceneId]?.label || "", t, e]];
    for (const id of assume.worn || []) {
      Object.assign(state, puton(state, this.story, id));
      state.owned[id] = 1;
    }
    if (assume.worn?.length) Object.assign(state, level(state, true));
    if (assume.brought) {
      const owned = assume.brought.owned.filter((id) => SLOTS[itemOf(this.story, id)?.slot]);
      state.brought = { owned, hues: assume.brought.hues || {} };
      state.owned = { ...Object.fromEntries(owned.map((id) => [id, 1])), ...state.owned };
      state.hues = { ...state.brought.hues };
    }
    this.history = [];
    // An encounter needs somewhere to happen, and a day off to go back to: the first there is.
    const { at = this.story.scenes[sceneId]?.with && "home", when } = this.story.scenes[sceneId] || {};
    const hub = at && Object.keys(this.story.scenes).find((id) => this.story.scenes[id].free);
    if (!hub) {
      this.state = this.#enter(state, sceneId);
      return this;
    }
    const day = { scene: hub, play: this.#enter(state, hub).play, at: list(at)[0] };
    const clock = Math.max(0, PARTS.indexOf((when || "d")[0]));
    this.state = { ...this.#enter({ ...state, at: day.at, clock }, sceneId), at: day.at, clock, days: this.story.scenes[hub].free, home: day };
    return this;
  }

  get scene() {
    return this.story.scenes[this.state.scene];
  }

  // Go to a scene, following skips and scenes with nothing in them.
  #enter(state, id) {
    const here = placeOf(this.story, state.at);
    state = { ...state, shed: [], home: null, at: null, busy: false, guest: null, talked: {} };
    for (let hops = 0; hops < 50; hops += 1) {
      const scene = this.story.scenes[id];
      if (!scene) throw new Error(`There's no scene called “${id}”`);
      const skip = list(scene.skip).find((jump) => passes(jump.if, state));
      if (skip) {
        state = { ...state, seen: { ...state.seen, [id]: 1 } };
        id = skip.to;
        continue;
      }
      // A new chapter is a new body. What won't do up any more comes off.
      if (state.label && state.label !== scene.label) {
        for (const [slot, worn] of Object.entries(state.worn)) {
          if (fits(this.story, state, worn)) continue;
          state = takeoff(state, this.story, slot);
          state.shed = [...state.shed, worn];
        }
      }
      state = level({ ...state, label: scene.label });
      if (scene.free) {
        state = { ...state, days: scene.free, clock: 0, shifts: {}, gave: {}, before: state.seen, mark: state.tally, glad: [] };
        state.asked = asks(this.story, state, `${id}${state.path.map(([, index]) => index).join("")}`);
      }
      for (const entry of list(scene.enter)) {
        if (passes(entry.if, state)) state = applyEffects(state, entry, this.story).state;
      }
      const play = perform(this.script(id, scene.text), state, scene.bg || (here && scene.at ? sightOf(here, partOf(state.clock)) : ""), [], this.story);
      // A day off ends in front of the map, with nothing left to read.
      if (scene.free && this.story.city) play.beats.push({ kind: "city", text: "", bg: "map", stage: [] });
      state = { ...state, scene: id, pick: null, i: play.beats.length ? 0 : -1, play };
      const exit = this.#exit(state);
      if (play.beats.length || !exit.to) return state;
      state = { ...state, seen: { ...state.seen, [id]: 1 } };
      id = exit.to;
    }
    throw new Error(`Scenes keep jumping to one another around “${id}”`);
  }

  // What comes after the last beat of this passage.
  #exit(state) {
    const scene = this.story.scenes[state.scene];
    if (state.pick !== null) {
      const { next } = scene.choices[state.pick];
      return next || !state.home ? { to: next } : { home: true };
    }
    const jumps = typeof scene.next === "string" ? [{ to: scene.next }] : list(scene.next);
    const jump = jumps.find((candidate) => passes(candidate.if, state));
    if (jump) return { to: jump.to };
    const choices = (scene.choices || [])
      .map((choice, index) => ({ ...choice, index }))
      .filter((choice) => passes(choice.if, state))
      // What stands in the way of it, and how likely it is to come off.
      .map((choice) => ({ ...choice, bars: barsTo(choice.needs, state.meters.level || {}), dear: (choice.cost || 0) > state.purse, chance: choice.odds ? chanceOf(choice.odds, state.meters.level) : null }));
    return choices.length ? { choices } : state.home ? { home: true } : { end: true };
  }

  // It's over, and the reader's still standing wherever it happened.
  #home(state) {
    const { scene, play, at, guest = null, wake } = state.home;
    const back = { ...state, scene, play, at, guest, busy: Boolean(guest), i: play.beats.length - 1, pick: null, home: null, seen: { ...state.seen, [state.scene]: 1 } };
    return wake ? this.#morning(back) : back;
  }

  /** The night's over, wherever it was spent. */
  #morning(state) {
    return asleep({ ...state, at: null, guest: null, busy: false, talked: {}, clock: (Math.floor(state.clock / PARTS.length) + 1) * PARTS.length }, this.story);
  }

  /** Read a scene that happens on a day off, and come back to it afterwards. */
  #aside(state, id, home) {
    const { clock, days, shifts, gave, label } = state;
    const inside = this.#enter({ ...state, label: this.story.scenes[id].label }, id);
    // Whatever it's done to the levels goes on the chart in the week that it happened.
    const trace = inside.trace.map((point, at) => (at < state.trace.length ? point : [label, ...point.slice(1)]));
    return { ...inside, label, trace, clock, days, shifts, gave, home: { scene: state.scene, play: state.play, ...home } };
  }

  #push(next) {
    this.history.push(this.state);
    this.state = ticked(next, this.story);
  }

  /**
   * What to show now: { scene, beat, bg, stage, choices?, free?, end? }
   * On a day off, `free` is { at, place, part, day, left }.
   */
  get view() {
    const { state } = this;
    const last = state.i >= state.play.beats.length - 1;
    const beat = state.play.beats[state.i] || null;
    const exit = last ? this.#exit(state) : {};
    const free = last && state.pick === null && this.scene.free ? this.#day(state) : null;
    let { bg, stage } = beat || state.play;
    if (free?.place) {
      bg = sightOf(free.place, free.part);
      stage = [{ id: YOU, expression: "neutral", outfit: "" }, ...this.about.slice(0, 2).map(({ who, expression = "neutral" }) => ({ id: who, expression, outfit: "" }))];
    }
    return {
      id: state.scene,
      scene: this.scene,
      beat,
      bg,
      stage,
      choices: exit.choices || null,
      free,
      end: Boolean(exit.end),
      after: exit.choices ? { bg: state.play.bg, stage: state.play.stage } : null,
    };
  }

  #day({ at, clock, days }) {
    const part = partOf(clock);
    return { at, place: placeOf(this.story, at), part, day: Math.floor(clock / PARTS.length), left: Math.max(0, days * PARTS.length - clock) };
  }

  /** Move on one beat. False when a choice, or the end, is in the way. */
  advance() {
    const { state } = this;
    if (state.i < state.play.beats.length - 1) {
      this.#push({ ...state, i: state.i + 1 });
      return true;
    }
    const exit = this.#exit(state);
    if (exit.home) {
      this.#push(this.#home(state));
      return true;
    }
    if (!exit.to) return false;
    const left = asleep({ ...state, seen: { ...state.seen, [state.scene]: 1 } }, this.story);
    this.#push(this.#enter(left, exit.to));
    return true;
  }

  /**
   * Take a choice by its index in the scene. Returns the meter changes, or null
   * if it's out of reach. `roll`, from 0 to 99, settles a choice that has odds:
   * under the chance, it comes off. Otherwise its `miss` happens in its place.
   */
  choose(index, roll = 0) {
    const { state } = this;
    const choice = this.#exit(state).choices?.find((candidate) => candidate.index === index);
    if (!choice || choice.bars.length || choice.dear) return null;
    const missed = choice.chance !== null && roll >= choice.chance;
    const { cost, next: to } = choice;
    const outcome = missed ? { ...choice.miss, cost } : choice;
    const applied = applyEffects(state, outcome, this.story);
    const next = { ...applied.state, path: [...state.path, choice.chance === null ? [state.scene, index] : [state.scene, index, roll]], tally: choice.chance === null ? applied.state.tally : more(applied.state.tally, "dared") };
    const reply = this.script(`${state.scene}#${index}${missed ? "!" : ""}`, outcome.reply);
    const play = perform(reply, next, state.play.bg, state.play.stage, this.story);
    if (play.beats.length) {
      this.#push({ ...next, pick: index, i: 0, play });
    } else {
      const left = { ...next, seen: { ...next.seen, [state.scene]: 1 } };
      this.#push(to || !state.home ? this.#enter(left, to) : this.#home(left));
    }
    return Object.assign(applied.changes, { missed, chance: choice.chance });
  }

  /**
   * Something the reader does between the lines.
   *
   *   do("wear", "pearls")    do("off", "neck")          anywhere
   *   do("hue", "knit", "moss")                          anywhere, for things that come in colours
   *   do("go", "park", 512)   do("leave")                on a day off. The number picks who's there.
   *   do("use", "candle")                                on a day off, till bedtime
   *   do("buy", "pearls")     do("knock", "musoe")       at a shop. Knocking is what you do at a shut one.
   *   do("order", "pearls")                              from home. It comes in the night.
   *   do("work", "stops", 3)  do("act", "dance", 7)      at a place, once a visit. The number is how well.
   *   do("give", "candle")    do("alter", "pearls")
   *   do("hair", "long")      do("dye", "rose")          at the follicle bar. The very first is free, and anywhere.
   *   do("talk", "nari", 1)                              0 to lead, 1 to let them, 2 for neither
   *   do("date", "pattern")   do("night", "nari")        with somebody, or from the map, by ringing them
   *   do("official", "nari")  do("marry", "nari")        do("end", "nari")
   *
   * Going somewhere and leaving are steps, so Back undoes them. The rest isn't:
   * Back passes over it, and only undoes it by leaving the place that it was done
   * in. Returns { changes, text }, or null if it can't be done.
   */
  do(verb, id = null, n = 2) {
    const done = this.#deed(verb, id, n);
    if (!done) return null;
    const { state } = this;
    const { scene, pick, i, path, play, clock, at: here } = state;
    const next = { ...done.state, path: [...path, ["@", verb, id, n, scene, pick, i]] };
    if (done.step) {
      this.#push(next);
      return done;
    }
    this.state = ticked(next, this.story);
    // The lines before this one, in the same place, are read in the new clothes.
    for (let at = this.history.length - 1; at >= 0; at -= 1) {
      const past = this.history[at];
      if (past.play !== play || past.clock !== clock || past.at !== here) break;
      this.history[at] = { ...this.state, i: past.i };
    }
    return done;
  }

  #deed(verb, id, n) {
    const { story, state } = this;
    const { wardrobe, city } = story;
    if (!wardrobe) return null;
    const item = itemOf(story, id);
    const wear = (from) => level(puton(from, story, id), true);
    if (verb === "wear") return item && SLOTS[item.slot] && state.owned[id] && fits(story, state, id) ? { state: wear(state), text: `Puts on: ${item.name}` } : null;
    if (verb === "off") return Object.hasOwn(SLOTS, id) && state.worn[id] ? { state: level(takeoff(state, story, id), true), text: `Takes off: ${itemOf(story, state.worn[id])?.name}` } : null;

    // Plain things come in any colour, and change when they're told. It doesn't move the levels.
    if (verb === "hue") {
      if (!state.owned[id] || (n !== "own" && !item?.hues?.includes(n)) || (state.hues[id] || "own") === n) return null;
      const { [id]: was, ...hues } = state.hues;
      return { state: { ...state, hues: n === "own" ? hues : { ...hues, [id]: n } }, text: `Changes the colour: ${item.name}` };
    }

    const { free } = this.view;
    if (verb === "hair" || verb === "dye") return this.#hair(verb, id, free);
    if (!free || !city) return null;
    const { place, part, left } = free;
    const tally = (from, ...names) => names.reduce((counts, name) => more(counts, name), from.tally);

    if (verb === "go") {
      const to = placeOf(story, id);
      if (place || !left || !to || !openAt(to, part) || !passes(to.if, state) || barsTo(to.door, state.meters.level).length) return null;
      const met = encounter(story, { ...state, at: id }, n);
      const there = { ...state, at: id, busy: false, guest: null, talked: {}, tally: tally(state, `been.${id}`, ...(met ? ["met"] : [])) };
      if (!met) return { step: true, state: there, text: `Goes to: ${to.name}` };
      return { step: true, met, state: this.#aside(there, met, { at: id }), text: `Goes to: ${to.name}` };
    }
    if (["talk", "date", "night", "official", "marry", "end"].includes(verb)) return this.#romance(verb, id, n, free);
    if (verb === "use") {
      if (!item?.use || !state.owned[id] || state.buffs[id]) return null;
      const used = item.keeps ? state : { ...state, owned: more(state.owned, id, -1) };
      return { state: level(lifted({ ...used, buffs: { ...state.buffs, [id]: 1 } }, story), true), line: item.use.line, text: `Uses: ${item.name}` };
    }
    if (!place) return null;

    if (verb === "leave") {
      const clock = state.clock + 1;
      const next = { ...state, at: null, busy: false, guest: null, talked: {}, clock };
      return { step: true, state: clock % PARTS.length ? next : asleep(next, story), text: `Leaves: ${place.name}` };
    }
    if (verb === "knock") {
      const shop = shopOf(story, id);
      return shop && allows(shop, place, part) && !this.open(shop) ? { state: { ...state, tally: tally(state, "turned") }, line: shop.shut, text: `Is turned away: ${shop.name}` } : null;
    }
    if (verb === "buy") {
      const shop = shopOf(story, item?.shop);
      const once = item?.slot !== BAG && state.owned[id];
      if (!shop || shop.post || once || state.purse < item.price || !allows(shop, place, part) || !this.open(shop)) return null;
      const bought = keep({ ...state, purse: state.purse - item.price, tally: tally(state, `from.${shop.id}`) }, story, id);
      return { state: item.slot !== BAG && fits(story, state, id) ? wear(bought) : bought, text: `Buys: ${item.name}, ${won(item.price)}` };
    }
    if (verb === "order") {
      const shop = wardrobe.shops.find((one) => one.post && sells(one, item) && allows(one, place, part));
      const price = (item?.price || 0) + (shop?.fee || 0);
      if (!shop || state.purse < price || (item.slot !== BAG && state.owned[id]) || state.post.includes(id)) return null;
      return { state: { ...state, purse: state.purse - price, post: [...state.post, id], tally: tally(state, `from.${shop.id}`) }, text: `Orders: ${item.name}, ${won(price)}` };
    }
    if (verb === "alter") {
      const { tailor } = wardrobe;
      if (tailor.at !== place.id || !item?.needs || !state.owned[id] || state.altered[id] || state.purse < tailor.fee) return null;
      return { state: { ...state, purse: state.purse - tailor.fee, altered: { ...state.altered, [id]: 1 } }, text: `Has it let out: ${item.name}` };
    }
    if (verb === "give") {
      const { who } = this.about.find(({ who: one }) => item?.gift?.[one] && !state.gave[one]) || {};
      const present = item?.gift?.[who];
      if (!present || !state.owned[id] || state.gave[who] || Object.values(state.worn).includes(id)) return null;
      const applied = applyEffects({ ...state, owned: more(state.owned, id, -1), gave: { ...state.gave, [who]: 1 }, tally: tally(state, "gifts") }, { effects: { bond: { [who]: present.bond || 1 }, heart: { [who]: 5 } }, set: present.set }, story);
      return { ...applied, line: present.line, who, text: `Gives: ${item.name}` };
    }
    if (verb === "work") {
      const job = jobOf(story, id);
      if (!job || state.busy || state.shifts[id] || !allows(job, place, part) || !passes(job.if, state) || barsTo(job.needs, state.meters.level).length) return null;
      const pay = wage(job, n);
      const applied = applyEffects(state, { ...job, pay }, story);
      const worked = state.tally[`did.${id}`] || 0;
      return { changes: applied.changes, pay, line: job.lines[worked % job.lines.length], text: `Works: ${job.name}, ${won(pay)}`,
        state: { ...applied.state, busy: true, shifts: { ...state.shifts, [id]: 1 }, tally: tally(state, "worked", `did.${id}`) } };
    }
    if (verb === "act") {
      const act = actOf(story, id);
      if (!act || (state.busy && !act.quick) || (act.once && state.tally[`did.${id}`]) || state.purse < (act.cost || 0) || !allows(act, place, part) || !passes(act.if, state) || barsTo(act.needs, state.meters.level).length) return null;
      const grade = act.grades?.filter(({ at }) => n >= at).at(-1);
      const wanted = (grade?.prizes || []).filter((prize) => !state.owned[prize]);
      const times = state.tally[`did.${id}`] || 0;
      const prizes = wanted.length ? wanted : grade?.prizes || [];
      const got = prizes[times % prizes.length] || null;
      const applied = applyEffects(state, { effects: grade?.effects || act.effects, set: grade?.set || act.set, cost: act.cost, gets: got ? [got] : [] }, story);
      const lines = grade?.lines || act.lines;
      return { changes: applied.changes, line: lines[times % lines.length], got, text: `${act.name}`,
        state: { ...applied.state, busy: state.busy || !act.quick, tally: tally(state, `did.${id}`, ...(act.screen === "read" ? ["looked"] : []), ...(grade?.counts ? [grade.counts] : [])) } };
    }
    return null;
  }

  // A cut, or a colour. It doesn't move the levels: hair is hair.
  #hair(verb, id, free) {
    const { state, story: { wardrobe: { hair } } } = this;
    const [list, kind] = verb === "hair" ? [hair.cuts, "hair_"] : [hair.dyes, "dye_"];
    if (!Object.hasOwn(list || {}, id) || state.flags[kind + id]) return null;
    const gratis = isFree(state, verb);
    const there = free && hair.at === free.place?.id && passes(hair.if, state);
    if (!gratis && (!there || state.purse < hair.fee)) return null;
    const flags = { ...onlyOne(state.flags, kind), [kind + id]: 1 };
    delete flags[`treat_${verb}`];
    return { state: { ...state, flags, purse: state.purse - (gratis ? 0 : hair.fee), tally: more(state.tally, `did.${verb}`) }, text: `Hair: ${list[id]}` };
  }

  // Somebody you're seeing. romance.js has the rules, and what everything's worth.
  #romance(verb, id, n, { place, part, left }) {
    const { story, state } = this;
    const { person = partnerOf(story, id), date } = verb === "date" ? dateOf(story, id) : {};
    if (!person || !isKnown(person, state)) return null;
    const { who, scenes = {} } = person;
    const { name } = story.characters.find((c) => c.id === who);
    const here = this.about.some((one) => one.who === who);
    const tie = tieOf(state, who);
    const earn = (from, points, effects) => applyEffects(from, { effects: { ...effects, heart: { [who]: points } } }, story);
    const count = (...names) => names.reduce((counts, one) => more(counts, one), state.tally);
    const pick = (lines, times) => lines[times % lines.length];

    if (verb === "talk") {
      const lines = [person.talk.lead, person.talk.follow, person.talk.talk][n];
      if (!here || !lines || state.talked[who]) return null;
      const times = state.tally[`did.talk_${who}`] || 0;
      const applied = earn({ ...state, talked: { ...state.talked, [who]: 1 }, turns: n === 2 ? state.turns : { ...state.turns, [who]: n }, tally: count(`did.talk_${who}`) }, talkWorth(person, state, n), talkEffects(n));
      return { ...applied, line: pick(lines, times), who, text: `Talks to: ${name}` };
    }
    if (verb === "end") {
      if (tie < DATED || tie === MARRIED || (!here && place)) return null;
      return { state: { ...state, ties: { ...state.ties, [who]: 0 }, meters: { ...state.meters, heart: { ...state.meters.heart, [who]: Math.min(5, heartOf(state, who)) } } }, line: person.over, who, text: `Calls it off: ${name}` };
    }
    // From here on it's an outing. Either they're here, or you ring them from the map.
    if (!left || (place && !here) || wants(story, state, person, verb).length) return null;
    const rung = { ...state, talked: {} };
    if (verb === "date") {
      const to = placeOf(story, date.at);
      if ((place && state.busy) || state.purse < (date.cost || 0) || (date.when && !date.when.includes(part)) || !openAt(to, part)) return null;
      const times = state.tally[`did.${id}`] || 0;
      const applied = earn({ ...rung, at: date.at, guest: who, busy: true, purse: state.purse - (date.cost || 0), ties: { ...state.ties, [who]: Math.max(tie, DATED) }, tally: count("dates", `did.${id}`) }, dateWorth(person, state), date.effects || { level: { t: 1, e: 1 } });
      const text = `Goes out with ${name}: ${date.name}`;
      if (date.scene && !state.seen[date.scene]) return { ...applied, step: true, text, state: this.#aside(applied.state, date.scene, { at: date.at, guest: who }) };
      return { ...applied, step: true, line: pick(date.lines, times), who, text };
    }
    if (verb === "night") {
      const times = state.tally[`did.night_${who}`] || 0;
      const next = Math.max(tie, times && heartOf(state, who) >= story.romance.needs.steady ? STEADY : NIGHT);
      const { umbrella } = story.romance;
      const applied = earn({ ...rung, at: "home", guest: who, owned: state.owned[umbrella] ? more(state.owned, umbrella, -1) : state.owned, ties: { ...state.ties, [who]: next }, tally: count("nights", `did.night_${who}`) }, nightWorth(story, person, state), { level: { t: 2, e: 2 } });
      const text = `Spends the night with ${name}`;
      if (scenes.night && !times) return { ...applied, step: true, dark: true, text, state: this.#aside(applied.state, scenes.night, { at: null, wake: true }) };
      return { ...applied, step: true, dark: true, line: pick(person.nights, times - 1), who, text, state: this.#morning(applied.state) };
    }
    const wed = verb === "marry";
    const { rings } = story.romance;
    const applied = earn({ ...rung, at: place?.id || "home", ties: { ...state.ties, [who]: wed ? MARRIED : OFFICIAL }, owned: wed ? more(state.owned, rings, -1) : state.owned, tally: count(wed ? "weddings" : "officials") }, wed ? 12 : 8, { level: { t: 2, e: 2 } });
    return { ...applied, step: true, text: wed ? `Marries ${name}` : `Makes it official with ${name}`, state: this.#aside(applied.state, scenes[verb], { at: place?.id || null, guest: place ? who : null, wake: wed }) };
  }

  /** Everybody who's about, where the reader is, and whoever they've brought: [{ who, expression }] */
  get about() {
    const { state } = this;
    const { who = [] } = placeOf(this.story, state.at) || {};
    const around = who.filter(({ who: one, when, if: only }) => one !== state.guest && (!when || when.includes(partOf(state.clock))) && passes(only, state));
    return state.guest ? [{ who: state.guest, expression: "warm" }, ...around] : around;
  }

  /** Whether a shop will have you, as you are now. */
  open(shop) {
    return passes(shop.if, this.state) && !barsTo(shop.door, this.state.meters.level).length;
  }

  back() {
    if (!this.history.length) return false;
    this.state = this.history.pop();
    return true;
  }

  /** Everything read so far, for the log. */
  transcript() {
    const lines = [];
    let scene = null;
    const states = [...this.history, this.state];
    states.forEach((state, at) => {
      if (state.scene !== scene) {
        scene = state.scene;
        const { label, title, place } = this.story.scenes[scene];
        lines.push({ kind: "scene", label, title, place, at });
      }
      const beat = state.play.beats[state.i];
      if (beat?.text && !(at && states[at - 1].play === state.play && states[at - 1].i === state.i)) lines.push({ ...beat, at });
      const next = states[at + 1];
      for (const [id, index] of next ? next.path.slice(state.path.length) : []) {
        if (id !== "@") lines.push({ kind: "choice", text: this.story.scenes[id].choices[index].text, at });
      }
    });
    return lines;
  }

  /** Jump back to a line of the transcript. */
  rewind(at) {
    if (at < 0 || at >= this.history.length) return false;
    this.state = this.history[at];
    this.history.length = at;
    return true;
  }

  save() {
    const { home, ...kept } = Object.fromEntries(SAVED.map((key) => [key, this.state[key]]));
    return { ...kept, home: home && { scene: home.scene, at: home.at, guest: home.guest, wake: home.wake } };
  }

  /**
   * Restore a save. The route is replayed from the start, which brings back the
   * log and the Back button. If the story has been edited since, and the replay
   * no longer matches, the saved numbers are used as they are.
   */
  load(save) {
    if (!save?.scene || !this.story.scenes[save.scene]) return false;
    // Something might go on another part of the body than it did when this was saved.
    save = { ...save, worn: Object.fromEntries(Object.entries(save.worn || {}).map(([slot, id]) => [itemOf(this.story, id)?.slot || slot, id])), hues: save.hues || {} };
    const route = [...(save.path || [])];
    try {
      this.start(undefined, { brought: save.brought });
      for (let steps = 0; steps < 20000; steps += 1) {
        const { state } = this;
        const [mark, verb, id, n, ...at] = route[0] || [];
        // Where the next thing happened, if it's in this passage: a deed, or the save itself.
        const [scene, pick, i] = mark === "@" ? at : route.length ? [] : [save.scene, save.pick, save.i];
        if (scene === state.scene && pick === state.pick && i < state.i) {
          this.back();
          continue;
        }
        if (mark === "@" && scene === state.scene && pick === state.pick && i === state.i) {
          route.shift();
          if (!this.do(verb, id, n)) break;
          continue;
        }
        const here = state.scene === save.scene && state.pick === save.pick && state.i === save.i;
        if (here && !route.length) {
          const sum = ({ meters, worn, purse }) => JSON.stringify([meters, Object.entries(worn).sort(), purse]);
          if (sum(state) === sum(save)) return true;
          break;
        }
        const { choices } = this.view;
        if (choices) {
          const step = route.shift();
          if (!step || step[0] !== state.scene || this.choose(step[1], step[2]) === null) break;
        } else if (!this.advance()) break;
      }
    } catch {
      // Fall through to the snapshot.
    }
    return this.#restore(save);
  }

  #restore(save) {
    try {
      const blank = Game.blank(this.story);
      const meters = {};
      for (const meter of Object.keys(blank.meters)) meters[meter] = { ...blank.meters[meter], ...save.meters?.[meter] };
      const trace = [...(save.trace || [])];
      const state = { ...blank, meters, flags: { ...save.flags }, seen: { ...save.seen }, trace };
      for (const key of ["base", "owned", "worn", "hues", "altered", "buffs", "tally", "done", "ties", "turns", "mark"]) if (save[key]) state[key] = { ...save[key] };
      for (const key of ["asked", "log"]) if (save[key]) state[key] = [...save[key]];
      state.brought = save.brought || null;
      const purse = save.purse ?? state.purse;
      state.post = [...(save.post || [])];
      this.history = [];
      // If something was happening on a day off, come back to where it happened.
      this.state = this.#enter({ ...lifted(state, this.story), purse }, save.home?.scene || save.scene);
      Object.assign(this.state, { meters, trace, base: state.base, purse });
      if (this.scene.free && (save.home || save.clock || save.at || save.i >= this.state.play.beats.length - 1)) {
        const { play } = this.state;
        Object.assign(this.state, { i: play.beats.length - 1, clock: save.clock || 0, at: save.home?.at || save.at || null, guest: save.home?.guest || save.guest || null, busy: Boolean(save.busy), shifts: { ...save.shifts }, gave: { ...save.gave }, talked: { ...save.talked } });
        for (const key of ["asked", "mark"]) if (save[key]) this.state[key] = save[key];
        if (save.home?.wake) this.state = this.#morning(this.state);
      }
      return true;
    } catch {
      return false;
    }
  }
}

// --------------------------------------------------------------------- graph

/** Every way out of a scene: [{ to, via, label }] */
export function exits(scene) {
  const jumps = typeof scene.next === "string" ? [{ to: scene.next }] : list(scene.next);
  return [
    ...list(scene.skip).map((jump) => ({ to: jump.to, via: "skip", label: jump.if || "" })),
    ...jumps.map((jump) => ({ to: jump.to, via: "next", label: jump.if || "" })),
    ...(scene.choices || []).map((choice, index) => ({ to: choice.next, via: "choice", index, label: choice.text })),
  ];
}
