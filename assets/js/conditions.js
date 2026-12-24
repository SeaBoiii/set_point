// The small language that conditions are written in. No DOM: see engine.js.
//
//   flag   !flag   seen.scene   level.t >= 60   level.t > level.e   corner.both
//   worn.pearls   worn.count >= 3   owned.candle   purse >= 50000
//   lead.t >= 15 (how far T is above E)   been.park   did.dance >= 2   from.musoe   met >= 10   ticks >= 5   part.n
//   count.ally >= 5 (how many flags start with ally_)   relief >= 6 (how often they've done what Saem asked)
//   heart.nari >= 25   with.nari >= 4 (1 been out, 2 one night, 3 more, 4 official, 5 married)   partners >= 2   married
//   a & (b | !c)

import { cornerOf } from "./body.js";
import { partOf } from "./city.js";

const TOKEN = /\s*(?:(>=|<=|==|!=|[<>&|!()])|(-?\d+(?:\.\d+)?)|([A-Za-z_][\w.-]*))/y;
const conditionCache = new Map();

function tokenize(source) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  const text = source.trimEnd();
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match) throw new Error(`Can't read “${text.slice(at).trim()}”`);
    const [, op, number, name] = match;
    tokens.push(op ? { op } : number ? { number: Number(number) } : { name });
  }
  return tokens;
}

/** Parse a condition into a tree. Throws an Error with a readable message. */
export function parseCondition(source) {
  if (conditionCache.has(source)) return conditionCache.get(source);
  const tokens = tokenize(source);
  let at = 0;
  const accept = (op) => tokens[at]?.op === op && ++at;
  const chain = (op, next) => {
    const parts = [next()];
    while (accept(op)) parts.push(next());
    return parts.length === 1 ? parts[0] : { kind: op === "&" ? "all" : "any", parts };
  };
  const either = () => chain("|", both);
  const both = () => chain("&", unary);
  const unary = () => {
    if (accept("!")) return { kind: "not", part: unary() };
    if (accept("(")) {
      const inner = either();
      if (!accept(")")) throw new Error("A bracket isn't closed");
      return inner;
    }
    const left = operand();
    const op = tokens[at]?.op;
    if (["<", ">", "<=", ">=", "==", "!="].includes(op)) {
      at += 1;
      return { kind: "compare", op, left, right: operand() };
    }
    return { kind: "truthy", value: left };
  };
  const operand = () => {
    const token = tokens[at++];
    if (!token || token.op) throw new Error("Something is missing from this condition");
    return token;
  };
  if (!tokens.length) throw new Error("This condition is empty");
  const tree = either();
  if (at < tokens.length) throw new Error(`Didn't expect “${Object.values(tokens[at])[0]}” here`);
  conditionCache.set(source, tree);
  return tree;
}

/** Every flag, scene and meter name that a condition mentions. */
export function conditionNames(source) {
  const names = [];
  const visit = (node) => {
    if (node.parts) node.parts.forEach(visit);
    if (node.part) visit(node.part);
    for (const side of [node.value, node.left, node.right]) if (side?.name) names.push(side.name);
  };
  visit(parseCondition(source));
  return names;
}

/** What the city keeps count of: strangers met, doors that stayed shut, shifts worked, and so on. */
export const TALLIES = ["met", "turned", "worked", "gifts", "looked", "danced", "claw_won", "dates", "nights", "relief", "dared"];
/** The same, by name: been.park, did.dance, from.musoe */
export const COUNTED = ["been", "did", "from"];

function lookup(token, state) {
  if ("number" in token) return token.number;
  const [head, ...rest] = token.name.split(".");
  const key = rest.join(".");
  if (head === "seen" && key) return state.seen[key] ? 1 : 0;
  if (head === "corner" && key) return state.meters.level && cornerOf(state.meters.level) === key ? 1 : 0;
  if (token.name === "worn.count") return Object.keys(state.worn || {}).length;
  if (head === "worn" && key) return Object.values(state.worn || {}).includes(key) ? 1 : 0;
  if (head === "owned" && key) return state.owned?.[key] || 0;
  if (head === "count" && key) return Object.keys(state.flags).filter((flag) => flag.startsWith(`${key}_`)).length;
  if (head === "part" && key) return partOf(state.clock || 0) === key ? 1 : 0;
  if (head === "lead" && key) return (state.meters.level[key] - state.meters.level[key === "t" ? "e" : "t"]) || 0;
  if (head === "with" && key) return state.ties?.[key] || 0;
  if (token.name === "partners") return Object.values(state.ties || {}).filter((tie) => tie >= 4).length;
  if (token.name === "married") return Object.values(state.ties || {}).includes(5) ? 1 : 0;
  if (token.name === "purse") return state.purse || 0;
  if (token.name === "ticks") return Object.keys(state.done || {}).length;
  if (TALLIES.includes(token.name) || (key && COUNTED.includes(head))) return state.tally?.[token.name] || 0;
  if (key && state.meters[head]) {
    const values = state.meters[head];
    if (key in values) return values[key];
    const all = Object.values(values);
    if (key === "sum") return all.reduce((a, b) => a + b, 0);
    if (key === "max") return Math.max(0, ...all);
    if (key === "min") return all.length ? Math.min(...all) : 0;
    return 0;
  }
  return state.flags[token.name] ? 1 : 0;
}

const COMPARE = {
  "<": (a, b) => a < b,
  ">": (a, b) => a > b,
  "<=": (a, b) => a <= b,
  ">=": (a, b) => a >= b,
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
};

function evaluate(node, state) {
  switch (node.kind) {
    case "all": return node.parts.every((part) => evaluate(part, state));
    case "any": return node.parts.some((part) => evaluate(part, state));
    case "not": return !evaluate(node.part, state);
    case "compare": return COMPARE[node.op](lookup(node.left, state), lookup(node.right, state));
    default: return Boolean(lookup(node.value, state));
  }
}

/** True when there is no condition, or when it holds. A broken one never holds. */
export function passes(condition, state) {
  if (!condition) return true;
  try {
    return evaluate(parseCondition(condition), state);
  } catch {
    return false;
  }
}
