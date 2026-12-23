// Three pages of the menu: the wardrobe, the shops and the work. The rules are
// in wardrobe.js, and every change goes through the engine's do().

import { YOU, passes } from "./engine.js";
import { bodyOf } from "./body.js";
import { SLOTS, barsTo, dressed, fits, itemOf, liftOf, shopOf, wage, won } from "./wardrobe.js";
import { piece, portrait } from "./art/portraits.js";
import { sceneryThumb } from "./art/scenery.js";
import { h, rich } from "./dom.js";

const NAMES = { t: "T", e: "E" };
const signed = (delta) => `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`;

/** "T +3  E −1", in the two colours. */
export const lifts = (lift) => h("span.lifts", ["t", "e"].filter((id) => lift?.[id]).map((id) => h("b", { class: `is-${id}` }, `${NAMES[id]} ${signed(lift[id])}`)));

/** "Needs E 40. You're at 32." */
const reason = (bars) => bars.map(({ id, way, limit, at }) => (id === "apart"
  ? `T and E have to be within ${limit}. Yours are ${at} apart.`
  : `${way === "under" ? "Needs" : "Stops at"} ${NAMES[id]} ${limit}. You're at ${at}.`)).join(" ");

const button = (text, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, text);

export class Closet {
  constructor(player, panel) {
    this.player = player;
    this.panel = panel;
    this.shop = null;
    this.shut = null;
  }

  get state() { return this.player.game.state; }
  get story() { return this.player.story; }
  get free() { return this.player.game.view.free; }

