import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, conditionNames, parseCondition, parseScript, passes } from "../assets/js/engine.js";
import { checkStory } from "../assets/js/check.js";
import { bodyOf, cornerOf, describe, shapeOf } from "../assets/js/body.js";
import { chart } from "../assets/js/art/chart.js";
import { tile, portrait, lookOf } from "../assets/js/art/portraits.js";
import { outcomes, talkWorth, wants } from "../assets/js/romance.js";
import { SLOTS, barsTo, fits, itemOf, shopOf, wage } from "../assets/js/wardrobe.js";
import { loadStory, outing, playthrough, random, root } from "./lib.mjs";

const story = () => ({
  characters: [{ id: "taeo", name: "Taeo" }, { id: "nari", name: "Nari" }],
  extras: ["Tannoy"],
  meters: { level: { t: 20, e: 20 }, bond: { taeo: 30, nari: 30 } },
  start: "one",
  scenes: {
    one: {
      bg: "roof",
      text: "First line.\n@stage taeo:serious\nTaeo (amused): “Hello.”",
      choices: [
        { text: "Answer now", next: "two", effects: { level: { t: 10, e: -50 }, bond: { taeo: 10 } }, set: ["quick"], reply: "He grins.\n[if quick] You notice." },
        { text: "Leave", next: "empty" },
        { text: "Hidden", next: "two", if: "bond.taeo > 90" },
      ],
    },
    empty: { text: "[if quick] Never seen.", next: "two" },
    two: { bg: "flat", skip: [{ to: "three", if: "!quick" }], text: "Two.", next: [{ to: "three", if: "quick" }, { to: "one" }] },
    three: { enter: [{ if: "seen.two", effects: { level: { t: 100 } }, set: ["!quick"] }], text: "The end.", ending: { hint: "Be quick.", line: "It closed.", bg: "flat" } },
  },
});
/** The same story, with a city: somewhere to go, to work, to spend it, and somebody to go with. */
const dressedUp = () => {
  const open = story();
  open.meters.level = { t: 40, e: 40 };
  open.meters.heart = { taeo: 0, nari: 0 };
  open.scenes.one = { label: "One", text: "A day off.", free: 2, next: "two" };
  open.scenes.two = { label: "Two", bg: "flat", text: "Two.\n[if worn.beret] A beret.\n[if purse > 50000] Rich.", next: "three" };
  open.scenes.cat = { label: "The City", title: "A Cat", at: "park", when: "e", text: "A cat.", choices: [{ text: "Stroke it", effects: { level: { e: 2 } }, odds: "e", reply: "It purrs.", miss: { reply: "It bites.", effects: { level: { t: 1 } } } }, { text: "Go", reply: "" }] };
  for (const step of ["date", "night", "official", "marry"]) for (const who of ["taeo", "nari"]) open.scenes[`${who}_${step}`] = { label: "The City", title: step, with: who, text: `${step}.`, choices: [{ text: "Yes", effects: { heart: { [who]: 5 } }, reply: "Good." }] };
  open.wardrobe = {
    purse: 30000,
    tailor: { fee: 5000, at: "home" },
    hair: { fee: 5000, at: "home", cuts: { short: "Short", mid: "Middling", long: "Long" }, dyes: { own: "Your own", rose: "Rose" } },
    shops: [{ id: "all", name: "All", at: "home", door: {} }, { id: "iron", name: "Iron", at: "home", door: { e: [0, 42] }, shut: "No." }, { id: "post", name: "Post", at: "home", door: {}, post: true, fee: 1000, also: ["chain"] }],
    jobs: [
      { id: "haul", name: "Haul", at: "home", bg: "flat", pay: 40000, effects: { level: { t: 1 }, bond: { taeo: 1 } }, lines: ["One.", "Two."] },
      { id: "calm", name: "Calm", at: "home", bg: "flat", pay: 50000, needs: { e: [44, 100] }, no: "Not you.", lines: ["Three."] },
    ],
    items: [
      { id: "tee", slot: "top", name: "T-shirt" },
      { id: "knit", slot: "top", name: "Knit", shop: "all", price: 20000, lift: { t: -1, e: 4 } },
      { id: "beret", slot: "head", name: "Beret", shop: "all", price: 1000, lift: { e: 1 } },
      { id: "party", slot: "top", name: "Party", shop: "all", price: 4000, lift: { t: -2, e: 5 }, needs: { e: [44, 100] }, loose: "Too big." },
      { id: "chain", slot: "neck", name: "Chain", shop: "iron", price: 1000, lift: { t: 2 } },
      { id: "silk", slot: "under", name: "Silk", shop: "all", price: 1000, lift: { e: 1 } },
      { id: "coffee", slot: "bag", name: "Coffee", shop: "all", price: 500, use: { lift: { t: 3 }, line: "Hot." }, gift: { taeo: { line: "Thanks.", bond: 2 } } },
      { id: "umbrellas", slot: "bag", name: "Umbrellas", shop: "all", price: 500, use: { lift: { t: 1 }, line: "Up." } },
      { id: "rings", slot: "bag", name: "Rings", shop: "all", price: 2000 },
    ],
  };
  open.city = {
    places: [
      { id: "home", name: "Home", for: "A lie-down", pin: [10, 10], bg: "flat", open: "den", about: "Home.", quiet: ["Nothing."], who: [{ who: "taeo", when: "de" }] },
      { id: "park", name: "Park", for: "Grass", pin: [90, 90], bg: { d: "park", e: "bank", n: "park_night" }, open: "de", about: "Grass.", quiet: ["Grass."] },
    ],
    acts: [
      { id: "sit", at: "park", name: "Sit", effects: { level: { e: 2 } }, lines: ["You sit."] },
      { id: "look", at: "home", name: "Look", quick: true, once: true, lines: ["You look."] },
      { id: "claw", at: "park", name: "Claw", game: "claw", quick: true, cost: 100, grades: [{ at: 0, lines: ["No."] }, { at: 1, lines: ["Yes."], prizes: ["beret"], counts: "claw_won" }] },
    ],
    list: [{ id: "claw", text: "Beat the claw", if: "claw_won >= 1", pay: 7000 }],
  };
  const person = (who, way, type) => ({
    who, way, type, likes: type, fancies: "silk", talk: { lead: ["Lead."], follow: ["Follow."], talk: ["Talk."] }, nights: ["Night."], over: "Over.",
    dates: [{ id: `${who}_out`, name: "Out", at: "park", scene: `${who}_date`, lines: ["Out again."] }],
    scenes: { night: `${who}_night`, official: `${who}_official`, marry: `${who}_marry` }, after: { 2: "Once.", 3: "Often.", 4: "Official.", 5: "Married." },
  });
  open.city.places[1].who = [{ who: "nari", when: "e" }];
  open.romance = { needs: { date: 5, night: 20, steady: 30, official: 40, marry: 50 }, rings: "rings", umbrella: "umbrellas", people: [person("taeo", "follows", "level.e >= 30"), person("nari", "leads", "level.t >= 30")] };
  return open;
};
/** Past the text of a day off, and into somewhere. */
const at = (game, place = "home") => {
  while (!game.view.free) game.advance();
  assert.ok(game.do("go", place, 0), `goes to ${place}`);
  return game;
};
/** To the end of whatever's happening, taking the first choice, and it comes off. */
const through = (game) => {
  for (let step = 0; step < 20 && !game.view.free; step += 1) if (game.view.choices) game.choose(0, 0); else game.advance();
  return game;
};
const state = { flags: { a: 1, b: 1 }, seen: { "x-1": 1 }, meters: { level: { t: 60, e: 30 }, bond: { taeo: 40, nari: 55 } } };

