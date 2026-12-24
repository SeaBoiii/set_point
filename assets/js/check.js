// Looks for mistakes in a story. The editor shows these as you type, and
// tools/check.mjs fails the build on any that would break a playthrough.

import { YOU, parseCondition, conditionNames, parseScript, exits } from "./engine.js";
import { hasPortrait, outfitsOf, EXPRESSION_NAMES } from "./art/portraits.js";
import { hasScenery } from "./art/scenery.js";
import { CUTS, DYES, isPainted } from "./art/clothes.js";
import { COUNTED, TALLIES } from "./conditions.js";
import { PARTS, actOf, offers, openAt, placeOf, sightOf } from "./city.js";
import { MOVES, TIES, WAYS, partnerOf } from "./romance.js";
import { BAG, FIRST, SLOTS, barsTo, itemOf, jobOf, sells, shopOf } from "./wardrobe.js";

const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const GAMES = ["tape", "beat", "claw"];
const PAGES = ["you", "clothes", "hair", "bag", "people", "town"];
const STYLES = ["quick", "long", "both"];
const KINDS = ["quick", "long", "both", "people"];

/** Every scene you can get to from the start, ignoring conditions. A day off leads to every encounter, and every romance. */
export function reachable(story, from = story.start) {
  const seen = new Set();
  const queue = [from];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id) || !story.scenes[id]) continue;
    seen.add(id);
    exits(story.scenes[id]).forEach(({ to }) => queue.push(to));
    if (story.scenes[id].free) queue.push(...Object.keys(story.scenes).filter((other) => story.scenes[other].at || story.scenes[other].with));
  }
  return seen;
}

/** All the flags that something in the story sets. */
export function flagsSet(story) {
  const flags = new Set();
  for (const scene of Object.values(story.scenes)) {
    for (const source of [...list(scene.enter), ...(scene.choices || []).flatMap((choice) => [choice, choice.miss || {}])]) (source.set || []).forEach((flag) => flags.add(flag.replace(/^!/, "")));
  }
  for (const [kind, all] of [["hair_", story.wardrobe?.hair?.cuts], ["dye_", story.wardrobe?.hair?.dyes]]) for (const id of Object.keys(all || {})) flags.add(kind + id);
  for (const act of story.city?.acts || []) for (const source of [act, ...(act.grades || [])]) (source.set || []).forEach((flag) => flags.add(flag));
  return flags;
}

/**
 * What's wrong with a condition: [{ level, message }]. `used` collects the flags
 * it asks about.
 */
function doubts(story, source, flags, used) {
  if (!source) return [];
  try {
    parseCondition(source);
  } catch (error) {
    return [{ level: "error", message: `: ${error.message}.` }];
  }
  const found = [];
  const say = (message, level = "error") => found.push({ level, message: ` asks about ${message}` });
  const meters = story.meters || {};
  for (const name of conditionNames(source)) {
    const [head, ...rest] = name.split(".");
    const key = rest.join(".");
    if (head === "seen" && key) {
      if (!story.scenes[key]) say(`a scene called “${key}”, which doesn't exist.`);
    } else if (name === "purse") {
      if (!story.wardrobe) say("money, but the story has no wardrobe.");
    } else if (name === "ticks" || TALLIES.includes(name)) {
      if (!story.city) say(`“${name}”, but the story has no city.`);
    } else if (COUNTED.includes(head) && key) {
      const known = { been: placeOf, from: shopOf, did: (all, id) => actOf(all, id) || jobOf(all, id) }[head];
      if (!known(story, key)) say(`“${name}”, which isn't in the city.`);
    } else if (head === "count" && key) {
      const counted = [...flags].filter((flag) => flag.startsWith(`${key}_`));
      counted.forEach((flag) => used.add(flag));
      if (!counted.length) say(`“${name}”, but no flag starts with “${key}_”.`);
    } else if (head === "part" && key) {
      if (!PARTS.includes(key)) say(`“${name}”. The parts of a day are d, e and n.`);
    } else if (head === "lead" && key) {
      if (!["t", "e"].includes(key)) say(`“${name}”. It's lead.t or lead.e.`);
    } else if (["worn", "owned"].includes(head) && key) {
      if (name !== "worn.count" && !itemOf(story, key)) say(`“${name}”, which isn't in the wardrobe.`);
    } else if (head === "corner" && key) {
      if (!["t", "e", "both", "low", "even"].includes(key)) say(`“${name}”. The corners are t, e, both, low and even.`);
    } else if ((head === "with" && key) || ["partners", "married"].includes(name)) {
      if (!story.romance) say(`“${name}”, but the story has no romance.`);
      else if (key && !partnerOf(story, key)) say(`“${name}”, who isn't somebody you can fall for.`);
    } else if (meters[head] && key) {
      if (!Object.hasOwn(meters[head], key) && !["sum", "max", "min"].includes(key)) say(`“${name}”, which nobody measures.`);
    } else {
      used.add(name);
      if (!flags.has(name)) say(`“${name}”, but nothing sets it.`, "warning");
    }
  }
  return found;
}

