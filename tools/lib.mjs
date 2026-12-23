// Shared by the checker and the tests: load the story, and play it at random.
import fs from "node:fs";
import { allows, openAt } from "../assets/js/city.js";
import { Game } from "../assets/js/engine.js";
import { sells } from "../assets/js/wardrobe.js";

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
 * Play to an ending. `pick(choices, game)` returns the choice to take. On a day
 * off, `rest(game)` does one thing, and returns false when it's done for the day.
 */
export function playthrough(story, pick, rest, roll = () => 0) {
  const game = new Game(story).start();
  let beats = 1;
  for (let steps = 0; steps < 6000; steps += 1) {
    const { choices, end, free } = game.view;
    if (free && rest?.(game)) continue;
    if (end) {
      if (!game.scene.ending) throw new Error(`The story stopped at “${game.state.scene}”, which isn't an ending`);
      return { game, beats, ending: game.state.scene };
    }
    if (choices) {
      const open = choices.filter(({ bars, dear }) => !bars.length && !dear);
      if (!open.length) throw new Error(`Every choice is out of reach at “${game.state.scene}”`);
      game.choose(pick(open, game).index, Math.floor(roll() * 100));
    } else if (!game.advance() && !free) throw new Error(`Stuck at “${game.state.scene}”`);
    if (game.view.beat) beats += 1;
  }
  throw new Error("The story never ended");
}

/**
 * Somebody with a day off, who goes places at random but on purpose. They work,
 * buy what's to their taste, and court the people in `sweethearts`. `seen`
 * counts what happened. It does one thing at a time: see playthrough().
 */
export function outing(story, { taste = () => 0, sweethearts = [], busy = 1 } = {}, roll, seen = {}) {
  const count = (group, id) => { ((seen[group] ||= {})[id] ||= 0); seen[group][id] += 1; };
  const some = (list) => list[Math.floor(roll() * list.length)];
  const any = () => Math.floor(roll() * 1000);
  const { items, jobs, shops, hair } = story.wardrobe;
  const { acts, places } = story.city;
  const wants = (item) => taste(item) + roll() * 2;
  const people = story.romance.people.filter(({ who }) => sweethearts.includes(who));
  const done = (group, id, result) => { if (result) count(group, id); return Boolean(result); };

  /** The furthest thing that'll come of it, with somebody they like. */
  const court = (game) => people.some((person) => {
    const { who, dates } = person;
    if (done("married", who, game.do("marry", who))) return true;
    if (done("official", who, game.do("official", who))) return true;
    if (roll() < 0.5 && done("nights", who, game.do("night", who))) return true;
    const { id } = some(dates);
    return roll() < 0.6 && done("dates", id, game.do("date", id));
  });

  const shopping = (game) => {
    for (const shop of shops) {
      if (!allows(shop, game.view.free.place, game.view.free.part)) continue;
      if (!game.open(shop)) {
        count("shut", shop.id);
        game.do("knock", shop.id);
        continue;
      }
      count("open", shop.id);
      const liked = items.filter((item) => sells(shop, item) && (item.slot === "bag" || !game.state.owned[item.id])).map((item) => [wants(item), item]).sort((a, b) => b[0] - a[0]);
      for (const [, { id }] of liked.slice(0, 2)) done("bought", id, game.do(shop.post ? "order" : "buy", id));
    }
    for (const id of Object.keys(game.state.owned)) {
      const item = items.find((one) => one.id === id);
      if (item.slot === "bag") {
        if (roll() < 0.3) done("used", id, game.do("use", id)) || done("gave", id, game.do("give", id));
        continue;
      }
      const now = items.find((one) => one.id === game.state.worn[item.slot]);
      if (now && wants(item) <= taste(now)) continue;
      if (roll() < 0.2) game.do("alter", id);
      done("wore", id, game.do("wear", id));
    }
  };

  return (game) => {
    const { place, part, left } = game.view.free;
    if (!place) {
      if (!left || roll() > busy) return false;
      const rings = people.length && !game.state.owned.rings && Object.values(game.state.ties).includes(4);
      if (people.length && !rings && court(game)) return true;
      const open = places.filter((one) => openAt(one, part));
      const to = rings && roll() < 0.6 ? "park" : people.length && roll() < 0.5 ? some(open.filter((one) => one.who?.some(({ who }) => sweethearts.includes(who))))?.id : some(open).id;
      const went = game.do("go", to || some(open).id, any());
      if (went) {
        count("been", game.state.at || game.state.home.at);
        if (went.met) count("met", game.state.scene);
      }
      return true;
    }
    if (game.do("buy", "rings") && !people.some(({ who }) => game.state.ties[who] === 4)) count("bought", "rings");
    for (const { who } of game.about) {
      const person = story.romance.people.find((one) => one.who === who);
      if (person && (people.includes(person) || roll() < 0.3)) done("talked", who, game.do("talk", who, people.includes(person) && roll() < 0.8 ? { leads: 1, follows: 0, turns: game.state.turns[who] ? 0 : 1 }[person.way] : Math.floor(roll() * 3)));
    }
    shopping(game);
    if (roll() < 0.1) done("hair", "cut", game.do("hair", some(Object.keys(hair.cuts)))) && done("hair", "dye", game.do("dye", some(Object.keys(hair.dyes))));
    const here = (one) => allows(one, place, part);
    const job = some(jobs.filter(here));
    if (job && roll() < 0.5) done("worked", job.id, game.do("work", job.id, Math.floor(roll() * 4)));
    const pull = ({ effects, grades = [] }) => taste({ lift: (effects || grades.at(-1)?.effects)?.level });
    const act = acts.filter(here).map((one) => [pull(one) + roll() * 3, one]).sort((a, b) => b[0] - a[0])[0]?.[1];
    if (act) done("did", act.id, game.do("act", act.id, Math.floor(roll() * 10)));
    game.do("leave");
    return true;
  };
}