test("conditions", () => {
  for (const [source, expected] of [
    ["a", true], ["!a", false], ["c", false], ["a & c", false], ["a | c", true], ["!(a & c)", true],
    ["c | a & b", true], ["(c | a) & !b", false], ["seen.x-1", true], ["seen.y", false],
    ["bond.taeo >= 40", true], ["bond.taeo > 40", false], ["bond.sum == 95", true], ["bond.max > bond.taeo", true],
    ["level.t > level.e", true], ["level.e < 31 & a", true], ["corner.t", true], ["corner.both | corner.low", false], ["", true],
  ]) assert.equal(passes(source, state), expected, source);
  for (const bad of ["a &", "(a", "a b", "a ? b", "& a", ">= 4"]) {
    assert.throws(() => parseCondition(bad), Error, bad);
    assert.equal(passes(bad, state), false, bad);
  }
  assert.deepEqual(conditionNames("a & (bond.taeo > 3 | !b)"), ["a", "bond.taeo", "b"]);
});

test("the corners", () => {
  for (const [t, e, expected] of [[20, 20, "low"], [70, 20, "t"], [20, 70, "e"], [70, 70, "both"], [40, 40, "even"], [100, 54, "both"], [50, 45, "even"], [0, 100, "e"]]) {
    assert.equal(cornerOf({ t, e }), expected, `${t} and ${e}`);
  }
});

test("the script format", () => {
  const beats = parseScript([
    "It was ten: late.", "", "Taeo (serious): “Sit down.”", "Taeo: He sits.", "Nari [text]: Fog again",
    "Tannoy: “Doors.”", "[if a & b] You: “Yes.”", "@stage you.gown:tired nari", "@bg flat", "@dance", "Note to self: “no”",
  ].join("\n"), story());
  assert.deepEqual(beats.map(({ kind }) => kind), ["narration", "speech", "action", "text", "speech", "speech", "stage", "bg", "unknown", "narration"]);
  assert.deepEqual(beats[1], { kind: "speech", name: "Taeo", who: "taeo", expression: "serious", text: "“Sit down.”" });
  assert.equal(beats[5].if, "a & b");
  assert.deepEqual(beats[6].stage, [{ id: "you", expression: "tired", outfit: "gown" }, { id: "nari", expression: "neutral", outfit: "" }]);
});

test("the reader's own body follows the two levels", () => {
  const start = (t, e, flags = {}) => bodyOf({ flags: { start_m: 1, ...flags }, meters: { level: { t, e } } });
  assert.notDeepEqual(shapeOf(start(20, 20)), shapeOf(start(90, 20)));
  assert.notDeepEqual(shapeOf(start(20, 20)), shapeOf(start(20, 90)));
  assert.notDeepEqual(shapeOf(start(20, 90)), shapeOf(start(90, 20)));
  for (const from of ["start_m", "start_f", "start_a"]) for (const [t, e] of [[0, 0], [100, 0], [0, 100], [100, 100], [50, 50]]) {
    const body = bodyOf({ flags: { [from]: 1 }, meters: { level: { t, e } } });
    const { headline, lines } = describe(body);
    assert.ok(headline && lines.length >= 3, `${from} at ${t} and ${e} has something to read`);
    const picture = portrait("you", { body });
    assert.ok(!/NaN|undefined|Infinity/.test(picture), `${from} at ${t} and ${e} can be shown`);
  }
});

