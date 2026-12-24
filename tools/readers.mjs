// A share of the readers for check.mjs, which starts one of these on every processor.
import { parentPort, workerData } from "node:worker_threads";
import { cornerOf } from "../assets/js/body.js";
import { outing, playthrough, random } from "./lib.mjs";

const { story, runs, from, step } = workerData;
const seen = {};
const wrong = [];
// Each reader has a start, a way of choosing, and something they want to do
// at the end. A quarter of them change their minds half way through.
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
const lovers = story.romance.people.map(({ who }) => who);
for (let run = from; run < runs; run += step) {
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
    if (closes && choices.some(({ next }) => next === "w12_down")) return choices.find(({ next }) => next === "w12_down");
    // Somebody who's after somebody rings them, and has them wait. If there are two, sometimes it's both.
    const both = sweethearts.length > 1 && roll() < 0.4 && choices.find(({ next }) => next === "end_all");
    if (both) return both;
    const loved = choices.filter(({ next }) => sweethearts.some((who) => next?.endsWith(`_${who}`)));
    if (loved.length && roll() < 0.8) return loved[Math.floor(roll() * loved.length)];
    if (sweethearts.length && choices.every(({ set }) => set?.some((flag) => /^(with|sure)_/.test(flag)))) return choices[Math.floor(roll() * choices.length)];
    const score = taken < 13 ? first : second;
    if (roll() > loyal || score === manners[4]) return choices[Math.floor(roll() * choices.length)];
    return choices.map((choice) => [score(choice) + roll() * 0.5, choice]).sort((a, b) => b[0] - a[0])[0][1];
  }, rest, roll);
  for (const tie of Object.values(game.state.ties)) (seen.ties ||= {})[tie] = (seen.ties[tie] || 0) + 1;
  const official = Object.values(game.state.ties).filter((tie) => tie >= 4).length;
  if (official > 1) (seen.ties.many ||= 0, seen.ties.many += 1);
  if (Object.values(game.state.ties).filter((tie) => tie === 5).length > 1) wrong.push("somebody married twice");
  endings[ending][start] += 1;
  const corner = cornerOf(game.state.meters.level);
  corners[corner] = (corners[corner] || 0) + 1;
  lengths.push(beats);
}
parentPort.postMessage({ seen, wrong, endings, corners, lengths });
