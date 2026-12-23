// The story engine. Pure logic, no DOM: the player, the editor, the tests and
// the checker in tools/ all run on this one file.
//
// A story is { characters, extras, meters, start, scenes }. A scene is
//   { label, title, place, bg, image, text, enter, skip, next, choices, free, ending }
// and its `text` is a small script with one beat per line. See README.md.
//
// The story names its own meters, and what each one measures:
//   { level: { t: 20, e: 20 }, bond: { taeo: 40 } }

import { cornerOf } from "./body.js";
import { FIRST, SLOTS, barsTo, dressed, fits, itemOf, jobOf, liftOf, shopOf, wage, won } from "./wardrobe.js";

const CHANNELS = ["text", "voice"];

/** The reader's own person. Not in the cast list, but can stand on the stage. */
export const YOU = "you";

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

// ---------------------------------------------------------------- conditions
// flag   !flag   seen.scene   level.t >= 60   level.t > level.e   corner.both
// worn.pearls   purse >= 50000
// a & (b | !c)

const TOKEN = /\s*(?:(>=|<=|==|!=|[<>&|!()])|(-?\d+(?:\.\d+)?)|([A-Za-z_][\w.-]*))/y;
const conditionCache = new Map();

function tokenize(source) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  const text = source.trimEnd();
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match) throw new Error(`Can't read “${text.slice(at).trim()}”`);
    const [, op, number, name] = match;
    tokens.push(op ? { op } : number ? { number: Number(number) } : { name });
  }
  return tokens;
}

/** Parse a condition into a tree. Throws an Error with a readable message. */
export function parseCondition(source) {
  if (conditionCache.has(source)) return conditionCache.get(source);
  const tokens = tokenize(source);
  let at = 0;
  const accept = (op) => tokens[at]?.op === op && ++at;
  const chain = (op, next) => {
    const parts = [next()];
    while (accept(op)) parts.push(next());
    return parts.length === 1 ? parts[0] : { kind: op === "&" ? "all" : "any", parts };
  };
  const either = () => chain("|", both);
  const both = () => chain("&", unary);
  const unary = () => {
    if (accept("!")) return { kind: "not", part: unary() };
    if (accept("(")) {
      const inner = either();
      if (!accept(")")) throw new Error("A bracket isn't closed");
      return inner;
    }
    const left = operand();
    const op = tokens[at]?.op;
    if (["<", ">", "<=", ">=", "==", "!="].includes(op)) {
      at += 1;
      return { kind: "compare", op, left, right: operand() };
    }
    return { kind: "truthy", value: left };
  };
  const operand = () => {
    const token = tokens[at++];
    if (!token || token.op) throw new Error("Something is missing from this condition");
    return token;
  };
  if (!tokens.length) throw new Error("This condition is empty");
  const tree = either();
  if (at < tokens.length) throw new Error(`Didn't expect “${Object.values(tokens[at])[0]}” here`);
  conditionCache.set(source, tree);
  return tree;
}

/** Every flag, scene and meter name that a condition mentions. */
export function conditionNames(source) {
  const names = [];
  const visit = (node) => {
    if (node.parts) node.parts.forEach(visit);
    if (node.part) visit(node.part);
    for (const side of [node.value, node.left, node.right]) if (side?.name) names.push(side.name);
  };
  visit(parseCondition(source));
  return names;
}

function lookup(token, state) {
  if ("number" in token) return token.number;
  const [head, ...rest] = token.name.split(".");
  const key = rest.join(".");
  if (head === "seen" && key) return state.seen[key] ? 1 : 0;
  if (head === "corner" && key) return state.meters.level && cornerOf(state.meters.level) === key ? 1 : 0;
  if (head === "worn" && key) return Object.values(state.worn || {}).includes(key) ? 1 : 0;
  if (token.name === "purse") return state.purse || 0;
  if (key && state.meters[head]) {
    const values = state.meters[head];
    if (key in values) return values[key];
    const all = Object.values(values);
    if (key === "sum") return all.reduce((a, b) => a + b, 0);
    if (key === "max") return Math.max(0, ...all);
    if (key === "min") return all.length ? Math.min(...all) : 0;
    return 0;
  }
  return state.flags[token.name] ? 1 : 0;
}

const COMPARE = {
  "<": (a, b) => a < b,
  ">": (a, b) => a > b,
  "<=": (a, b) => a <= b,
  ">=": (a, b) => a >= b,
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
};

function evaluate(node, state) {
  switch (node.kind) {
    case "all": return node.parts.every((part) => evaluate(part, state));
    case "any": return node.parts.some((part) => evaluate(part, state));
    case "not": return !evaluate(node.part, state);
    case "compare": return COMPARE[node.op](lookup(node.left, state), lookup(node.right, state));
    default: return Boolean(lookup(node.value, state));
  }
}

/** True when there is no condition, or when it holds. A broken one never holds. */
export function passes(condition, state) {
  if (!condition) return true;
  try {
    return evaluate(parseCondition(condition), state);
  } catch {
    return false;
  }
}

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