/** The shops, the jobs and the clothes: that they're painted, and that somebody could get to each one. */
function checkWardrobe(story) {
  const { shops = [], jobs = [], items = [], tailor, hair } = story.wardrobe;
  const wrong = [];
  // Every pair of levels, in steps of two.
  const levels = Array.from({ length: 51 * 51 }, (_, i) => ({ t: (i % 51) * 2, e: Math.floor(i / 51) * 2 }));
  const ids = new Set();
  if (!itemOf(story, FIRST)) wrong.push(`The wardrobe needs “${FIRST}”, which is what's left when everything else comes off.`);
  if (!tailor || !hair) wrong.push("The wardrobe needs a tailor and a hair price.");
  for (const cut of Object.keys(hair?.cuts || {})) if (!CUTS.includes(cut)) wrong.push(`The haircut “${cut}” hasn't been painted.`);
  for (const dye of Object.keys(hair?.dyes || {})) if (!Object.hasOwn(DYES, dye)) wrong.push(`The hair colour “${dye}” hasn't been mixed.`);
  for (const item of items) {
    if (ids.has(item.id)) wrong.push(`There are two things called “${item.id}”.`);
    ids.add(item.id);
    if (!SLOTS[item.slot] && item.slot !== BAG) wrong.push(`${item.name} goes on “${item.slot}”, which isn't a part of anybody.`);
    else if (!isPainted(item)) wrong.push(`${item.name} (${item.id}) hasn't been painted.`);
    const shop = shopOf(story, item.shop);
    if (item.shop && !shop) wrong.push(`${item.name} is sold at “${item.shop}”, which isn't a shop.`);
    if (item.shop && !(item.price > 0)) wrong.push(`${item.name} has no price.`);
    if (!levels.some((at) => !barsTo(item.needs, at).length && !barsTo(shop?.door, at).length)) wrong.push(`${item.name} can't be worn by anyone who can get into the shop.`);
    if (item.slot === BAG && !item.use && !item.gift && story.romance?.rings !== item.id) wrong.push(`${item.name} isn't good for anything.`);
    if (item.use && !item.use.line) wrong.push(`${item.name} needs a line for when it's used.`);
    for (const [who, present] of Object.entries(item.gift || {})) if (!hasPortrait(who) || !present.line) wrong.push(`${item.name} can't be given to “${who}”.`);
    if (item.needs && barsTo(item.needs, { t: 0, e: 0 }).length && !item.loose) wrong.push(`${item.name} needs a line for when it's too big.`);
    if (item.needs && barsTo(item.needs, { t: 100, e: 100 }).length && !item.tight) wrong.push(`${item.name} needs a line for when it's too tight.`);
  }
  for (const shop of shops) {
    for (const id of shop.also || []) if (!itemOf(story, id)) wrong.push(`${shop.name} sells “${id}”, which doesn't exist.`);
    if (!items.some((item) => sells(shop, item))) wrong.push(`${shop.name} has nothing to sell.`);
    if (levels.some((at) => barsTo(shop.door, at).length) && !shop.shut) wrong.push(`${shop.name} needs a line for when its door is shut.`);
  }
  for (const job of jobs) {
    if (!hasScenery(job.bg)) wrong.push(`${job.name} is at “${job.bg}”, which hasn't been painted.`);
    if (!job.lines?.length) wrong.push(`${job.name} has no lines.`);
    if (!(job.pay > 0)) wrong.push(`${job.name} doesn't pay.`);
    if (job.needs && !job.no) wrong.push(`${job.name} needs a line for when they won't have you.`);
  }
  return wrong;
}