test("Garam's face goes by degrees, and nobody's at the far end of it from the start", () => {
  const faces = (from, levels) => levels.map(([t, e]) => lookOf(bodyOf({ flags: { [from]: 1 }, meters: { level: { t, e } } })));
  const up = [[20, 20], [40, 20], [60, 20], [80, 20], [100, 20]];
  const order = ["e", "soft", "even", "firm", "t", "beard"];
  for (const from of ["start_m", "start_f", "start_a"]) {
    const places = [...faces(from, up.map(([t, e]) => [e, t])).reverse(), ...faces(from, up).slice(1)].map((look) => order.indexOf(look));
    assert.deepEqual(places, [...places].sort((a, b) => a - b), `${from}: ${places}`);
    assert.ok(new Set(places).size >= 3, `${from} changes more than once`);
    assert.deepEqual(faces(from, [[70, 70], [5, 5]]), ["both", "low"]);
  }
});

test("the chart draws what it's given", () => {
  const trace = [["Prologue", 20, 20], ["Week Two", 35, 18], ["Week Four", 60, 12]];
  assert.equal(chart([]), "", "nothing yet");
  for (const some of [trace, trace.slice(0, 1)]) for (const mode of ["day", "night"]) {
    const drawing = chart(some, { mode, width: 300, height: 150 });
    assert.match(drawing, /^<svg/);
    assert.ok(!/NaN|undefined|Infinity/.test(drawing));
  }
  // An old save's day off didn't say which week it was, and the line doubled back to August.
  const across = chart([...trace, ["The City", 58, 14]], { width: 300, height: 150 }).match(/<path d="M(\d[^"]*L[^"]*)"/)[1].split("L").map((point) => parseFloat(point));
  assert.deepEqual(across, [...across].sort((x, y) => x - y));
});

test("what happens on a day off goes on the chart in the week that it happened", () => {
  const real = loadStory();
  const weeks = new Set(Object.values(real.scenes).filter((scene) => !scene.at && !scene.with).map(({ label }) => label));
  const [aside] = Object.values(real.scenes).filter((scene) => scene.at);
  assert.ok(!weeks.has(aside.label), "a chance meeting has a label of its own");
  // The levels are worked out again on the way in, so start with them out of date.
  const game = new Game(real).start(Object.keys(real.scenes).find((id) => real.scenes[id].free));
  while (!game.view.free) if (game.view.choices) game.choose(game.view.choices[0].index, 0); else game.advance();
  Object.assign(game.state, { owned: { tee: 1 }, worn: { top: "tee" }, lift: { t: 9, e: 9 } });
  const { length } = game.state.trace;
  for (const { id } of real.city.places) if (game.do("go", id, 0)) break;
  assert.ok(game.state.home, "something happens");
  assert.ok(game.state.trace.length > length, "the levels move");
  for (const [label] of game.state.trace) assert.ok(weeks.has(label), label);
});

test("every script can be read", () => {
  // Node can't run the ones that need a page, but it can parse them.
  const files = fs.readdirSync(new URL("assets/js/", root), { recursive: true }).filter((name) => name.endsWith(".js"));
  assert.ok(files.length > 10);
  for (const name of files) {
    const { status, stderr } = spawnSync(process.execPath, ["--input-type=module", "--check"], { input: fs.readFileSync(new URL(`assets/js/${name}`, root)) });
    assert.equal(status, 0, `${name}: ${stderr}`);
  }
});

test("choices, replies and meters", () => {
  const game = new Game(story()).start();
  assert.equal(game.view.beat.text, "First line.");
  assert.deepEqual(game.view.stage, []);
  assert.equal(game.view.choices, null);
  game.advance();
  assert.equal(game.view.stage[0].expression, "amused");
  assert.deepEqual(game.view.choices.map(({ text }) => text), ["Answer now", "Leave"]);
  assert.equal(game.advance(), false, "a choice is in the way");
  assert.equal(game.choose(2), null, "that choice isn't on offer");
  assert.deepEqual([...game.choose(0)], [{ id: "t", meter: "level", delta: 10 }, { id: "e", meter: "level", delta: -50 }, { id: "taeo", meter: "bond", delta: 10 }]);
  assert.equal(game.state.meters.level.e, 0, "levels stop at 0");
  assert.equal(game.view.beat.text, "He grins.");
  game.advance();
  assert.equal(game.view.beat.text, "You notice.", "a reply can use the flag its choice set");
  game.advance();
  assert.equal(game.view.beat.text, "Two.");
  game.advance();
  assert.equal(game.view.beat.text, "The end.");
  assert.equal(game.state.meters.level.t, 100, "and at 100");
  assert.ok(game.view.end);
  assert.ok(!game.state.flags.quick, "a flag can be taken away");
});

test("skips, and scenes with nothing to say", () => {
  const game = new Game(story()).start();
  game.advance();
  game.choose(1);
  assert.equal(game.state.scene, "three");
  assert.ok(game.state.seen.empty && game.state.seen.two);
});

test("a loop of empty scenes is reported, not followed for ever", () => {
  const loop = story();
  loop.scenes.empty.next = "empty";
  const game = new Game(loop).start();
  game.advance();
  assert.throws(() => game.choose(1), /keep jumping/);
});

test("back undoes one step at a time, choices included", () => {
  const game = new Game(story()).start();
  const before = JSON.stringify(game.save());
  game.advance();
  game.choose(0);
  game.advance();
  while (game.back());
  assert.equal(JSON.stringify(game.save()), before);
});

