// What the two levels do to Garam. No DOM here: the portraits, the body page
// and the tests all read a body from this one place.
//
// Three things decide it: the start (`start_m`, `start_f` or `start_a`), the
// levels as they are now, and the changes that stay when the levels fall
// (`voice_low`, `chest`, `beard`).

const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));

// Where each start stands before either hormone has done anything, from 0 to 1.
const FRAMES = {
  m: { jaw: 0.6, shoulder: 0.7, neck: 0.66, brow: 0.52, lip: 0.34, eye: 0.44, chest: 0.05, skin: 0.4 },
  f: { jaw: 0.16, shoulder: 0.16, neck: 0.14, brow: 0.28, lip: 0.66, eye: 0.72, chest: 0.5, skin: 0.62 },
  a: { jaw: 0.38, shoulder: 0.4, neck: 0.38, brow: 0.42, lip: 0.5, eye: 0.6, chest: 0.05, skin: 0.5 },
};
const PER_T = { jaw: 0.46, shoulder: 0.42, neck: 0.42, brow: 0.48, lip: -0.22, eye: -0.2, chest: -0.05, skin: -0.34 };
const PER_E = { jaw: -0.36, shoulder: -0.12, neck: -0.2, brow: -0.18, lip: 0.36, eye: 0.3, chest: 0.12, skin: 0.4 };

// A cut and a colour are flags: hair_long, dye_rose. There's one of each at a time.
const worthOf = (flags, kind) => Object.keys(flags).find((flag) => flag.startsWith(`${kind}_`))?.slice(kind.length + 1);

/** Everything the drawing needs to know, from a game's state. */
export function bodyOf({ meters, flags, worn, hues }) {
  const { t = 20, e = 20 } = meters.level || {};
  const frame = flags.start_m ? "m" : flags.start_f ? "f" : "a";
  return {
    frame, t, e,
    voice: Boolean(flags.voice_low),
    chest: Boolean(flags.chest),
    beard: Boolean(flags.beard),
    hair: worthOf(flags, "hair") || { m: "short", f: "long", a: "mid" }[frame],
    dye: worthOf(flags, "dye") || "own",
    worn: worn || {},
    hues: hues || {},
  };
}

/** The shape of face and frame that a body comes to. Every value is near 0 to 1. */
export function shapeOf({ frame, t, e, chest, beard, voice }) {
  const [more, soft] = [clamp((t - 20) / 75), clamp((e - 20) / 75)];
  const shape = Object.fromEntries(Object.entries(FRAMES[frame]).map(([part, from]) => [part, clamp(from + PER_T[part] * more + PER_E[part] * soft, 0, 1.12)]));
  shape.lip = Math.max(shape.lip, 0.3);
  if (chest) shape.chest = Math.max(shape.chest, 0.5 + 0.5 * soft);
  shape.stubble = beard ? clamp((t - 30) / 60) : 0;
  shape.apple = voice ? clamp(shape.neck) : 0;
  // Nothing in either tube shows too: under the eyes, and in the colour.
  shape.flat = clamp((34 - Math.max(t, e)) / 24);
  return shape;
}

/** The two colours, for words on a light band and on a dark one. */
export const LEVEL_INKS = { day: { t: "#ad3a0c", e: "#0d6658" }, night: { t: "#ff9563", e: "#6fd9ba" } };

/**
 * Which corner somebody is in: "t", "e", "both", "low" or "even". The story asks
 * the same question with `corner.t`, `corner.both` and so on.
 */
export function cornerOf({ t, e }) {
  if (t >= 54 && e >= 54) return "both";
  if (t < 32 && e < 32) return "low";
  if (t >= 46 && t - e >= 12) return "t";
  if (e >= 46 && e - t >= 12) return "e";
  return "even";
}

/* ------------------------------------------------------------- in words */

const HEADLINES = { t: "Mostly quick", e: "Mostly long", both: "A great deal of both", low: "Hardly there", even: "Somewhere in the middle" };

/** What the levels feel like from inside, for the body page. */
export function describe(body) {
  const { t, e, frame, voice, chest } = body;
  const corner = cornerOf(body);
  const pick = (lines) => lines[corner] ?? lines.even;
  return {
    headline: HEADLINES[corner],
    lines: [
      ["Voice", voice
        ? frame === "m" && t < 50 ? "Low, as it always was." : t >= 50 ? "Low, with a cellar under it." : "Low. It stays low, whatever the numbers do."
        : t >= 40 ? "Cracks on the stairs." : "Where it's always been."],
      ["Skin", pick({ t: "Warmer and rougher. There's a spot coming.", e: "Soft. The light stays in it.", both: "A spot and a glow, on the same cheek.", low: "Like paper.", even: "Fine, thank you." })],
      ["Chest", chest
        ? e >= 50 ? "Yours, and it aches a bit." : "Yours. It stays, whatever the numbers do."
        : t >= 50 ? "Flat, and getting broader." : e >= 40 ? "Sore. Something's thinking about it." : "Flat."],
      ["Stairs", pick({ t: "They've got shorter.", e: "Slow to start. You don't stop.", both: "You carried somebody else's shopping up as well.", low: "You sat down on the second landing.", even: "A hundred and eight of them." })],
      ["Sleep", pick({ t: "Like a dropped coat.", e: "Lightly, with very good dreams.", both: "Like a dropped coat, after an argument with the ceiling.", low: "Hours of it. It doesn't help.", even: "Seven hours." })],
      ["Wants", pick({ t: "Everything, now.", e: "One thing, for a long time.", both: "Everything, for a long time.", low: "Nothing, thank you.", even: "Lunch." })],
    ],
  };
}

/** The changes that have come to stay since the implant went in. */
export function keeps({ flags }) {
  return [
    flags.voice_low && !flags.start_m && ["voice_low", "A low voice", "It dropped. It won't go back up."],
    flags.turned_t && flags.start_m && ["voice_low", "A lower voice", "It found another floor. It's staying there."],
    flags.chest && !flags.start_f && ["chest", "A chest", "It grew. It won't go away by itself."],
    flags.beard && ["beard", "A beard", "It can be shaved. It'll be back."],
  ].filter(Boolean);
}
