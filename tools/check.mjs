#!/usr/bin/env node
// node tools/check.mjs            check data/story.json, then play it 2,400 times
//   --notes                      also list flags that nothing asks about
// Fails on anything that would break a playthrough, on an ending that no one can
// reach from one of the three starts, and on a file that offline play would miss.

import { checkStory } from "../assets/js/check.js";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { runInNewContext } from "node:vm";
import { Worker } from "node:worker_threads";
import { PEOPLE, outfitsOf, portraitFiles, wardrobeFiles } from "../assets/js/art/portraits.js";
import { SCENERY, painting, scenery, sketch } from "../assets/js/art/scenery.js";
import { LEVEL_INKS } from "../assets/js/body.js";
import { loadStory } from "./lib.mjs";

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
const wanted = new Set(["index.html", ...PEOPLE.flatMap((id) => ["", ...(id === "you" ? [] : outfitsOf(id))].flatMap((outfit) => portraitFiles(id, { outfit }))), ...wardrobeFiles(), ...SCENERY.flatMap(({ id }) => [sketch(id), painting(id)])]);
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

// Two totals of the same shape, however deep they go.
const add = (sum, more) => {
  for (const [key, value] of Object.entries(more)) sum[key] = typeof value === "object" ? add(sum[key] || {}, value) : (sum[key] || 0) + value;
  return sum;
};

const seen = {};
if (!failed) {
  const runs = 2400;
  const starts = ["start_m", "start_f", "start_a"];
  const step = Math.min(8, availableParallelism());
  const shares = await Promise.all(Array.from({ length: step }, (_, from) => new Promise((done, stop) => {
    new Worker(new URL("readers.mjs", import.meta.url), { workerData: { story, runs, from, step } }).once("message", done).once("error", stop);
  })));
  const endings = {};
  const corners = {};
  for (const share of shares) {
    share.wrong.forEach(fail);
    add(seen, share.seen);
    add(endings, share.endings);
    add(corners, share.corners);
  }
  const lengths = shares.flatMap((share) => share.lengths);
  lengths.sort((a, b) => a - b);
  console.log(`\n${Object.keys(story.scenes).length} scenes. ${runs} playthroughs, about ${lengths[runs / 2]} lines each.`);
  console.log(`Where the levels finish: ${Object.entries(corners).sort(([, a], [, b]) => b - a).map(([corner, count]) => `${corner} ${Math.round((count / runs) * 100)}%`).join(", ")}.\n`);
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