test("saves bring back the log, wherever they were made", () => {
  const real = loadStory();
  for (let seed = 1; seed <= 25; seed += 1) {
    const roll = random(seed);
    const { game } = playthrough(real, (choices) => choices[Math.floor(roll() * choices.length)]);
    game.rewind(Math.floor(roll() * game.history.length));
    const copy = new Game(real);
    assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
    assert.deepEqual(copy.save(), game.save());
    assert.deepEqual(copy.transcript(), game.transcript());
  }
});

test("clothes move the levels only while they're on", () => {
  const game = at(new Game(dressedUp()).start());
  const levels = () => game.state.meters.level;
  assert.equal(game.do("wear", "knit"), null, "it isn't theirs yet");
  assert.match(game.do("buy", "knit").text, /₩20,000/);
  assert.deepEqual([levels(), game.state.worn, game.state.purse], [{ t: 39, e: 44 }, { top: "knit" }, 10000]);
  assert.equal(game.do("buy", "knit"), null, "one's enough");
  game.do("wear", "tee");
  assert.deepEqual(levels(), { t: 40, e: 40 });
  game.do("wear", "knit");
  game.do("off", "top");
  assert.deepEqual([levels(), game.state.worn], [{ t: 40, e: 40 }, { top: "tee" }]);

  // At the end of the scale, nothing's lost by dressing up and down.
  const high = dressedUp();
  high.meters.level.e = 99;
  const full = at(new Game(high).start());
  full.do("buy", "knit");
  assert.equal(full.state.meters.level.e, 100);
  full.do("off", "top");
  assert.equal(full.state.meters.level.e, 99);
});

test("doors, zips and jobs go by the levels, clothes and all", () => {
  const game = at(new Game(dressedUp()).start());
  const iron = shopOf(game.story, "iron");
  assert.ok(game.open(iron));
  assert.equal(game.do("work", "calm"), null, "not calm enough");
  assert.ok(game.do("buy", "party"));
  assert.equal(game.state.worn.top, "tee", "it's bought, but it doesn't fit");
  assert.equal(game.do("wear", "party"), null);
  game.do("buy", "knit");
  assert.ok(!game.open(iron), "the cardigan shuts that door");
  assert.equal(game.do("buy", "chain"), null);
  assert.ok(game.do("work", "calm"), "and gets them this job");
  assert.ok(game.do("wear", "party"), "and into this dress");
  assert.equal(game.state.meters.level.e, 45);
  game.do("off", "top");
  assert.ok(game.do("buy", "chain"));

  // Nari lets it out, and it fits whatever the levels are.
  assert.ok(!fits(game.story, game.state, "party"));
  assert.ok(game.do("alter", "party"));
  assert.equal(game.do("alter", "party"), null);
  assert.ok(game.do("wear", "party"));
  assert.deepEqual(barsTo({ apart: 5 }, { t: 40, e: 50 }), [{ id: "apart", way: "over", limit: 5, at: 10 }]);
});

test("a day off is six outings, and a job is one of them", () => {
  const game = at(new Game(dressedUp()).start());
  assert.deepEqual([0, 1, 2, 3, undefined].map((hits) => wage({ pay: 40000 }, hits)), [28000, 34000, 40000, 50000, 40000]);
  const first = game.do("work", "haul", 3);
  assert.deepEqual([first.pay, first.line], [50000, "One."]);
  assert.equal(game.do("work", "haul"), null, "once a visit");
  assert.deepEqual([game.state.purse, game.state.meters.level.t, game.state.meters.bond.taeo], [80000, 41, 31]);
  assert.ok(game.do("buy", "beret"));
  assert.ok(game.do("leave"));
  assert.deepEqual([game.view.free.part, game.view.free.left, game.view.free.place], ["e", 5, undefined]);
  at(game);
  assert.equal(game.do("work", "haul"), null, "and once a day off");
  for (let left = 5; left > 1; left -= 1) assert.ok(game.do("leave") && game.do("go", "home", 0));
  assert.ok(game.do("leave"));
  assert.equal(game.view.free.left, 0);
  assert.equal(game.do("go", "home", 0), null, "the days are over");
  game.advance();
  assert.ok(!game.view.free);
  assert.deepEqual(game.state.play.beats.map(({ text }) => text), ["Two.", "A beret.", "Rich."]);
  assert.equal(game.do("buy", "knit"), null, "and the shops are shut");
  assert.ok(game.do("off", "head"), "but they can still get changed");
});

test("something happens when you get there, and then you're still there", () => {
  const game = at(new Game(dressedUp()).start());
  game.do("leave");
  assert.equal(game.do("go", "park", 7).met, "cat");
  assert.deepEqual([game.state.scene, game.state.label, game.view.free], ["cat", "One", null]);
  assert.equal(game.view.choices[0].chance, 48);
  const missed = game.choose(0, 90);
  assert.deepEqual([missed.missed, game.view.beat.text, game.state.meters.level.t], [true, "It bites.", 41]);
  game.advance();
  assert.deepEqual([game.view.free.place.id, game.view.bg, game.view.stage.map(({ id }) => id)], ["park", "bank", ["you", "nari"]]);
  assert.ok(game.do("act", "sit"));
  assert.equal(game.do("act", "sit"), null, "that's this visit gone");
  const won = game.do("act", "claw", 1);
  assert.deepEqual([won.got, game.state.owned.beret, game.state.done.claw, game.state.purse], ["beret", 1, 1, 36900]);
  assert.ok(game.do("leave"));
  assert.equal(game.do("go", "park", 0), null, "it's shut at night");
  const copy = new Game(game.story);
  assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
  assert.deepEqual([copy.save(), copy.history.length], [game.save(), game.history.length]);
});