/** `gets` goes into the wardrobe. `gives` goes straight on. */
function applyEffects(state, { effects, set, pay, gets, gives }, story) {
  let { meters, flags, base } = state;
  const changes = [];
  if (effects) {
    meters = { ...meters };
    for (const [meter, deltas] of Object.entries(effects)) {
      if (!meters[meter]) continue;
      const target = meter === "level" && base ? (base = { ...base }) : (meters[meter] = { ...meters[meter] });
      for (const [id, delta] of Object.entries(deltas || {})) {
        if (!(id in target)) continue;
        target[id] = clamp(target[id] + Number(delta || 0));
        if (delta) changes.push({ id, meter, delta: Number(delta) });
      }
    }
  }
  if (set?.length) {
    flags = { ...flags };
    for (const flag of set) {
      if (flag.startsWith("!")) delete flags[flag.slice(1)];
      else flags[flag] = 1;
    }
  }
  state = { ...state, meters, flags, base };
  if (pay) state.purse += pay;
  for (const id of [...(gets || []), ...(gives || [])]) state.owned = { ...state.owned, [id]: 1 };
  for (const id of gives || []) state = puton(state, story, id);
  return { state: level(state), changes };
}

function puton(state, story, id) {
  const item = itemOf(story, id);
  if (!item) return state;
  const worn = { ...state.worn, [item.slot]: id };
  return { ...state, worn, lift: liftOf(story, worn) };
}

function takeoff(state, story, slot) {
  const { [slot]: gone, ...rest } = state.worn;
  const worn = slot === "top" ? { ...rest, top: FIRST } : rest;
  return { ...state, worn, lift: liftOf(story, worn) };
}

