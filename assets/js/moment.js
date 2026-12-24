// The moment of choosing. Some things have to be said straight away, and go if
// you think about them. Some only come to you if you wait. And some mightn't
// come off, which is a matter of when you stop the needle.
//
// All of it can be turned off in the settings ("Timing"), and is when
// movement's off. Then everything's there from the start, and luck decides.

import { h } from "./dom.js";

const READING = 150; // milliseconds a word, for everything there is to pick from

/** How long before a quick one goes. Being quick gives you a little longer. */
export const lasts = (words, { t }) => 2600 + words * READING + t * 20;
/** How long before a slow one comes. Being long brings it sooner. */
export const takes = (words, { e }) => Math.max(2200, 3200 + words * READING * 0.6 - e * 16);

/** Everything that's running out, or on its way. It stops while something's in front of it. */
export class Moment {
  constructor() { this.clocks = []; }

  /** A bar in a choice, for `ms`, and then `done`. */
  clock(kind, ms, done) {
    const bar = h("u.choice__time", { class: `is-${kind}`, ariaHidden: "true" });
    const [from, to] = kind === "quick" ? ["1 1", "0 1"] : ["0 1", "1 1"];
    const run = bar.animate([{ scale: from }, { scale: to }], { duration: ms, fill: "both" });
    run.onfinish = done;
    this.clocks.push(run);
    return bar;
  }

  hold(still) {
    for (const run of this.clocks) if (run.playState !== "finished") run[still ? "pause" : "play"]();
  }

  clear() {
    for (const run of this.clocks) { run.onfinish = null; run.cancel(); }
    this.clocks = [];
  }
}

const presses = (event) => event.type !== "keydown" || (!event.repeat && [" ", "Enter"].includes(event.key));
const SWEEP = 850; // from one end to the other

/**
 * A needle that goes from side to side, over a mark as wide as the chance. So
 * stopping it anywhere is the same as luck, and stopping it well is better.
 * Calls `done(roll)` with the number that choose() wants.
 */
export function needle({ chance, odds }, done) {
  const from = 4 + Math.random() * Math.max(0, 92 - chance);
  const pin = h("i.needle__pin");
  const began = performance.now() - Math.random() * SWEEP;
  let at = null;
  const place = (time) => {
    const k = ((time - began) / SWEEP) % 2;
    return 100 * (k < 1 ? k : 2 - k);
  };
  const stop = (event) => {
    if (!presses(event)) {
      if ([" ", "Enter"].includes(event.key)) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (at !== null) return;
    at = place(performance.now());
    pin.style.left = `${at}%`;
    const good = at >= from && at <= from + chance;
    node.classList.add(good ? "is-good" : "is-out");
    navigator.vibrate?.(good ? 14 : 5);
    const roll = good ? Math.floor(Math.random() * chance) : chance + Math.floor(Math.random() * (100 - chance));
    setTimeout(() => node.isConnected && done(roll), 620);
  };
  const node = h("button.needle", { type: "button", class: `is-${odds}`, ariaLabel: `Stop the needle on the mark. It's ${chance} per cent of the way across.`, onpointerdown: stop, onkeydown: stop },
    h("span.needle__track", h("i.needle__mark", { style: `left:${from}%;width:${chance}%` }), pin));
  const tick = (time) => {
    if (!node.isConnected || at !== null) return;
    pin.style.left = `${place(Math.max(time, began))}%`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return node;
}