test("what's in the bag, the post, and presents", () => {
  const game = at(new Game(dressedUp()).start());
  assert.ok(game.do("buy", "coffee") && game.do("buy", "coffee"));
  assert.equal(game.do("use", "coffee").line, "Hot.");
  assert.equal(game.state.meters.level.t, 43);
  assert.deepEqual([game.do("give", "coffee").line, game.state.owned.coffee, game.state.meters.heart.taeo], ["Thanks.", undefined, 5]);
  assert.ok(game.do("order", "chain"));
  assert.equal(game.state.owned.chain, undefined);
  for (let part = 0; part < 3; part += 1) assert.ok(game.do("leave") && game.do("go", "home", 0));
  assert.deepEqual([game.state.owned.chain, game.state.arrived, game.state.meters.level.t], [1, ["chain"], 40], "it's morning: the coffee's gone, and the post's here");
});

test("a haircut's a haircut", () => {
  const game = new Game(dressedUp()).start();
  assert.ok(game.do("hair", "long"), "the first is free, wherever you are");
  assert.deepEqual([game.state.flags, game.state.purse, game.state.meters.level], [{ hair_long: 1 }, 30000, { t: 40, e: 40 }]);
  assert.equal(game.do("hair", "short"), null, "the second isn't");
  at(game);
  assert.ok(game.do("hair", "short") && game.do("dye", "rose"));
  assert.deepEqual([game.state.flags, game.state.purse], [{ hair_short: 1, dye_rose: 1 }, 25000], "there's one of each at a time");
  assert.deepEqual([bodyOf(game.state).hair, bodyOf(game.state).dye], ["short", "rose"]);
  assert.ok(game.do("leave"));
  assert.equal(game.do("hair", "mid"), null, "not out on the street");
  game.state.flags.treat_hair = 1;
  assert.ok(game.do("hair", "mid"), "unless somebody's treating you");
  assert.deepEqual([game.state.flags, game.state.purse], [{ hair_mid: 1, dye_rose: 1 }, 25000], "once");
});

test("a save made at the map opens at the map", () => {
  const game = new Game(dressedUp()).start();
  while (!game.view.free) assert.ok(game.advance());
  const save = JSON.parse(JSON.stringify(game.save()));
  delete save.path;
  const later = new Game(dressedUp());
  assert.ok(later.load(save));
  assert.ok(later.view.free);
});

test("falling for somebody takes points, their type, and a step at a time", () => {
  const game = at(new Game(dressedUp()).start());
  const { people: [taeo, nari] } = game.story.romance;
  const why = (person, step) => wants(game.story, game.state, person, step).map((one) => one.why);
  assert.deepEqual(why(taeo, "date"), ["points"]);
  assert.deepEqual([talkWorth(taeo, game.state, 0), talkWorth(taeo, game.state, 1), talkWorth(taeo, game.state, 2)], [9, 4, 6], "he likes to be led");
  assert.equal(game.do("talk", "taeo", 0).line, "Lead.");
  assert.equal(game.do("talk", "taeo", 0), null, "once a visit");
  assert.equal(game.do("night", "taeo"), null, "they haven't been out");
  assert.ok(game.do("date", "taeo_out"));
  assert.equal(game.state.scene, "taeo_date");
  through(game);
  assert.deepEqual([game.view.free.place.id, game.about[0].who, game.state.ties.taeo, game.state.meters.heart.taeo], ["park", "taeo", 1, 27]);
  assert.deepEqual(why(taeo, "night"), ["late"]);
  game.do("leave");

  // One night. The rest take more points.
  assert.ok(game.do("night", "taeo").dark);
  through(game);
  assert.deepEqual([game.view.free.part, game.view.free.left, game.view.free.place, game.state.ties.taeo], ["d", 3, undefined, 2]);
  assert.ok(game.do("official", "taeo"));
  through(game);
  assert.deepEqual([game.state.ties.taeo, why(taeo, "marry")], [4, ["rings"]]);
  assert.ok(game.do("end", "nari") === null && game.do("marry", "taeo") === null);
  game.do("go", "home", 0);
  assert.ok(game.do("buy", "rings") && game.do("marry", "taeo"));
  through(game);
  assert.deepEqual([game.state.ties.taeo, game.state.owned.rings, game.view.free.left], [5, undefined, 0]);
  assert.ok(passes("married & partners == 1 & with.taeo == 5 & heart.taeo >= 50", game.state));
  assert.deepEqual(outcomes(game.story, game.state), [{ who: "taeo", tie: 5, line: "Married." }]);

  // As many as you like, but you can only marry one of them.
  Object.assign(game.state, { ties: { taeo: 5, nari: 4 }, owned: { ...game.state.owned, rings: 1 }, meters: { ...game.state.meters, heart: { taeo: 90, nari: 90 } } });
  assert.deepEqual(why(nari, "marry"), ["married"]);
  assert.equal(game.do("end", "taeo"), null, "there's a form for that");
  const copy = new Game(game.story);
  assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
  assert.deepEqual(copy.state.ties, { taeo: 5, nari: 4 });
});

