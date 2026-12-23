// Looks for mistakes in a story. The editor shows these as you type, and
// tools/check.mjs fails the build on any that would break a playthrough.

import { YOU, parseCondition, conditionNames, parseScript, exits } from "./engine.js";
import { hasPortrait, outfitsOf, EXPRESSION_NAMES } from "./art/portraits.js";
import { hasScenery } from "./art/scenery.js";
import { isDrawn } from "./art/clothes.js";
import { FIRST, SLOTS, barsTo, itemOf, shopOf } from "./wardrobe.js";

const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);

/** Every scene you can get to from the start, ignoring conditions. */
export function reachable(story, from = story.start) {
  const seen = new Set();
  const queue = [from];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id) || !story.scenes[id]) continue;
    seen.add(id);
    exits(story.scenes[id]).forEach(({ to }) => queue.push(to));
  }
  return seen;
}

/** All the flags that something in the story sets. */
export function flagsSet(story) {
  const flags = new Set();
  for (const scene of Object.values(story.scenes)) {
    for (const source of [...list(scene.enter), ...(scene.choices || [])]) (source.set || []).forEach((flag) => flags.add(flag.replace(/^!/, "")));
  }
  return flags;
}

/** The shops, the jobs and the clothes: that they're drawn, and that somebody could get to each one. */
function checkWardrobe(story) {
  const { shops = [], jobs = [], items = [], tailor, hair } = story.wardrobe;
  const wrong = [];
  // Every pair of levels, in steps of two.
  const levels = Array.from({ length: 51 * 51 }, (_, i) => ({ t: (i % 51) * 2, e: Math.floor(i / 51) * 2 }));
  const ids = new Set();
  if (!itemOf(story, FIRST)) wrong.push(`The wardrobe needs “${FIRST}”, which is what's left when everything else comes off.`);
  if (!tailor || !hair) wrong.push("The wardrobe needs a tailor and a hair price.");
  for (const item of items) {
    if (ids.has(item.id)) wrong.push(`There are two things called “${item.id}”.`);
    ids.add(item.id);
    if (!SLOTS[item.slot]) wrong.push(`${item.name} goes on “${item.slot}”, which isn't a part of anybody.`);
    else if (!isDrawn(item)) wrong.push(`${item.name} (${item.id}) hasn't been drawn.`);
    const shop = shopOf(story, item.shop);
    if (item.shop && !shop) wrong.push(`${item.name} is sold at “${item.shop}”, which isn't a shop.`);
    if (item.shop && !(item.price > 0)) wrong.push(`${item.name} has no price.`);
    if (!levels.some((at) => !barsTo(item.needs, at).length && !barsTo(shop?.door, at).length)) wrong.push(`${item.name} can't be worn by anyone who can get into the shop.`);
    if (item.needs && barsTo(item.needs, { t: 0, e: 0 }).length && !item.loose) wrong.push(`${item.name} needs a line for when it's too big.`);
    if (item.needs && barsTo(item.needs, { t: 100, e: 100 }).length && !item.tight) wrong.push(`${item.name} needs a line for when it's too tight.`);
  }
  for (const shop of shops) {
    if (!items.some((item) => item.shop === shop.id)) wrong.push(`${shop.name} has nothing to sell.`);
    if (levels.some((at) => barsTo(shop.door, at).length) && !shop.shut) wrong.push(`${shop.name} needs a line for when its door is shut.`);
  }
  for (const job of jobs) {
    if (!hasScenery(job.bg)) wrong.push(`${job.name} is at “${job.bg}”, which hasn't been drawn.`);
    if (!job.lines?.length) wrong.push(`${job.name} has no lines.`);
    if (!(job.pay > 0)) wrong.push(`${job.name} doesn't pay.`);
    if (job.needs && !job.no) wrong.push(`${job.name} needs a line for when they won't have you.`);
  }
  for (const { id, if: when, name } of [...shops, ...jobs, { ...tailor, name: "The tailor" }, { ...hair, name: "The hair" }]) {
    if (!when) continue;
    try {
      for (const asked of conditionNames(when)) if (asked.startsWith("seen.") && !story.scenes[asked.slice(5)]) wrong.push(`${name || id} waits for “${asked}”, which doesn't exist.`);
    } catch (error) {
      wrong.push(`${name || id}: ${error.message}.`);
    }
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

    const condition = (source, where) => {
      if (!source) return;
      try {
        parseCondition(source);
      } catch (error) {
        say("error", `${where}: ${error.message}.`);
        return;
      }
      for (const name of conditionNames(source)) {
        const [head, ...rest] = name.split(".");
        const key = rest.join(".");
        if (head === "seen" && key) {
          if (!story.scenes[key]) say("error", `${where} asks about a scene called “${key}”, which doesn't exist.`);
        } else if (name === "purse") {
          if (!story.wardrobe) say("error", `${where} asks about money, but the story has no wardrobe.`);
        } else if (head === "worn" && key) {
          if (!itemOf(story, key)) say("error", `${where} asks about “${name}”, which isn't in the wardrobe.`);
        } else if (head === "corner" && key) {
          if (!["t", "e", "both", "low", "even"].includes(key)) say("error", `${where} asks about “${name}”. The corners are t, e, both, low and even.`);
        } else if (meters[head] && key) {
          if (!measured(head, key) && !["sum", "max", "min"].includes(key)) say("error", `${where} asks about “${name}”, which nobody measures.`);
        } else {
          used.add(name);
          if (!flags.has(name)) say("warning", `${where} asks about “${name}”, but nothing sets it.`);
        }
      }
    };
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
        if (beat.kind === "bg" && !hasScenery(beat.bg)) say("error", `${where} uses a place called “${beat.bg}”, which hasn't been drawn.`);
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

    if (scene.bg && !hasScenery(scene.bg)) say("error", `The place “${scene.bg}” hasn't been drawn.`);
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
      target(choice.next, where);
      effects(choice.effects, where);
      gifts(choice, where);
      script(choice.reply, where);
    });
    if ((scene.choices || []).length && scene.choices.every((choice) => choice.if) && !jumps.length) {
      say("note", "Every choice has a condition. If none of them holds, the story stops here.");
    }
    if (!jumps.length && !scene.choices?.length && !scene.ending) say("error", "The story stops here, but this isn't marked as an ending.");
    if (jumps.length && jumps.every((jump) => jump.if) && !scene.choices?.length) say("error", "Every way out has a condition. Add one without.");
    if (scene.free) {
      if (!story.wardrobe) say("error", "This is a day off, but the story has no wardrobe, so there's nothing to do on it.");
      if (!jumps.length || scene.choices?.length) say("error", "A day off goes straight on to one other scene. It can't have choices of its own.");
    }
    if (scene.ending) {
      if (scene.ending.bg && !hasScenery(scene.ending.bg)) say("error", `The printout's place “${scene.ending.bg}” hasn't been drawn.`);
      if (!scene.ending.hint) say("warning", "This ending has no hint for its blank printout.");
      if (jumps.length || scene.choices?.length) say("error", "An ending can't lead anywhere.");
    }
  }

  if (story.wardrobe) found.push(...checkWardrobe(story).map((message) => ({ scene: null, level: "error", message })));

  const visited = reachable(story);
  for (const id of Object.keys(story.scenes || {})) {
    if (!visited.has(id)) found.push({ scene: id, level: "warning", message: "Nothing leads here." });
  }
  for (const flag of flags) {
    if (!used.has(flag)) found.push({ scene: null, level: "note", message: `The flag “${flag}” is set, but nothing asks about it.` });
  }
  return found;
}