/** The city: that every place is painted, open to somebody, and has something to do in it. */
function checkCity(story) {
  const { places = [], acts = [], list: tasks = [], wants = [] } = story.city;
  const { shops = [], jobs = [], tailor, hair } = story.wardrobe || {};
  const wrong = [];
  for (const { id, text, kind, done, log, at } of wants) {
    if (!text || !done || !log) wrong.push(`What Saem asks for as “${id}” needs a text, a way to tell when it's done, and a line for the log.`);
    if (!KINDS.includes(kind)) wrong.push(`What Saem asks for as “${id}” is “${kind}”. It can be ${KINDS.join(", ")}.`);
    if (wants.filter((one) => one.id === id).length > 1) wrong.push(`Saem asks for “${id}” twice.`);
    for (const place of list(at)) if (!placeOf(story, place)) wrong.push(`Saem asks for “${id}” at “${place}”, which isn't a place.`);
  }
  for (const place of places) {
    if (places.filter(({ id }) => id === place.id).length > 1) wrong.push(`There are two places called “${place.id}”.`);
    const [x, y] = place.pin || [];
    if (!(x >= 0 && x <= 1000 && y >= 0 && y <= 800)) wrong.push(`${place.name} isn't on the map. Its pin goes from 0 to 1000 across, and 0 to 800 down.`);
    for (const part of PARTS.filter((one) => openAt(place, one))) if (!hasScenery(sightOf(place, part))) wrong.push(`${place.name} looks like “${sightOf(place, part)}”, which hasn't been painted.`);
    if (!place.about || !place.quiet?.length) wrong.push(`${place.name} needs a line about it, and one for when nothing happens there.`);
    if (!place.for) wrong.push(`${place.name} doesn't say what it's for. That goes under its picture.`);
    if (!offers(story, place.id).length) wrong.push(`There's nothing to do at ${place.name}.`);
    for (const { who } of place.who || []) if (!hasPortrait(who)) wrong.push(`“${who}” is at ${place.name}, and has no portrait.`);
  }
  for (const [what, all] of [["shop", shops], ["job", jobs], ["thing to do", acts], ["tailor", [tailor]], ["hair", [hair]]]) {
    for (const one of all) for (const at of list(one?.at)) if (!placeOf(story, at)) wrong.push(`${one.name || what} is at “${at}”, which isn't a place.`);
    for (const one of all) if (one && !list(one.at).length) wrong.push(`${one.name || `The ${what}`} isn't anywhere. Give it a place.`);
  }
  for (const act of acts) {
    if (acts.filter(({ id }) => id === act.id).length > 1 || jobOf(story, act.id)) wrong.push(`There are two things to do called “${act.id}”.`);
    const outcomes = act.grades || [act];
    if (outcomes.some(({ lines }) => !lines?.length)) wrong.push(`${act.name} has an outcome with no line.`);
    if (act.game && !GAMES.includes(act.game)) wrong.push(`${act.name} is played as “${act.game}”. The games are ${GAMES.join(", ")}.`);
    if (act.game === "beat" && !STYLES.includes(act.style)) wrong.push(`${act.name} needs a style: ${STYLES.join(", ")}.`);
    if (act.needs && !act.no) wrong.push(`${act.name} needs a line for when they won't have you.`);
    for (const id of outcomes.flatMap(({ prizes = [] }) => prizes)) if (!itemOf(story, id)) wrong.push(`${act.name} gives “${id}”, which isn't in the wardrobe.`);
  }
  for (const { text, if: when, gets = [] } of tasks) {
    if (!when) wrong.push(`Nothing ticks off “${text}”.`);
    for (const id of gets) if (!itemOf(story, id)) wrong.push(`“${text}” gives “${id}”, which isn't in the wardrobe.`);
  }
  return wrong;
}

