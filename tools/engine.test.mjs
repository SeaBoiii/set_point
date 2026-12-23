import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, conditionNames, parseCondition, parseScript, passes } from "../assets/js/engine.js";
import { checkStory } from "../assets/js/check.js";
import { bodyOf, cornerOf, describe, shapeOf } from "../assets/js/body.js";
import { chart } from "../assets/js/art/chart.js";
import { portrait } from "../assets/js/art/portraits.js";
import { loadStory, playthrough, random, root } from "./lib.mjs";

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
  for (const expected of [/nowhere/, /missing/, /moon/, /furious/, /Every way out/]) assert.match(messages, expected);
});
