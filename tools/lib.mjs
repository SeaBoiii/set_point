// Shared by the checker and the tests: load the story, and play it at random.
import fs from "node:fs";
import { Game } from "../assets/js/engine.js";

export const root = new URL("../", import.meta.url);
export const loadStory = (path = "data/story.json") =>
  JSON.parse(fs.readFileSync(new URL(path, root), "utf8").replace(/^\uFEFF/, ""));

/** A small seeded generator, so that a failing run can be repeated. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Play to an ending. `pick(choices, game)` returns the choice to take, and
 * `rest(game)` does what it likes with a day off.
 */
export function playthrough(story, pick, rest) {
  const game = new Game(story).start();
  let beats = 1;
  for (let steps = 0; steps < 5000; steps += 1) {
    const { choices, end, free } = game.view;
    if (free) rest?.(game);
    if (end) {
      if (!game.scene.ending) throw new Error(`The story stopped at “${game.state.scene}”, which isn't an ending`);
      return { game, beats, ending: game.state.scene };
    }
    if (choices) game.choose(pick(choices, game).index);
    else game.advance();
    if (game.view.beat) beats += 1;
  }
  throw new Error("The story never ended");
}

/**
 * A day off, spent at random but on purpose: some work, then whatever they can
 * get into, afford and do up, if it's to their taste. `seen` counts what happened.
 */
export function outing(story, taste, roll, seen) {
  const count = (group, id) => { ((seen[group] ||= {})[id] ||= 0); seen[group][id] += 1; };
  const { items, jobs, shops } = story.wardrobe;
  const some = (list) => list[Math.floor(roll() * list.length)];
  return (game) => {
    for (let tries = 0; game.state.shifts > 0 && tries < 12; tries += 1) {
      const job = some(jobs);
      count(game.do("work", job.id, Math.floor(roll() * 4)) ? "worked" : "refused", job.id);
    }
    for (const shop of shops) count(game.open(shop) ? "open" : "shut", shop.id);
    const wants = (item) => taste(item) + roll() * 2;
    const liked = items.filter((item) => item.shop && !game.state.owned[item.id]).map((item) => [wants(item), item]).sort((a, b) => b[0] - a[0]);
    for (const [, { id }] of liked.slice(0, 4)) if (game.do("buy", id)) count("bought", id);
    for (const id of Object.keys(game.state.owned)) {
      const item = items.find((one) => one.id === id);
      const now = items.find((one) => one.id === game.state.worn[item.slot]);
      if (now && wants(item) <= taste(now)) continue;
      if (roll() < 0.2) game.do("alter", id);
      if (game.do("wear", id)) count("wore", id);
    }
  };
}