/** Resolve script + state into the beats a reader will actually see. */
function perform(script, state, bg, stage) {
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

// ---------------------------------------------------------------------- game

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
      owned: { [FIRST]: 1 }, worn: { top: FIRST }, altered: {}, purse: story.wardrobe?.purse || 0, shifts: 0, worked: 0, shed: [],
    };
  }

  script(key, text) {
    if (!this.scripts.has(key)) this.scripts.set(key, parseScript(text, this.story));
    return this.scripts.get(key);
  }

  /** `assume` starts as if things had happened already: { flags, meters: { level: { t: 80 } } }. */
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
    this.history = [];
    this.state = this.#enter(state, sceneId);
    return this;
  }

  get scene() {
    return this.story.scenes[this.state.scene];
  }

  // Go to a scene, following skips and scenes with nothing in them.
  #enter(state, id) {
    state = { ...state, shed: [] };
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
      if (scene.free) state.shifts = scene.free;
      for (const entry of list(scene.enter)) {
        if (passes(entry.if, state)) state = applyEffects(state, entry, this.story).state;
      }
      const play = perform(this.script(id, scene.text), state, scene.bg || "", []);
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
    if (state.pick !== null) return { to: scene.choices[state.pick].next };
    const jumps = typeof scene.next === "string" ? [{ to: scene.next }] : list(scene.next);
    const jump = jumps.find((candidate) => passes(candidate.if, state));
    if (jump) return { to: jump.to };
    const choices = (scene.choices || [])
      .map((choice, index) => ({ ...choice, index }))
      .filter((choice) => passes(choice.if, state));
    return choices.length ? { choices } : { end: true };
  }

  #push(next) {
    this.history.push(this.state);
    this.state = next;
  }

  /** What to show now: { scene, beat, bg, stage, choices?, free?, end? } */
  get view() {
    const { state } = this;
    const { beats, bg, stage } = state.play;
    const last = state.i >= beats.length - 1;
    const beat = beats[state.i] || null;
    const exit = last ? this.#exit(state) : {};
    return {
      id: state.scene,
      scene: this.scene,
      beat,
      bg: beat ? beat.bg : bg,
      stage: beat ? beat.stage : stage,
      choices: exit.choices || null,
      free: Boolean(last && state.pick === null && this.scene.free),
      end: Boolean(exit.end),
      after: exit.choices ? { bg, stage } : null,
    };
  }

  /** Move on one beat. False when a choice, or the end, is in the way. */
  advance() {
    const { state } = this;
    if (state.i < state.play.beats.length - 1) {
      this.#push({ ...state, i: state.i + 1 });
      return true;
    }
    const exit = this.#exit(state);
    if (!exit.to) return false;
    const left = { ...state, seen: { ...state.seen, [state.scene]: 1 } };
    this.#push(this.#enter(left, exit.to));
    return true;
  }

  /** Take a choice by its index in the scene. Returns the meter changes. */
  choose(index) {
    const { state } = this;
    const choice = this.#exit(state).choices?.find((candidate) => candidate.index === index);
    if (!choice) return null;
    const applied = applyEffects(state, choice, this.story);
    const next = { ...applied.state, path: [...state.path, [state.scene, index]] };
    const reply = this.script(`${state.scene}#${index}`, choice.reply);
    const play = perform(reply, next, state.play.bg, state.play.stage);
    if (play.beats.length) {
      this.#push({ ...next, pick: index, i: 0, play });
    } else {
      const left = { ...next, seen: { ...next.seen, [state.scene]: 1 } };
      this.#push(this.#enter(left, choice.next));
    }
    return applied.changes;
  }

  /**
   * Something the reader does between the lines: dressing, shopping or working.
   *   do("wear", "pearls")   do("off", "neck")   do("work", "stops", 3)
   *   do("buy", "pearls")    do("alter", "pearls")   do("hair", "long")
   * Dressing can happen anywhere, and the rest only on a day off. It isn't a
   * step in the story: Back passes over it, and only undoes it by leaving the
   * scene. Returns { changes, text }, or null.
   */
  do(verb, id, n = 2) {
    const done = this.#deed(verb, id, n);
    if (!done) return null;
    const { scene, pick, i, path, play } = this.state;
    this.state = { ...done.state, path: [...path, ["@", verb, id, n, scene, pick, i]] };
    // The lines before this one, in the same scene, are read in the new clothes.
    for (let at = this.history.length - 1; at >= 0 && this.history[at].play === play; at -= 1) {
      this.history[at] = { ...this.state, i: this.history[at].i };
    }
    return done;
  }

  #deed(verb, id, n) {
    const { story, state } = this;
    const { wardrobe } = story;
    if (!wardrobe) return null;
    const item = itemOf(story, id);
    const wear = (from) => level(puton(from, story, id), true);
    if (verb === "wear") return item && state.owned[id] && fits(story, state, id) ? { state: wear(state), text: `Puts on: ${item.name}` } : null;
    if (verb === "off") return Object.hasOwn(SLOTS, id) && state.worn[id] ? { state: level(takeoff(state, story, id), true), text: `Takes off: ${itemOf(story, state.worn[id])?.name}` } : null;
    if (!this.view.free) return null;
    if (verb === "buy") {
      const shop = shopOf(story, item?.shop);
      if (!shop || state.owned[id] || state.purse < item.price || !this.open(shop)) return null;
      const bought = { ...state, purse: state.purse - item.price, owned: { ...state.owned, [id]: 1 } };
      return { state: fits(story, state, id) ? wear(bought) : bought, text: `Buys: ${item.name}, ${won(item.price)}` };
    }
    if (verb === "alter") {
      const { tailor } = wardrobe;
      if (!item || !state.owned[id] || state.altered[id] || !passes(tailor.if, state) || state.purse < tailor.fee) return null;
      return { state: { ...state, purse: state.purse - tailor.fee, altered: { ...state.altered, [id]: 1 } }, text: `Has it let out: ${item.name}` };
    }
    if (verb === "hair") {
      const { hair } = wardrobe;
      if (!hair.cuts[id] || state.flags[`hair_${id}`] || !passes(hair.if, state) || state.purse < hair.fee) return null;
      const flags = { ...state.flags, [`hair_${id}`]: 1 };
      for (const other of Object.keys(hair.cuts)) if (other !== id) delete flags[`hair_${other}`];
      return { state: { ...state, flags, purse: state.purse - hair.fee }, text: `Hair: ${hair.cuts[id]}` };
    }
    if (verb === "work") {
      const job = jobOf(story, id);
      if (!job || state.shifts < 1 || !passes(job.if, state) || barsTo(job.needs, state.meters.level).length) return null;
      const pay = wage(job, n);
      const applied = applyEffects(state, { ...job, pay }, story);
      const line = job.lines[state.worked % job.lines.length];
      return { state: { ...applied.state, shifts: state.shifts - 1, worked: state.worked + 1 }, changes: applied.changes, line, pay, text: `Works: ${job.name}, ${won(pay)}` };
    }
    return null;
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
      if (beat) lines.push({ ...beat, at });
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
    const { scene, pick, i, meters, flags, seen, path, trace, base, owned, worn, altered, purse, shifts, worked } = this.state;
    return { scene, pick, i, meters, flags, seen, path, trace, base, owned, worn, altered, purse, shifts, worked };
  }

  /**
   * Restore a save. The route is replayed from the start, which brings back the
   * log and the Back button. If the story has been edited since, and the replay
   * no longer matches, the saved numbers are used as they are.
   */
  load(save) {
    if (!save?.scene || !this.story.scenes[save.scene]) return false;
    const route = [...(save.path || [])];
    try {
      this.start();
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
          const sum = ({ meters, worn, purse }) => JSON.stringify([meters, worn, purse]);
          if (sum(state) === sum(save)) return true;
          break;
        }
        const { choices } = this.view;
        if (choices) {
          const step = route.shift();
          if (!step || step[0] !== state.scene || this.choose(step[1]) === null) break;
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
      for (const key of ["base", "owned", "worn", "altered"]) if (save[key]) state[key] = { ...save[key] };
      for (const key of ["purse", "worked"]) state[key] = save[key] ?? state[key];
      state.lift = liftOf(this.story, state.worn);
      this.history = [];
      this.state = this.#enter(state, save.scene);
      Object.assign(this.state, { meters, trace, base: state.base, purse: state.purse, shifts: save.shifts ?? 0 });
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
