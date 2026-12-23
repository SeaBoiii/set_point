// The three small games. Each fills a node, and calls `done(score)` when it's
// over. Every one of them can be skipped, and is skipped when movement's off.
//
//   tape   stop the pin on the chalk, three times        0 to 3
//   beat   press on the dots, and hold through the bars  0 to 10
//   claw   drop it when it's over something              0 or 1

import { h } from "./dom.js";
import { icon } from "./art/icons.js";

const presses = (event) => event.type !== "keydown" || (!event.repeat && [" ", "Enter"].includes(event.key));
/** What you get for letting it play itself. */
export const plain = (kind) => ({ tape: 2, beat: 5 }[kind] ?? Number(Math.random() < 0.3));

/** Run `frame(time)` until the node's gone, or it returns false. */
function loop(node, frame) {
  const tick = (time) => {
    if (!node.isConnected || frame(time) === false) return;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const says = () => h("p.game__marks", { role: "status" });

export const GAMES = {
  tape(done) {
    const goes = [{ wide: 15, sweep: 1500 }, { wide: 12, sweep: 1250 }, { wide: 9, sweep: 1050 }].map((go) => ({ ...go, from: 12 + Math.random() * (74 - go.wide) }));
    const pin = h("i.tape__pin");
    const mark = h("i.tape__mark");
    const marks = says();
    let [round, hits, began, resting] = [0, 0, performance.now(), false];
    const place = (time) => {
      const k = ((time - began) / goes[round].sweep) % 2;
      return 100 * (k < 1 ? k : 2 - k);
    };
    const draw = () => { mark.style.cssText = `left:${goes[round].from}%;width:${goes[round].wide}%`; };
    const stop = (event) => {
      if (!presses(event)) return;
      event.preventDefault();
      if (resting) return;
      const at = place(performance.now());
      const { from, wide } = goes[round];
      const good = at >= from - 1 && at <= from + wide + 1;
      hits += good ? 1 : 0;
      resting = true;
      pin.style.left = `${at}%`;
      pin.classList.toggle("is-good", good);
      navigator.vibrate?.(good ? 12 : 4);
      marks.append(h("b", { class: good ? "is-good" : "" }, good ? "Good" : at < from ? "Short" : "Over"));
      setTimeout(() => {
        round += 1;
        if (round === goes.length) {
          done(hits);
          return;
        }
        pin.classList.remove("is-good");
        began = performance.now() - Math.random() * 400;
        resting = false;
        draw();
      }, 620);
    };
    draw();
    const node = h("button.game__pad.tape", { type: "button", ariaLabel: "Stop the pin on the chalk mark", onpointerdown: stop, onkeydown: stop }, h("span.tape__ruler", mark, pin));
    loop(node, (time) => { if (!resting) pin.style.left = `${place(Math.max(time, began))}%`; });
    return { node, marks, how: "Press when the pin's on the chalk. Three goes." };
  },

  /** Dots are quick, and bars are long. Ten points: one for a dot, two for a bar. */
  beat(done, { style = "both" } = {}) {
    const beat = { quick: 480, long: 640, both: 560 }[style];
    // Each is [when, how long it's held], in beats.
    const tune = {
      quick: [[0, 0], [1, 0], [2, 0], [2.5, 0], [4, 0], [5, 0], [6, 0], [6.5, 0], [7.5, 0], [8.5, 0]],
      long: [[0, 2], [3, 2], [6, 3], [10, 2], [13, 3]],
      both: [[0, 0], [1, 0], [2, 2], [5, 0], [6, 0], [7, 2], [10, 2]],
    }[style];
    const lead = 1900; // how long a note takes to cross the lane
    const near = 170; // and how far out you can be, in milliseconds
    const began = performance.now() + 1300;
    const last = Math.max(...tune.map(([at, held]) => at + held)) * beat;
    const lane = h("span.beat__lane", h("i.beat__ring"));
    const marks = says();
    const notes = tune.map(([at, held]) => {
      const node = h("i.beat__note", { class: held ? "is-long" : "" });
      if (held) node.style.width = `${((held * beat) / lead) * 78}%`;
      lane.append(node);
      return { node, at: at * beat, end: (at + held) * beat, held, state: "" };
    });
    let score = 0;
    let holding = null;
    let over = false;
    const now = () => performance.now() - began;
    const win = (note, points) => {
      score += points;
      note.node.classList.add(note.state = points ? "is-hit" : "is-missed");
      if (points) navigator.vibrate?.(8);
      marks.replaceChildren(h("b", { class: points ? "is-good" : "" }, points ? ["There", "Yes", "And again", "Good"][score % 4] : "Missed"), h("span", `${score} of 10`));
    };
    const down = (event) => {
      if (!presses(event)) {
        if ([" ", "Enter"].includes(event.key)) event.preventDefault();
        return;
      }
      event.preventDefault();
      node.classList.add("is-down");
      const time = now();
      const note = notes.find((one) => !one.state && Math.abs(one.at - time) <= near);
      if (!note) return;
      if (note.held) {
        note.state = "held";
        note.node.classList.add("is-held");
        holding = note;
        score += 1;
      } else win(note, 1);
    };
    const up = (event) => {
      if (event.type === "keyup" && ![" ", "Enter"].includes(event.key)) return;
      node.classList.remove("is-down");
      if (!holding) return;
      win(holding, now() >= holding.end - near * 1.4 ? 1 : 0);
      holding = null;
    };
    const node = h("button.game__pad.beat", { type: "button", ariaLabel: style === "quick" ? "Press as each dot reaches the ring" : "Press as each note reaches the ring, and hold for as long as the bar", onpointerdown: down, onpointerup: up, onpointercancel: up, onpointerleave: up, onkeydown: down, onkeyup: up }, lane);
    loop(node, () => {
      const time = now();
      for (const note of notes) {
        const at = note.state === "held" ? Math.max(0, note.at - time) : note.at - time;
        note.node.style.left = `${14 + (at / lead) * 78}%`;
        if (note.state === "held") note.node.style.width = `${(Math.max(0, note.end - time) / lead) * 78}%`;
        note.node.style.visibility = note.at - time > lead * 1.1 ? "hidden" : "visible";
        if (!note.state && time > note.at + near) win(note, 0);
        if (note === holding && time > note.end + near) {
          win(note, 1);
          holding = null;
        }
      }
      if (time > last + 700 && !over) {
        over = true;
        setTimeout(() => done(score), 350);
      }
      return !over;
    });
    return { node, marks, how: { quick: "Press as each dot gets to the ring.", long: "Press as each bar gets to the ring. Hold on, and let go at the end of it.", both: "Press on the dots. Hold through the bars, and let go at the end." }[style] };
  },

  claw(done) {
    const toys = Array.from({ length: 5 }, (_, i) => ({ x: 14 + i * 18 + Math.random() * 3 }));
    const arm = h("i.claw__arm", { svg: icon("claw") });
    const box = h("span.claw__box", toys.map(({ x }, i) => h("i.claw__toy", { class: ["is-frog", "is-sheep", "is-duck"][i % 3], style: `left:${x}%` })), arm);
    const marks = says();
    const began = performance.now();
    let dropped = false;
    const place = (time) => 50 + 44 * Math.sin((time - began) / 620);
    const drop = (event) => {
      if (!presses(event)) return;
      event.preventDefault();
      if (dropped) return;
      dropped = true;
      const x = place(performance.now());
      const toy = toys.findIndex((one) => Math.abs(one.x - x) < 3.4);
      const catches = box.querySelectorAll(".claw__toy")[toy];
      arm.style.left = `${x}%`;
      arm.classList.add("is-down");
      setTimeout(() => {
        if (catches) catches.classList.add("is-up");
        arm.classList.replace("is-down", "is-back");
        marks.append(h("b", { class: catches ? "is-good" : "" }, catches ? "It's got it" : "It's got nothing"));
      }, 620);
      setTimeout(() => done(catches ? 1 : 0), 1700);
    };
    const node = h("button.game__pad.claw", { type: "button", ariaLabel: "Drop the claw", onpointerdown: drop, onkeydown: drop }, box);
    loop(node, (time) => { if (!dropped) arm.style.left = `${place(time)}%`; });
    return { node, marks, how: "Press to drop it. It has to be right over somebody's head." };
  },
};

/** The page that a game's played on. `skip` is what the button under it says. */
export function play(kind, options, { art, skip }, done) {
  let finished = false;
  const finish = (score) => {
    if (finished) return;
    finished = true;
    done(score);
  };
  const { node, marks, how } = GAMES[kind](finish, options);
  return { pad: node, page: h("div.game", art ? h("div.game__art", { svg: art }) : null, h("p", how), node, marks, h("button.quiet", { type: "button", onclick: () => finish(plain(kind)) }, skip)) };
}
