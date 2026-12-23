import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, conditionNames, parseCondition, parseScript, passes } from "../assets/js/engine.js";
import { checkStory } from "../assets/js/check.js";
import { bodyOf, cornerOf, describe, shapeOf } from "../assets/js/body.js";
import { chart } from "../assets/js/art/chart.js";
import { piece, portrait } from "../assets/js/art/portraits.js";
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
/** The same story, with somewhere to work and somewhere to spend it. */
const dressedUp = () => {
  const open = story();
  open.meters.level = { t: 40, e: 40 };
  open.scenes.one = { label: "One", text: "A day off.", free: 2, next: "two" };
  open.scenes.two = { label: "Two", bg: "flat", text: "Two.\n[if worn.beret] A beret.\n[if purse > 50000] Rich.", next: "three" };
  open.wardrobe = {
    purse: 30000,
    tailor: { fee: 5000 },
    hair: { fee: 5000, cuts: { short: "Short", mid: "Middling", long: "Long" } },
    shops: [{ id: "all", name: "All", door: {} }, { id: "iron", name: "Iron", door: { e: [0, 42] }, shut: "No." }],
    jobs: [
      { id: "haul", name: "Haul", bg: "flat", pay: 40000, effects: { level: { t: 1 }, bond: { taeo: 1 } }, lines: ["One.", "Two."] },
      { id: "calm", name: "Calm", bg: "flat", pay: 50000, needs: { e: [44, 100] }, no: "Not you.", lines: ["Three."] },
    ],
    items: [
      { id: "tee", slot: "top", name: "T-shirt" },
      { id: "knit", slot: "top", name: "Knit", shop: "all", price: 20000, lift: { t: -1, e: 4 } },
      { id: "beret", slot: "head", name: "Beret", shop: "all", price: 1000, lift: { e: 1 } },
      { id: "party", slot: "top", name: "Party", shop: "all", price: 4000, lift: { t: -2, e: 5 }, needs: { e: [44, 100] }, loose: "Too big." },
      { id: "chain", slot: "neck", name: "Chain", shop: "iron", price: 1000, lift: { t: 2 } },
    ],
  };
  return open;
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
    const drawing = portrait("you", { body });
    assert.ok(!/NaN|undefined|Infinity/.test(drawing), `${from} at ${t} and ${e} can be drawn`);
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
  assert.deepEqual(game.choose(0), [{ id: "t", meter: "level", delta: 10 }, { id: "e", meter: "level", delta: -50 }, { id: "taeo", meter: "bond", delta: 10 }]);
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
  const game = new Game(dressedUp()).start();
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
  const full = new Game(high).start();
  full.do("buy", "knit");
  assert.equal(full.state.meters.level.e, 100);
  full.do("off", "top");
  assert.equal(full.state.meters.level.e, 99);
});

test("doors, zips and jobs go by the levels, clothes and all", () => {
  const game = new Game(dressedUp()).start();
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

test("a day off stays put until it's over, and pays by the shift", () => {
  const game = new Game(dressedUp()).start();
  assert.ok(game.view.free);
  assert.deepEqual([0, 1, 2, 3, undefined].map((hits) => wage({ pay: 40000 }, hits)), [28000, 34000, 40000, 50000, 40000]);
  const first = game.do("work", "haul", 3);
  assert.deepEqual([first.pay, first.line], [50000, "One."]);
  assert.equal(game.do("work", "haul").line, "Two.");
  assert.equal(game.do("work", "haul"), null, "two days, two shifts");
  assert.deepEqual([game.state.purse, game.state.meters.level.t, game.state.meters.bond.taeo], [120000, 42, 32]);
  assert.ok(game.do("hair", "long").state.flags.hair_long);
  assert.equal(game.do("hair", "long"), null);
  game.do("buy", "beret");
  game.advance();
  assert.ok(!game.view.free);
  assert.deepEqual(game.state.play.beats.map(({ text }) => text), ["Two.", "A beret.", "Rich."]);
  assert.equal(game.do("work", "haul"), null, "the day's over");
  assert.equal(game.do("buy", "knit"), null, "and the shops are shut");
  assert.ok(game.do("off", "head"), "but they can still get changed");
});

test("back rereads a day off without undoing it", () => {
  const open = dressedUp();
  open.scenes.one.text = "A day off.\nTwo of them.\nGo on, then.";
  const game = new Game(open).start();
  game.advance();
  assert.equal(game.do("work", "haul"), null, "the day hasn't begun");
  game.advance();
  assert.ok(game.do("work", "haul") && game.do("buy", "beret"));
  game.back();
  game.back();
  assert.deepEqual([game.state.i, game.state.shifts, game.state.purse, game.state.worn.head], [0, 1, 69000, "beret"]);
  assert.ok(game.do("off", "head"));
  for (const steps of [0, 1, 1, 1]) {
    for (let step = 0; step < steps; step += 1) game.advance();
    const copy = new Game(open);
    assert.ok(copy.load(JSON.parse(JSON.stringify(game.save()))));
    assert.deepEqual([copy.save(), copy.history.length], [game.save(), game.history.length]);
  }
  while (game.back());
  assert.deepEqual([game.state.purse, game.state.owned.beret], [69000, 1], "the first scene's as far as it goes");
});

test("what stops fitting comes off when the chapter changes", () => {
  const open = dressedUp();
  open.scenes.two.enter = [{ effects: { level: { e: -30 } } }];
  open.scenes.two.next = "later";
  open.scenes.later = { label: "Three", text: "Later.", next: "three" };
  const game = new Game(open).start();
  for (const [verb, id] of [["buy", "knit"], ["buy", "party"], ["wear", "party"], ["buy", "beret"]]) assert.ok(game.do(verb, id), `${verb} ${id}`);
  game.advance();
  while (game.state.scene === "two") game.advance();
  assert.deepEqual([game.state.worn, game.state.shed], [{ top: "tee", head: "beret" }, ["party"]]);
});

test("everything in the wardrobe can be drawn, on anyone", () => {
  const { wardrobe } = loadStory();
  for (const item of wardrobe.items) {
    assert.ok(SLOTS[item.slot]);
    const bare = piece({ id: "", slot: item.slot });
    for (const [from, t, e] of [["start_m", 90, 5], ["start_f", 5, 90], ["start_a", 50, 50]]) {
      const drawing = piece(item, bodyOf({ flags: { [from]: 1 }, meters: { level: { t, e } }, worn: {} }));
      assert.ok(!/NaN|undefined|Infinity/.test(drawing), item.id);
      if (item.id !== "tee") assert.notEqual(drawing.length, bare.length, `${item.id} shows`);
    }
  }
});

test("saves bring back what was bought, worn and earned", () => {
  const real = loadStory();
  for (let seed = 1; seed <= 25; seed += 1) {
    const roll = random(seed);
    const seen = {};
    const { game } = playthrough(real, (choices) => choices[Math.floor(roll() * choices.length)], outing(real, () => 0, roll, seen));
    assert.ok(Object.keys(seen.bought || {}).length, "they went shopping");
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
  for (const expected of [/hasn't been drawn/, /no price/, /can't be worn by anyone who can get into the shop/, /when it's too big/, /when they won't have you/]) assert.match(holes, expected);
  for (const expected of [/nowhere/, /missing/, /moon/, /furious/, /Every way out/]) assert.match(messages, expected);
});