  /** Do something, and draw the page again with the cursor where it was. */
  #act(verb, id, n) {
    const done = this.player.deed(verb, id, n);
    const at = document.activeElement?.dataset?.key;
    this.panel.refresh();
    if (at) this.panel.dialog.querySelector(`[data-key="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
    return done;
  }

  #purse() {
    return h("p.purse", h("b", won(this.state.purse)), h("span", this.free ? `${this.state.shifts ? ["", "One day", "Two days", "Three days"][this.state.shifts] : "No days"} left to work` : "to your name"));
  }

  /* -------------------------------------------------------------- mirror */

  /** Garam, full of whatever you're looking at. */
  #mirror() {
    const glass = h("div.mirror__glass");
    const sum = h("dl.mirror__levels");
    const show = (item) => {
      const { state, story } = this;
      const on = item && state.worn[item.slot] === item.id;
      const worn = !item || on ? state.worn : { ...state.worn, [item.slot]: item.id };
      const next = dressed(state.base, liftOf(story, worn));
      const body = { ...bodyOf(state), ...next, worn };
      glass.innerHTML = portrait(YOU, { expression: !item || on ? "neutral" : fits(story, state, item.id) ? "warm" : "guarded", body });
      sum.replaceChildren(...["t", "e"].map((id) => {
        const now = state.meters.level[id];
        return h("div", { class: `level is-${id}`, style: `--value:${next[id]}` },
          h("dt", NAMES[id]), h("dd", h("i"), h("span", next[id] === now ? String(now) : `${now} → ${next[id]}`)));
      }));
    };
    show(null);
    return { node: h("div.mirror", { ariaHidden: "true" }, glass, sum), show };
  }

  /** One thing on the rack. `actions` are its buttons. */
  #thing(item, mirror, { note, actions, state = "" }) {
    return h("li.thing", { class: state, onpointerenter: () => mirror.show(item), onfocusin: () => mirror.show(item), onclick: () => mirror.show(item) },
      h("div.thing__art", { svg: piece(item, bodyOf(this.state)) }),
      h("div.thing__text", h("h4", item.name), lifts(item.lift), h("p", note)),
      h("div.thing__do", actions));
  }

  #misfit(item) {
    const bars = barsTo(item.needs, this.state.meters.level);
    return bars.length ? [rich(bars[0].way === "under" ? item.loose : item.tight), " ", h("small", reason(bars))] : null;
  }

  /* ------------------------------------------------------------- clothes */

  clothes() {
    const { state, story } = this;
    const { tailor, hair, items } = story.wardrobe;
    const mirror = this.#mirror();
    const thing = (item) => {
      const on = state.worn[item.slot] === item.id;
      const ok = fits(story, state, item.id);
      const key = { dataset: { key: item.id } };
      const canAlter = this.free && passes(tailor.if, state);
      return this.#thing(item, mirror, {
        state: on ? "is-on" : ok ? "" : "is-no",
        note: ok || on ? [rich(item.about), state.altered[item.id] ? h("small", " Let out by Nari.") : ""] : this.#misfit(item),
        actions: on
          ? item.id === "tee" ? h("span", "On") : button("Take off", () => this.#act("off", item.slot), key)
          : ok ? button("Put on", () => this.#act("wear", item.id), key)
            : canAlter ? button(`Let it out, ${won(tailor.fee)}`, () => this.#act("alter", item.id), { ...key, disabled: state.purse < tailor.fee }) : h("span", passes(tailor.if, state) ? "Nari could, on a day off" : "Doesn't fit"),
      });
    };
    const cuts = Object.entries(hair.cuts);
    const now = bodyOf(state).hair;
    return h("div.closet", { onpointerleave: () => mirror.show(null) }, mirror.node,
      h("div.closet__rack", this.#purse(),
        h("p.panel__note", "What you have on moves the two levels, for as long as it's on. Shops, zips and jobs go by the levels."),
        Object.entries(SLOTS).map(([slot, name]) => {
          const mine = items.filter((item) => item.slot === slot && state.owned[item.id]);
          return mine.length ? h("section", h("h3", name), h("ul.things", mine.map(thing))) : null;
        }),
        passes(hair.if, state) ? h("section", h("h3", "Hair"),
          h("p", this.free ? `The follicle bar's open. ${won(hair.fee)}, twenty minutes. It does nothing to your levels. It's hair.` : "The follicle bar can change it, on a day off."),
          h("div.cuts", cuts.map(([id, name]) => button(name, () => this.#act("hair", id), { dataset: { key: `hair-${id}` }, ariaPressed: String(id === now), disabled: id !== now && (!this.free || state.purse < hair.fee) })))) : null));
  }

  /* --------------------------------------------------------------- shops */

  shops() {
    const shop = shopOf(this.story, this.shop);
    if (shop && this.player.game.open(shop)) return this.#inside(shop);
    const { state } = this;
    const turned = shopOf(this.story, this.shut);
    return h("div.street", this.#purse(),
      h("p.panel__note", "The door reads you before it opens. What you're wearing counts."),
      h("ul.doors", this.story.wardrobe.shops.filter((one) => passes(one.if, state)).map((one) => {
        const bars = barsTo(one.door, state.meters.level);
        const again = turned?.id === one.id && bars.length;
        return h("li.door", { class: bars.length ? "is-shut" : "", style: `--sign:${one.color}` },
          h("button", { type: "button", dataset: { key: `shop-${one.id}` }, onclick: () => { this[bars.length ? "shut" : "shop"] = one.id; this[bars.length ? "shop" : "shut"] = null; this.panel.refresh(); if (!bars.length) this.panel.top(); } },
            h("span.door__sign", { lang: "ko", ariaHidden: "true" }, one.sign),
            this.#reader(one.door),
            h("span.door__text", h("b", one.name), h("span", one.place), h("small", bars.length ? "Won't open" : "Open"))),
          h("p", { role: again ? "status" : null }, rich(again ? one.shut : one.about), bars.length ? h("small", " ", reason(bars)) : null));
      })));
  }

  /** The reader on a door: where your levels are, and where it draws the line. */
  #reader(door) {
    const { t, e } = this.state.meters.level;
    const tube = (id, at) => {
      const [, high] = door[id] || [0, 100];
      return h("i", { class: `is-${id}${at > high ? " is-over" : ""}`, style: `--level:${at};--limit:${high}` }, h("b"), high < 100 ? h("u") : null);
    };
    return h("span.reader", { ariaHidden: "true" }, tube("t", t), door.apart !== undefined ? h("em", { class: Math.abs(t - e) > door.apart ? "is-over" : "" }, "=") : null, tube("e", e));
  }

  #inside(shop) {
    const { state, story } = this;
    const mirror = this.#mirror();
    const things = story.wardrobe.items.filter((item) => item.shop === shop.id).map((item) => {
      const owned = state.owned[item.id];
      const on = state.worn[item.slot] === item.id;
      const ok = fits(story, state, item.id);
      const key = { dataset: { key: item.id } };
      return this.#thing(item, mirror, {
        state: on ? "is-on" : ok ? "" : "is-no",
        note: ok ? rich(item.about) : this.#misfit(item),
        actions: owned
          ? on ? button("Take off", () => this.#act("off", item.slot), key) : ok ? button("Put on", () => this.#act("wear", item.id), key) : h("span", "Yours")
          : button(ok ? won(item.price) : [won(item.price), h("small", "for later")], () => this.#act("buy", item.id), { ...key, class: "is-price", disabled: state.purse < item.price, ariaLabel: `Buy ${item.name}${ok ? "" : " for later"}, ${won(item.price)}`, title: ok ? "Buy it, and put it on" : "It doesn't fit yet" }),
      });
    });
    return h("div.closet", { style: `--sign:${shop.color}`, onpointerleave: () => mirror.show(null) }, mirror.node,
      h("div.closet__rack",
        h("div.closet__shop", button("← The street", () => { this.shop = null; this.panel.refresh(); }), h("strong", { lang: "ko", ariaHidden: "true" }, shop.sign)),
        this.#purse(), h("p.panel__note", rich(shop.about)),
        h("ul.things", things)));
  }

  /* ---------------------------------------------------------------- work */

  work() {
    const { state, story } = this;
    if (this.result) return this.#paid(this.result);
    const tired = state.shifts < 1;
    return h("div.jobs", this.#purse(),
      h("p.panel__note", tired ? "That's both days gone. There's always next fortnight." : "One shift takes a day. Do it well and there's a tip in it."),
      h("ul", story.wardrobe.jobs.filter((job) => passes(job.if, state)).map((job) => {
        const bars = barsTo(job.needs, state.meters.level);
        return h("li.job", { class: bars.length ? "is-no" : "" },
          h("div.job__art", { svg: sceneryThumb(job.bg) }),
          h("div.job__text", h("h4", job.name), h("span", job.place), h("p", rich(bars.length ? job.no : job.about), bars.length ? h("small", " ", reason(bars)) : null)),
          h("div.job__pay", h("b", won(job.pay)), lifts(job.effects?.level),
            bars.length || tired ? null : button("Do it", () => this.#shift(job), { dataset: { key: `job-${job.id}` }, ariaLabel: `Do it: ${job.name}` })));
      })));
  }

  /** The shift itself: stop the pin on the chalk mark, three times. */
  #shift(job) {
    let [round, hits, frame, began, resting] = [0, 0, 0, performance.now(), false];
    const finish = (hits) => {
      cancelAnimationFrame(frame);
      const done = this.player.deed("work", job.id, hits);
      this.result = done && { ...done, job, hits };
      this.panel.refresh();
      this.panel.top();
      this.panel.dialog.querySelector(".paid button")?.focus();
    };
    // Without the moving pin, there's a tip every other time.
    if (this.player.still) {
      finish(2 + (this.state.worked % 2));
      return;
    }
    const goes = [{ wide: 15, sweep: 1500 }, { wide: 12, sweep: 1250 }, { wide: 9, sweep: 1050 }].map((go) => ({ ...go, from: 12 + Math.random() * (74 - go.wide) }));
    const pin = h("i.tape__pin");
    const mark = h("i.tape__mark");
    const marks = h("p.tape__marks", { role: "status" });
    const place = (time) => {
      const k = ((time - began) / goes[round].sweep) % 2;
      return 100 * (k < 1 ? k : 2 - k);
    };
    const draw = () => {
      mark.style.cssText = `left:${goes[round].from}%;width:${goes[round].wide}%`;
    };
    const run = (time) => {
      if (!resting) pin.style.left = `${place(Math.max(time, began))}%`;
      if (pin.isConnected) frame = requestAnimationFrame(run);
    };
    const stop = (event) => {
      event.preventDefault();
      if (resting || (event.type === "keydown" && (event.repeat || ![" ", "Enter"].includes(event.key)))) return;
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
        if (round === goes.length) return finish(hits);
        pin.classList.remove("is-good");
        began = performance.now() - Math.random() * 400;
        resting = false;
        return draw();
      }, 620);
    };
    const go = h("button.tape", { type: "button", ariaLabel: "Stop the pin on the chalk mark", onpointerdown: stop, onkeydown: (event) => [" ", "Enter"].includes(event.key) && stop(event) }, h("span.tape__ruler", mark, pin));
    draw();
    this.panel.body(h("div.shift", h("div.shift__art", { svg: sceneryThumb(job.bg) }),
      h("h3", job.name), h("p", "Press when the pin's on the chalk. Three goes."), go, marks,
      button("Just do the shift", () => finish(), { class: "is-quiet", title: `The plain wage, ${won(wage(job))}` })));
    go.focus({ preventScroll: true });
    frame = requestAnimationFrame(run);
  }

  #paid({ job, line, pay, hits }) {
    const leave = (tab) => () => { this.result = null; this.panel.tab = null; this.panel.open(tab); };
    const said = hits === undefined || pay === job.pay ? "The usual." : pay > job.pay ? "With a tip." : pay < job.pay * 0.8 ? "Less a bit, for the bit you dropped." : "Less a bit.";
    return h("div.paid", h("div.shift__art", { svg: sceneryThumb(job.bg) }),
      h("p.paid__line", rich(line)), h("p.paid__sum", h("b", won(pay)), " ", said, " ", lifts(job.effects?.level)),
      h("div.paid__next",
        this.state.shifts ? button("Do another", leave("work")) : null,
        button("Go shopping", leave("shops")), button("Get dressed", leave("clothes"), { class: "is-quiet" })),
      this.#purse());
  }

  /** Forget where you were standing, when the panel closes. */
  leave() {
    this.shop = this.shut = this.result = null;
  }
}