test("back passes over what was done at a place, and undoes it by leaving", () => {
  const game = at(new Game(dressedUp()).start());
  game.do("buy", "beret");
  game.do("leave");
  at(game);
  game.do("work", "haul");
  game.back();
  assert.deepEqual([game.view.free.place, game.state.purse, game.state.owned.beret], [undefined, 29000, 1]);
  game.back();
  assert.deepEqual([game.view.free.place.id, game.state.worn.head], ["home", "beret"]);
  while (game.back());
  assert.deepEqual([game.state.purse, game.state.owned.beret], [30000, undefined]);
});

test("what stops fitting comes off when the chapter changes", () => {
  const open = dressedUp();
  open.scenes.two.enter = [{ effects: { level: { e: -30 } } }];
  open.scenes.two.next = "later";
  open.scenes.later = { label: "Three", text: "Later.", next: "three" };
  const game = at(new Game(open).start());
  for (const [verb, id] of [["buy", "knit"], ["buy", "party"], ["wear", "party"], ["buy", "beret"]]) assert.ok(game.do(verb, id), `${verb} ${id}`);
  game.advance();
  while (game.state.scene === "two") game.advance();
  assert.deepEqual([game.state.worn, game.state.shed], [{ top: "tee", head: "beret" }, ["party"]]);
});

test("saves bring back the log, wherever they were made", () => {
  const real = loadStory();
  for (let seed = 1; seed <= 25; seed += 1) {
    const roll = random(seed);
    const { game } = playthrough(real, (choices) => choices[Math.floor(roll() * choices.length)]);
    game.rewind(Math.floor(roll() * game.history.length));
    const copy = new Game(real);
    assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
    assert.deepEqual(copy.save(), game.save());
    assert.deepEqual(copy.transcript(), game.transcript());
  }
});

test("clothes move the levels only while they're on", () => {
  const game = at(new Game(dressedUp()).start());
  const levels = () => game.state.meters.level;
  assert.equal(game.do("wear", "knit"), null, "it isn't theirs yet");
  assert.match(game.do("buy", "knit").text, /₩20,000/);
  assert.deepEqual([levels(), game.state.worn, game.state.purse], [{ t: 39, e: 44 }, { top: "knit" }, 10000]);
  assert.equal(game.do("buy", "knit"), null, "one's enough");
  game.do("wear", "tee");
  assert.deepEqual(levels(), { t: 40, e: 40 });
  game.do("wear", "knit");
  game.do("off", "top");
  assert.deepEqual([levels(), game.state.worn], [{ t: 40, e: 40 }, { top: "tee" }]);

  // At the end of the scale, nothing's lost by dressing up and down.
  const high = dressedUp();
  high.meters.level.e = 99;
  const full = at(new Game(high).start());
  full.do("buy", "knit");
  assert.equal(full.state.meters.level.e, 100);
  full.do("off", "top");
  assert.equal(full.state.meters.level.e, 99);
});

test("doors, zips and jobs go by the levels, clothes and all", () => {
  const game = at(new Game(dressedUp()).start());
  const iron = shopOf(game.story, "iron");
  assert.ok(game.open(iron));
  assert.equal(game.do("work", "calm"), null, "not calm enough");
  assert.ok(game.do("buy", "party"));
  assert.equal(game.state.worn.top, "tee", "it's bought, but it doesn't fit");
  assert.equal(game.do("wear", "party"), null);
  game.do("buy", "knit");
  assert.ok(!game.open(iron), "the cardigan shuts that door");
  assert.equal(game.do("buy", "chain"), null);
  assert.ok(game.do("work", "calm"), "and gets them this job");
  assert.ok(game.do("wear", "party"), "and into this dress");
  assert.equal(game.state.meters.level.e, 45);
  game.do("off", "top");
  assert.ok(game.do("buy", "chain"));

  // Nari lets it out, and it fits whatever the levels are.
  assert.ok(!fits(game.story, game.state, "party"));
  assert.ok(game.do("alter", "party"));
  assert.equal(game.do("alter", "party"), null);
  assert.ok(game.do("wear", "party"));
  assert.deepEqual(barsTo({ apart: 5 }, { t: 40, e: 50 }), [{ id: "apart", way: "over", limit: 5, at: 10 }]);
});

test("a day off is six outings, and a job is one of them", () => {
  const game = at(new Game(dressedUp()).start());
  assert.deepEqual([0, 1, 2, 3, undefined].map((hits) => wage({ pay: 40000 }, hits)), [28000, 34000, 40000, 50000, 40000]);
  const first = game.do("work", "haul", 3);
  assert.deepEqual([first.pay, first.line], [50000, "One."]);
  assert.equal(game.do("work", "haul"), null, "once a visit");
  assert.deepEqual([game.state.purse, game.state.meters.level.t, game.state.meters.bond.taeo], [80000, 41, 31]);
  assert.ok(game.do("buy", "beret"));
  assert.ok(game.do("leave"));
  assert.deepEqual([game.view.free.part, game.view.free.left, game.view.free.place], ["e", 5, undefined]);
  at(game);
  assert.equal(game.do("work", "haul"), null, "and once a day off");
  for (let left = 5; left > 1; left -= 1) assert.ok(game.do("leave") && game.do("go", "home", 0));
  assert.ok(game.do("leave"));
  assert.equal(game.view.free.left, 0);
  assert.equal(game.do("go", "home", 0), null, "the days are over");
  game.advance();
  assert.ok(!game.view.free);
  assert.deepEqual(game.state.play.beats.map(({ text }) => text), ["Two.", "A beret.", "Rich."]);
  assert.equal(game.do("buy", "knit"), null, "and the shops are shut");
  assert.ok(game.do("off", "head"), "but they can still get changed");
});

