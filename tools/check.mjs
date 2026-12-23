#!/usr/bin/env node
// node tools/check.mjs            check data/story.json, then play it 2,400 times
//   --notes                      also list flags that nothing asks about
// Fails on anything that would break a playthrough, on an ending that no one can
// reach from one of the three starts, and on a file that offline play would miss.

import { checkStory } from "../assets/js/check.js";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { PEOPLE, portraitFiles, wardrobeFiles } from "../assets/js/art/portraits.js";
import { SCENERY, painting, scenery, sketch } from "../assets/js/art/scenery.js";
import { LEVEL_INKS, cornerOf } from "../assets/js/body.js";
import { loadStory, outing, playthrough, random } from "./lib.mjs";

const options = process.argv.slice(2);
const story = loadStory(options.find((option) => !option.startsWith("--")));
let failed = false;
const fail = (message) => {
  failed = true;
  console.log(`error   ${message}`);
};

const findings = checkStory(story);
for (const level of ["error", "warning", ...(options.includes("--notes") ? ["note"] : [])]) {
  for (const { scene, message } of findings.filter((finding) => finding.level === level)) {
    console.log(`${level.padEnd(8)}${scene ? `${scene}: ` : ""}${message}`);
    failed ||= level === "error";
  }
}

// Text has to be readable on every place's inks (WCAG AA), and so do the two
// colours of the levels, which have a light and a dark version of their own.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};
for (const { id } of SCENERY) {
  const { band, ...inks } = scenery(id).inks;
  const light = luminance(band) > 0.4;
  const levels = LEVEL_INKS[light ? "day" : "night"];
  for (const [name, colour] of Object.entries({ ...inks, ...levels })) {
    const ratio = contrast(band, colour);
    const needed = name === "ink" ? 7 : 4.5;
    if (ratio < needed) fail(`${id}: ${name} on band is ${ratio.toFixed(1)}:1, and needs ${needed}:1`);
  }
}

