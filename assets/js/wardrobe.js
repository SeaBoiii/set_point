// What Garam wears, and what it does. No DOM here: the engine, the drawings,
// the checker and the tests all use these rules.
//
// Clothes lift or lower the two levels for as long as they're on. The levels
// decide which doors open and which clothes will do up. The things themselves,
// the shops and the jobs are in data/story.json, under `wardrobe`.

export const SLOTS = { top: "Clothes", over: "Coat", head: "Head", face: "Face", lips: "Lips", ear: "Ears", neck: "Neck", under: "Underneath" };
/** Not worn, but carried: to use, or to give to somebody. */
export const BAG = "bag";
/** What's always there to fall back on. */
export const FIRST = "tee";

export const LOW = 0;
export const HIGH = 100;
export const clamp = (value) => Math.max(LOW, Math.min(HIGH, value));

export const itemOf = (story, id) => story.wardrobe?.items?.find((item) => item.id === id);
export const shopOf = (story, id) => story.wardrobe?.shops?.find((shop) => shop.id === id);
export const jobOf = (story, id) => story.wardrobe?.jobs?.find((job) => job.id === id);

/** Whether a shop has something. One that delivers can sell other shops' things, in `also`. */
export const sells = (shop, item) => Boolean(item) && (item.shop === shop.id || Boolean(shop.also?.includes(item.id)));

/** Everything that's on, added up: { t: 5, e: -1 } */
export function liftOf(story, worn) {
  const lift = { t: 0, e: 0 };
  for (const id of Object.values(worn || {})) {
    const item = itemOf(story, id);
    for (const level of ["t", "e"]) lift[level] += item?.lift?.[level] || 0;
  }
  return lift;
}

/** The levels as the tubes show them: the body's own, and what the clothes do. */
export const dressed = (base, lift) => ({ t: clamp(Math.round(base.t + lift.t)), e: clamp(Math.round(base.e + lift.e)) });

/**
 * What stands between these levels and a door, a zip or a job. `needs` is
 * { t: [low, high], e: [low, high], apart: most }, with any part left out.
 * Returns [{ id: "t", way: "under" | "over", limit, at }], empty if it's open.
 */
export function barsTo(needs, { t, e }) {
  const bars = [];
  for (const [id, at] of [["t", t], ["e", e]]) {
    const [low, high] = needs?.[id] || [LOW, HIGH];
    if (at < low) bars.push({ id, way: "under", limit: low, at });
    if (at > high) bars.push({ id, way: "over", limit: high, at });
  }
  if (needs?.apart !== undefined && Math.abs(t - e) > needs.apart) bars.push({ id: "apart", way: "over", limit: needs.apart, at: Math.abs(t - e) });
  return bars;
}

/** Whether something does up. Once Nari has let it out, it always does. */
export const fits = (story, state, id) => Boolean(state.altered?.[id]) || !barsTo(itemOf(story, id)?.needs, state.meters.level).length;

/** What a shift pays, with 0 to 3 good stops of the needle. No game is the plain wage. */
export const wage = (job, hits = 2) => Math.round((job.pay * [0.7, 0.85, 1, 1.25][Math.max(0, Math.min(3, hits))]) / 1000) * 1000;

export const won = (amount) => `₩${amount.toLocaleString("en-GB")}`;