test("something happens when you get there, and then you're still there", () => {
  const game = at(new Game(dressedUp()).start());
  game.do("leave");
  assert.equal(game.do("go", "park", 7).met, "cat");
  assert.deepEqual([game.state.scene, game.state.label, game.view.free], ["cat", "One", null]);
  assert.equal(game.view.choices[0].chance, 48);
  const missed = game.choose(0, 90);
  assert.deepEqual([missed.missed, game.view.beat.text, game.state.meters.level.t], [true, "It bites.", 41]);
  game.advance();
  assert.deepEqual([game.view.free.place.id, game.view.bg, game.view.stage.map(({ id }) => id)], ["park", "bank", ["you", "nari"]]);
  assert.ok(game.do("act", "sit"));
  assert.equal(game.do("act", "sit"), null, "that's this visit gone");
  const won = game.do("act", "claw", 1);
  assert.deepEqual([won.got, game.state.owned.beret, game.state.done.claw, game.state.purse], ["beret", 1, 1, 36900]);
  assert.ok(game.do("leave"));
  assert.equal(game.do("go", "park", 0), null, "it's shut at night");
  const copy = new Game(game.story);
  assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
  assert.deepEqual([copy.save(), copy.history.length], [game.save(), game.history.length]);
});

test("what's in the bag, the post, and presents", () => {
  const game = at(new Game(dressedUp()).start());
  assert.ok(game.do("buy", "coffee") && game.do("buy", "coffee"));
  assert.equal(game.do("use", "coffee").line, "Hot.");
  assert.equal(game.state.meters.level.t, 43);
  assert.deepEqual([game.do("give", "coffee").line, game.state.owned.coffee, game.state.meters.heart.taeo], ["Thanks.", undefined, 5]);
  assert.ok(game.do("order", "chain"));
  assert.equal(game.state.owned.chain, undefined);
  for (let part = 0; part < 3; part += 1) assert.ok(game.do("leave") && game.do("go", "home", 0));
  assert.deepEqual([game.state.owned.chain, game.state.arrived, game.state.meters.level.t], [1, ["chain"], 40], "it's morning: the coffee's gone, and the post's here");
});

test("a haircut's a haircut", () => {
  const game = new Game(dressedUp()).start();
  assert.ok(game.do("hair", "long"), "the first is free, wherever you are");
  assert.deepEqual([game.state.flags, game.state.purse, game.state.meters.level], [{ hair_long: 1 }, 30000, { t: 40, e: 40 }]);
  assert.equal(game.do("hair", "short"), null, "the second isn't");
  at(game);
  assert.ok(game.do("hair", "short") && game.do("dye", "rose"));
  assert.deepEqual([game.state.flags, game.state.purse], [{ hair_short: 1, dye_rose: 1 }, 25000], "there's one of each at a time");
  assert.deepEqual([bodyOf(game.state).hair, bodyOf(game.state).dye], ["short", "rose"]);
  assert.ok(game.do("leave"));
  assert.equal(game.do("hair", "mid"), null, "not out on the street");
  game.state.flags.treat_hair = 1;
  assert.ok(game.do("hair", "mid"), "unless somebody's treating you");
  assert.deepEqual([game.state.flags, game.state.purse], [{ hair_mid: 1, dye_rose: 1 }, 25000], "once");
});

test("a save made at the map opens at the map", () => {
  const game = new Game(dressedUp()).start();
  while (!game.view.free) assert.ok(game.advance());
  const save = JSON.parse(JSON.stringify(game.save()));
  delete save.path;
  const later = new Game(dressedUp());
  assert.ok(later.load(save));
  assert.ok(later.view.free);
});

test("falling for somebody takes points, their type, and a step at a time", () => {
  const game = at(new Game(dressedUp()).start());
  const { people: [taeo, nari] } = game.story.romance;
  const why = (person, step) => wants(game.story, game.state, person, step).map((one) => one.why);
  assert.deepEqual(why(taeo, "date"), ["points"]);
  assert.deepEqual([talkWorth(taeo, game.state, 0), talkWorth(taeo, game.state, 1), talkWorth(taeo, game.state, 2)], [9, 4, 6], "he likes to be led");
  assert.equal(game.do("talk", "taeo", 0).line, "Lead.");
  assert.equal(game.do("talk", "taeo", 0), null, "once a visit");
  assert.equal(game.do("night", "taeo"), null, "they haven't been out");
  assert.ok(game.do("date", "taeo_out"));
  assert.equal(game.state.scene, "taeo_date");
  through(game);
  assert.deepEqual([game.view.free.place.id, game.about[0].who, game.state.ties.taeo, game.state.meters.heart.taeo], ["park", "taeo", 1, 27]);
  assert.deepEqual(why(taeo, "night"), ["late"]);
  game.do("leave");

  // One night. The rest take more points.
  assert.ok(game.do("night", "taeo").dark);
  through(game);
  assert.deepEqual([game.view.free.part, game.view.free.left, game.view.free.place, game.state.ties.taeo], ["d", 3, undefined, 2]);
  assert.ok(game.do("official", "taeo"));
  through(game);
  assert.deepEqual([game.state.ties.taeo, why(taeo, "marry")], [4, ["rings"]]);
  assert.ok(game.do("end", "nari") === null && game.do("marry", "taeo") === null);
  game.do("go", "home", 0);
  assert.ok(game.do("buy", "rings") && game.do("marry", "taeo"));
  through(game);
  assert.deepEqual([game.state.ties.taeo, game.state.owned.rings, game.view.free.left], [5, undefined, 0]);
  assert.ok(passes("married & partners == 1 & with.taeo == 5 & heart.taeo >= 50", game.state));
  assert.deepEqual(outcomes(game.story, game.state), [{ who: "taeo", tie: 5, line: "Married." }]);

  // As many as you like, but you can only marry one of them.
  Object.assign(game.state, { ties: { taeo: 5, nari: 4 }, owned: { ...game.state.owned, rings: 1 }, meters: { ...game.state.meters, heart: { taeo: 90, nari: 90 } } });
  assert.deepEqual(why(nari, "marry"), ["married"]);
  assert.equal(game.do("end", "taeo"), null, "there's a form for that");
  const copy = new Game(game.story);
  assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
  assert.deepEqual(copy.state.ties, { taeo: 5, nari: 4 });
});