/** The people you can fall for: that they can be found, and have something to say at every step. */
function checkRomance(story) {
  const { needs, rings, umbrella, people } = story.romance;
  const wrong = [];
  for (const id of [rings, umbrella]) if (!itemOf(story, id)) wrong.push(`The romance needs “${id}”, which isn't in the wardrobe.`);
  for (const step of ["date", "night", "steady", "official", "marry"]) if (!(needs?.[step] >= 0)) wrong.push(`The romance needs a number of points for “${step}”.`);
  for (const { who, way, type, likes, talk, dates = [], nights, over, after, scenes = {}, fancies } of people) {
    const say = (message) => wrong.push(`${who}: ${message}`);
    if (!hasPortrait(who) || !story.characters.some(({ id }) => id === who)) say("isn't in the cast, or has no portrait.");
    if (!Object.hasOwn(story.meters.heart || {}, who)) say("has no heart meter.");
    if (!WAYS[way]) say(`“${way}” isn't a way to be. It's leads, follows or turns.`);
    if (!type || !likes) say("needs a type, and words for it.");
    if (MOVES.some((move) => !talk?.[move]?.length)) say(`needs something to say for each of ${MOVES.join(", ")}.`);
    if (!dates.length || !nights?.length || !over) say("needs somewhere to go, something for the nights, and an end.");
    for (const step of ["night", "official", "marry"]) if (story.scenes[scenes[step]]?.with !== who) say(`has no scene for “${step}”.`);
    for (const tie of [2, 3, 4, 5]) if (!after?.[tie]) say(`has no last line for “${TIES[tie]}”.`);
    if (fancies && itemOf(story, fancies)?.slot !== "under") say(`fancies “${fancies}”, which doesn't go underneath.`);
    for (const { id, name, at, when, lines, scene } of dates) {
      const place = placeOf(story, at);
      if (dates.filter((one) => one.id === id).length > 1 || people.filter(({ dates: all }) => all.some((one) => one.id === id)).length > 1) say(`there are two dates called “${id}”.`);
      if (!name || !lines?.length) say(`“${id}” needs a name, and lines.`);
      if (!place || !PARTS.some((part) => (when || "den").includes(part) && openAt(place, part))) say(`“${name}” is somewhere that's shut, or isn't there.`);
      if (scene && story.scenes[scene]?.with !== who) say(`“${name}” has a scene that isn't there.`);
    }
    if (!(story.city?.places || []).some((place) => place.who?.some((one) => one.who === who))) say("can't be found anywhere.");
  }
  return wrong;
}