// Everything the player loads has to be there, and be listed for offline play.
const root = new URL("../", import.meta.url);
const offline = new Set(runInNewContext(`${readFileSync(new URL("sw.js", root), "utf8")}; FILES`, { self: { addEventListener() {} } }));
for (const file of offline) if (!existsSync(new URL(file, root))) fail(`${file} is missing`);
const wanted = new Set(["index.html", ...PEOPLE.flatMap((id) => portraitFiles(id)), ...wardrobeFiles(), ...SCENERY.flatMap(({ id }) => [sketch(id), painting(id)])]);
for (const file of wanted) {
  if (!existsSync(new URL(file, root))) {
    if (!offline.has(file)) fail(`${file} is missing`);
    continue;
  }
  if (!offline.has(file)) fail(`sw.js doesn't list ${file}, so it won't be there offline`);
  if (!/\.(js|css|html|webmanifest)$/.test(file)) continue;
  const source = readFileSync(new URL(file, root), "utf8");
  const links = file.endsWith(".js") ? /(?:from|import\()\s*["'](\.[^"']+)["']/g : file.endsWith(".css") ? /url\(["']?([^"')]+\.woff2)/g : /(?:href|"src"|src)(?:=|:\s*)"(?!https?:|data:|#)([^"]+\.\w+)"/g;
  for (const [, link] of source.matchAll(links)) wanted.add(new URL(link, new URL(file, "http://x/")).pathname.slice(1));
}

for (const folder of ["people", "garam"]) for (const name of readdirSync(new URL(`assets/art/${folder}`, root))) if (!wanted.has(`assets/art/${folder}/${name}`)) fail(`assets/art/${folder}/${name} is never shown`);

const seen = {};
if (!failed) {
  // Each reader has a start, a way of choosing, and something they want to do
  // at the end. A quarter of them change their minds half way through.
  const runs = 2400;
  const starts = ["start_m", "start_f", "start_a"];
  const pull = (choice, id) => choice.effects?.level?.[id] || 0;
  const manners = [
    (c) => pull(c, "t") - pull(c, "e"),
    (c) => pull(c, "e") - pull(c, "t"),
    (c) => Math.min(pull(c, "t"), pull(c, "e")),
    (c) => -pull(c, "t") - pull(c, "e"),
    () => 0,
  ];
  const endings = Object.fromEntries(Object.entries(story.scenes).filter(([, scene]) => scene.ending).map(([id]) => [id, { start_m: 0, start_f: 0, start_a: 0 }]));
  const corners = {};
  const lengths = [];
  const outings = [];
  const lovers = story.romance.people.map(({ who }) => who);
  for (let run = 0; run < runs; run += 1) {
    const roll = random(run + 1);
    const start = starts[run % 3];
    const first = manners[Math.floor(roll() * manners.length)];
    const second = roll() < 0.25 ? manners[Math.floor(roll() * manners.length)] : first;
    const loyal = 0.5 + roll() * 0.5;
    const closes = roll() < 0.6;
    // Three in four go out on their days off, for things that pull the way they
    // lean. Half of those are after somebody, or after two or three of them.
    const taste = ({ lift = {} }) => (first === manners[4] ? 0 : first({ effects: { level: { t: 0, e: 0, ...lift } } }));
    const sweethearts = roll() < 0.5 ? [] : lovers.map((who) => [roll(), who]).sort((x, y) => x[0] - y[0]).slice(0, 1 + Math.floor(roll() * 3)).map(([, who]) => who);
    const out = roll() < 0.75;
    const rest = out ? outing(story, { taste, sweethearts, busy: 0.8 + roll() * 0.2 }, roll, seen) : undefined;
    let taken = 0;
    const { game, ending, beats } = playthrough(story, (choices) => {
      taken += 1;
      const begin = choices.find(({ set }) => set?.includes(start));
      if (begin) return begin;
      if (closes && choices.some(({ next }) => next === "w12_lock")) return choices.find(({ next }) => next === "w12_lock");
      const score = taken < 13 ? first : second;
      if (roll() > loyal || score === manners[4]) return choices[Math.floor(roll() * choices.length)];
      return choices.map((choice) => [score(choice) + roll() * 0.5, choice]).sort((a, b) => b[0] - a[0])[0][1];
    }, rest, roll);
    if (out) outings.push(Object.entries(game.state.tally).reduce((sum, [id, times]) => sum + (id.startsWith("been.") || id === "dates" || id === "nights" ? times : 0), 0));
    for (const tie of Object.values(game.state.ties)) (seen.ties ||= {})[tie] = (seen.ties[tie] || 0) + 1;
    const official = Object.values(game.state.ties).filter((tie) => tie >= 4).length;
    if (official > 1) (seen.ties.many ||= 0, seen.ties.many += 1);
    if (Object.values(game.state.ties).filter((tie) => tie === 5).length > 1) fail("somebody married twice");
    endings[ending][start] += 1;
    const corner = cornerOf(game.state.meters.level);
    corners[corner] = (corners[corner] || 0) + 1;
    lengths.push(beats);
  }
  lengths.sort((a, b) => a - b);
  console.log(`\n${Object.keys(story.scenes).length} scenes. ${runs} playthroughs, about ${lengths[runs / 2]} lines each.`);
  console.log(`Where the levels finish: ${Object.entries(corners).map(([corner, count]) => `${corner} ${Math.round((count / runs) * 100)}%`).join(", ")}.\n`);
  console.log("   male female  zero");
  for (const [id, counts] of Object.entries(endings).sort(([, a], [, b]) => b.start_m - a.start_m)) {
    console.log(`  ${starts.map((start) => String(counts[start]).padStart(5)).join(" ")}  ${story.scenes[id].title} (${id})`);
    for (const start of starts) if (!counts[start]) fail(`${id}: no playthrough reached this ending from ${start}`);
  }
}

if (Object.keys(seen).length) {
  const table = (group, list) => list.map(({ id, name }) => `${name} ${seen[group]?.[id] || 0}`).join(", ");
  const { items, jobs, shops } = story.wardrobe;
  const { acts, places } = story.city;
  const sold = items.filter((item) => item.shop);
  const meetings = Object.keys(story.scenes).filter((id) => story.scenes[id].at);
  console.log(`\nBeen to: ${table("been", places)}.`);
  console.log(`Bought: ${table("bought", sold)}.`);
  console.log(`Worked: ${table("worked", jobs)}.`);
  console.log(`Doors that were shut: ${shops.map(({ id, name }) => `${name} ${Math.round((100 * (seen.shut?.[id] || 0)) / ((seen.shut?.[id] || 0) + (seen.open?.[id] || 0)))}%`).join(", ")}.`);
  console.log(`Met: ${meetings.map((id) => `${id} ${seen.met?.[id] || 0}`).join(", ")}.`);
  console.log(`Official: ${story.romance.people.map(({ who }) => `${who} ${seen.official?.[who] || 0}`).join(", ")}. More than one at once: ${seen.ties?.many || 0}.`);
  console.log(`Married: ${story.romance.people.map(({ who }) => `${who} ${seen.married?.[who] || 0}`).join(", ")}.`);
  for (const [list, group, what] of [
    [places, "been", "nobody ever went there"], [sold, "bought", "nobody ever bought it"], [jobs, "worked", "nobody ever did this job"], [acts, "did", "nobody ever did this"],
    [meetings.map((id) => ({ id, name: story.scenes[id].title })), "met", "this never happened to anybody"],
    [story.romance.people.flatMap(({ dates }) => dates), "dates", "nobody ever went out like this"],
    ...["nights", "official", "married"].map((group) => [story.romance.people.map(({ who }) => ({ id: who, name: who })), group, `${group}: nobody ever got this far`]),
  ]) for (const { id, name } of list) if (!seen[group]?.[id]) fail(`${name} (${id}): ${what}`);
}

console.log(failed ? "\nSomething needs fixing." : "\nAll good.");
process.exitCode = failed ? 1 : 0;