test("back passes over what was done at a place, and undoes it by leaving", () => {
  const game = at(new Game(dressedUp()).start());
  game.do("buy", "beret");
  game.do("leave");
  at(game);
  game.do("work", "haul");
  game.back();
  assert.deepEqual([game.view.free.place, game.state.purse, game.state.owned.beret], [undefined, 29000, 1]);
  game.back();
  assert.deepEqual([game.view.free.place.id, game.state.worn.head], ["home", "beret"]);
  while (game.back());
  assert.deepEqual([game.state.purse, game.state.owned.beret], [30000, undefined]);
});

test("what stops fitting comes off when the chapter changes", () => {
  const open = dressedUp();
  open.scenes.two.enter = [{ effects: { level: { e: -30 } } }];
  open.scenes.two.next = "later";
  open.scenes.later = { label: "Three", text: "Later.", next: "three" };
  const game = at(new Game(open).start());
  for (const [verb, id] of [["buy", "knit"], ["buy", "party"], ["wear", "party"], ["buy", "beret"]]) assert.ok(game.do(verb, id), `${verb} ${id}`);
  game.advance();
  while (game.state.scene === "two") game.advance();
  assert.deepEqual([game.state.worn, game.state.shed], [{ top: "tee", head: "beret" }, ["party"]]);
});

test("everything in the wardrobe can be shown, on anyone", () => {
  const { wardrobe } = loadStory();
  for (const item of wardrobe.items) {
    assert.ok(SLOTS[item.slot] || item.slot === "bag");
    for (const [from, t, e] of [["start_m", 90, 5], ["start_f", 5, 90], ["start_a", 50, 50]]) {
      const drawing = tile(item, bodyOf({ flags: { [from]: 1 }, meters: { level: { t, e } }, worn: {} }));
      assert.ok(!/NaN|undefined|Infinity/.test(drawing), item.id);
      assert.match(drawing, /<image href="assets\/art\/garam\//, `${item.id} shows`);
    }
  }
});

test("saves bring back what was bought, worn and earned", () => {
  const real = loadStory();
  for (let seed = 1; seed <= 25; seed += 1) {
    const roll = random(seed);
    const seen = {};
    const { game } = playthrough(real, (choices) => choices[Math.floor(roll() * choices.length)], outing(real, { sweethearts: real.romance.people.map(({ who }) => who) }, roll, seen), roll);
    assert.ok(Object.keys(seen.bought || {}).length && Object.keys(seen.met).length, "they went out");
    if (seed % 2) game.rewind(Math.floor(roll() * game.history.length));
    const copy = new Game(real);
    assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
    assert.deepEqual(copy.save(), game.save());
    assert.deepEqual(copy.transcript(), game.transcript());
    assert.equal(copy.history.length, game.history.length);
    // Nobody's wearing anything that they don't own.
    for (const [slot, id] of Object.entries(game.state.worn)) assert.ok(game.state.owned[id] && itemOf(real, id).slot === slot, `${slot}: ${id}`);
  }
});

test("a save from an edited story still opens at the right scene", () => {
  const game = new Game(story()).start();
  game.advance();
  game.choose(0);
  game.advance();
  game.advance();
  const save = JSON.parse(JSON.stringify(game.save()));
  const edited = story();
  edited.scenes.one.choices.shift();
  const later = new Game(edited);
  assert.ok(later.load(save));
  assert.equal(later.state.scene, "two");
  assert.equal(later.state.meters.bond.taeo, 40);
  assert.equal(later.load({ scene: "gone" }), false);
});

test("the checker finds what would break a story", () => {
  assert.deepEqual(checkStory(story()).filter(({ level }) => level === "error"), []);
  const broken = story();
  broken.scenes.one.choices[0].next = "nowhere";
  broken.scenes.two.text = "[if a &] Hm.\n@bg moon\nTaeo (furious): “No.”";
  broken.scenes.two.next = [{ to: "three", if: "quick" }];
  const messages = checkStory(broken).filter(({ level }) => level === "error").map(({ message }) => message).join("\n");
  const undressed = dressedUp();
  assert.deepEqual(checkStory(undressed).filter(({ level }) => level === "error"), []);
  undressed.wardrobe.items.push({ id: "cape", slot: "top", name: "Cape", shop: "iron", price: 0, needs: { e: [60, 100] } });
  undressed.wardrobe.jobs[1].no = "";
  const holes = checkStory(undressed).filter(({ level }) => level === "error").map(({ message }) => message).join("\n");
  for (const expected of [/hasn't been painted/, /no price/, /can't be worn by anyone who can get into the shop/, /when it's too big/, /when they won't have you/]) assert.match(holes, expected);
  for (const expected of [/nowhere/, /missing/, /moon/, /furious/, /Every way out/]) assert.match(messages, expected);
});