/** @returns [{ scene, level: "error" | "warning" | "note", message }] */
export function checkStory(story) {
  const found = [];
  const people = new Set((story.characters || []).map(({ id }) => id));
  const flags = flagsSet(story);
  const used = new Set();
  const meters = story.meters || {};
  const measured = (meter, id) => Object.hasOwn(meters[meter] || {}, id);

  if (!story.scenes?.[story.start]) found.push({ scene: null, level: "error", message: "The story has no first scene." });

  for (const [id, scene] of Object.entries(story.scenes || {})) {
    const say = (level, message) => found.push({ scene: id, level, message });

    const condition = (source, where) => doubts(story, source, flags, used).forEach(({ level, message }) => say(level, `${where}${message}`));
    const target = (to, where) => {
      if (!to) say("error", `${where} doesn't lead anywhere.`);
      else if (!story.scenes[to]) say("error", `${where} leads to “${to}”, which doesn't exist.`);
    };
    const effects = (value, where) => {
      for (const [meter, deltas] of Object.entries(value || {})) {
        if (!meters[meter]) say("error", `${where} changes “${meter}”, which isn't a meter.`);
        else for (const id of Object.keys(deltas || {})) if (!measured(meter, id)) say("error", `${where} changes “${meter}.${id}”, which nobody measures.`);
      }
    };
    const gifts = ({ gets = [], gives = [] }, where) => {
      for (const item of [...gets, ...gives]) if (!itemOf(story, item)) say("error", `${where} gives “${item}”, which isn't in the wardrobe.`);
    };
    const script = (text, where) => {
      const beats = parseScript(text, story);
      for (const beat of beats) {
        condition(beat.if, where);
        if (beat.kind === "unknown") say("error", `${where} has a direction I don't know: “${beat.text}”.`);
        if (beat.kind === "bg" && !hasScenery(beat.bg)) say("error", `${where} uses a place called “${beat.bg}”, which hasn't been painted.`);
        if (beat.kind === "stage") {
          for (const actor of beat.stage) {
            if ((actor.id !== YOU && !people.has(actor.id)) || !hasPortrait(actor.id)) say("error", `${where} puts “${actor.id}” on stage, who has no portrait.`);
            else if (actor.outfit && !outfitsOf(actor.id).includes(actor.outfit)) say("error", `${where} dresses ${actor.id} in “${actor.outfit}”, which isn't in the wardrobe.`);
            if (!EXPRESSION_NAMES.includes(actor.expression)) say("error", `${where}: “${actor.expression}” isn't an expression.`);
          }
        }
        if (beat.expression && !EXPRESSION_NAMES.includes(beat.expression)) say("error", `${where}: “${beat.expression}” isn't an expression.`);
        if (beat.text && beat.text.length > 620) say("warning", `${where} has a very long line. It won't fit on a phone: “${beat.text.slice(0, 40)}…”`);
        if (beat.text && (beat.text.match(/“/g) || []).length !== (beat.text.match(/”/g) || []).length) say("warning", `${where} has a quotation mark that isn't closed: “${beat.text.slice(0, 40)}…”`);
      }
      return beats;
    };

    if (scene.bg && !hasScenery(scene.bg)) say("error", `The place “${scene.bg}” hasn't been painted.`);
    script(scene.text, "The text");
    list(scene.enter).forEach((entry, i) => {
      condition(entry.if, `Arrival rule ${i + 1}`);
      effects(entry.effects, `Arrival rule ${i + 1}`);
      gifts(entry, `Arrival rule ${i + 1}`);
    });
    list(scene.skip).forEach((jump, i) => {
      condition(jump.if, `Skip rule ${i + 1}`);
      target(jump.to, `Skip rule ${i + 1}`);
    });
    const jumps = typeof scene.next === "string" ? [{ to: scene.next }] : list(scene.next);
    jumps.forEach((jump, i) => {
      condition(jump.if, `Exit ${i + 1}`);
      target(jump.to, `Exit ${i + 1}`);
    });
    (scene.choices || []).forEach((choice, i) => {
      const where = `Choice ${i + 1}`;
      if (!choice.text?.trim()) say("error", `${where} has no words.`);
      if (choice.who && !people.has(choice.who)) say("error", `${where} shows “${choice.who}”, who isn't in the cast.`);
      condition(choice.if, where);
      // An encounter's choices lead back to where it happened.
      if (choice.next || !(scene.at || scene.with)) target(choice.next, where);
      for (const outcome of [choice, ...(choice.miss ? [choice.miss] : [])]) {
        effects(outcome.effects, where);
        gifts(outcome, where);
        script(outcome.reply, where);
      }
      if (choice.opens && !PAGES.includes(choice.opens)) say("error", `${where} opens “${choice.opens}”. It can be ${PAGES.join(", ")}.`);
      if (choice.pace && !["quick", "long"].includes(choice.pace)) say("error", `${where} is “${choice.pace}”. It can be quick, and go, or long, and come.`);
      if (choice.odds && !choice.miss) say("error", `${where} might not come off, and doesn't say what happens then.`);
    });
    if (scene.choices?.some(({ pace }) => pace) && !scene.choices.some((choice) => !choice.pace && !choice.if && !choice.needs && !choice.cost)) say("error", "Everything here might go, or not have come yet. Leave one choice that's always there.");
    if ((scene.choices || []).length && scene.choices.every((choice) => choice.if || choice.needs || choice.cost) && scene.choices.some((choice) => choice.needs || choice.cost)) say("error", "Every choice can be out of reach. Leave one that anybody can take.");
    if ((scene.choices || []).length && scene.choices.every((choice) => choice.if) && !jumps.length) {
      say("note", "Every choice has a condition. If none of them holds, the story stops here.");
    }
    if (scene.event) {
      if (!scene.at || !scene.event.name || !scene.event.note) say("error", "Something that's on needs a place, a name, and a line about it.");
      for (const day of list(scene.event.on)) if (!story.scenes[day]?.free) say("error", `This is on during “${day}”, which isn't a day off.`);
    }
    if (scene.back) {
      if (!scene.at || !scene.back.name || !list(scene.back.after).length) say("error", "Somebody who comes back needs a place, a name, and the scene that they were in before.");
      for (const before of list(scene.back.after)) if (!story.scenes[before]) say("error", `This comes back after “${before}”, which doesn't exist.`);
    }
    for (const at of list(scene.at)) if (!placeOf(story, at)) say("error", `This happens at “${at}”, which isn't a place.`);
    if (scene.at) {
      if (scene.when && ![...scene.when].every((part) => PARTS.includes(part))) say("error", `“${scene.when}” isn't a time of day. Use d, e and n.`);
      if (!list(scene.at).some((at) => PARTS.some((part) => (scene.when || "den").includes(part) && openAt(placeOf(story, at) || {}, part)))) say("error", "This happens when the place is shut.");
      condition(scene.if, "The encounter");
    }
    if (!jumps.length && !scene.choices?.length && !scene.ending && !scene.at && !scene.with) say("error", "The story stops here, but this isn't marked as an ending.");
    if (jumps.length && jumps.every((jump) => jump.if) && !scene.choices?.length) say("error", "Every way out has a condition. Add one without.");
    if (scene.free) {
      if (!story.wardrobe) say("error", "This is a day off, but the story has no wardrobe, so there's nothing to do on it.");
      if (!jumps.length || scene.choices?.length) say("error", "A day off goes straight on to one other scene. It can't have choices of its own.");
    }
    if (scene.ending) {
      if (scene.ending.bg && !hasScenery(scene.ending.bg)) say("error", `The printout's place “${scene.ending.bg}” hasn't been painted.`);
      if (!scene.ending.hint) say("warning", "This ending has no hint for its blank printout.");
      if (jumps.length || scene.choices?.length) say("error", "An ending can't lead anywhere.");
    }
  }

  if (story.wardrobe) found.push(...checkWardrobe(story).map((message) => ({ scene: null, level: "error", message })));
  if (story.romance) found.push(...checkRomance(story).map((message) => ({ scene: null, level: "error", message })));
  if (story.city) found.push(...checkCity(story).map((message) => ({ scene: null, level: "error", message })));
  const { shops = [], jobs = [], tailor = {}, hair = {} } = story.wardrobe || {};
  const { places = [], acts = [], list: tasks = [], wants = [] } = story.city || {};
  for (const { who, bg, name, if: when, lines = [] } of story.after || []) {
    if (!name || !lines.length) found.push({ scene: null, level: "error", message: `The last page needs a name and some lines for “${name || who}”.` });
    if (who && !hasPortrait(who)) found.push({ scene: null, level: "error", message: `“${who}” is on the last page, and has no portrait.` });
    if (!who && !hasScenery(bg)) found.push({ scene: null, level: "error", message: `“${name}” is on the last page, and has neither a portrait nor a place that's been painted.` });
    for (const source of [when, ...lines.map((line) => line.if)]) for (const { level, message } of doubts(story, source, flags, used)) found.push({ scene: null, level, message: `What became of ${name}${message}` });
  }
  for (const { id, if: when, done } of wants) for (const source of [when, done]) for (const { level, message } of doubts(story, source, flags, used)) found.push({ scene: null, level, message: `What Saem asks for as “${id}”${message}` });
  for (const { who, if: when, type } of story.romance?.people || []) {
    for (const source of [when, type]) for (const { level, message } of doubts(story, source, flags, used)) found.push({ scene: null, level, message: `${who}${message}` });
  }
  for (const one of [...shops, ...jobs, ...places, ...places.flatMap(({ name, who = [] }) => who.map((each) => ({ ...each, name }))), ...acts, ...tasks, { ...tailor, name: "The tailor" }, { ...hair, name: "The hair" }]) {
    for (const { level, message } of doubts(story, one.if, flags, used)) found.push({ scene: null, level, message: `${one.name || one.text}${message}` });
  }

  const visited = reachable(story);
  for (const id of Object.keys(story.scenes || {})) {
    if (!visited.has(id)) found.push({ scene: id, level: "warning", message: "Nothing leads here." });
  }
  for (const flag of flags) {
    if (!used.has(flag) && !/^(hair|dye|treat)_/.test(flag)) found.push({ scene: null, level: "note", message: `The flag “${flag}” is set, but nothing asks about it.` });
  }
  return found;
}
