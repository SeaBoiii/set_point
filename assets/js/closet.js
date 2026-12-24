// The dressing room, the shops and the computer. The dressing room is one page:
// Garam in the middle, a button for each part to change, and pictures to tap.
// On a phone it's two: Garam and the buttons, and then the pictures for one part.
// The shops are the same room, with prices. The rules are in wardrobe.js, and
// every change goes through the engine's do().

import { YOU, isFree, passes } from "./engine.js";
import { allows } from "./city.js";
import { bodyOf } from "./body.js";
import { BAG, SLOTS, barsTo, dressed, fits, itemOf, liftOf, sells, shopOf, won } from "./wardrobe.js";
import { avatar, portrait, portraitFiles, tile } from "./art/portraits.js";
import { DYES, HUES } from "./art/clothes.js";
import { VIDEOS, icon } from "./art/icons.js";
import { h, rich } from "./dom.js";
import { ready } from "./stage.js";

const NAMES = { t: "T", e: "E" };
const signed = (delta) => `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`;

/** "T +3  E −1", in the two colours. */
export const lifts = (lift) => h("span.lifts", ["t", "e"].filter((id) => lift?.[id]).map((id) => h("b", { class: `is-${id}` }, `${NAMES[id]} ${signed(lift[id])}`)));

/** "Needs E 40. You're at 32." */
export const reason = (bars) => bars.map(({ id, way, limit, at }) => (id === "apart"
  ? `T and E have to be within ${limit}. Yours are ${at} apart.`
  : `${way === "under" ? "Needs" : "Stops at"} ${NAMES[id]} ${limit}. You're at ${at}.`)).join(" ");

const button = (text, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, text);

/** The dressing room: what there is to change, down one side of Garam and then the other. */
const SIDES = [["head", "hair", "face", "lips", "ear"], ["over", "top", "neck", "under", BAG]];
const PARTS_OF = { ...SLOTS, hair: "Hair", [BAG]: "Bag" };
const BARE = { over: "No coat on.", head: "Nothing on your head.", face: "Nothing on your face.", lips: "Nothing on your lips.", ear: "Nothing in your ears.", neck: "Nothing round your neck.", under: "Something sensible. Nobody'd write home about it." };
/** Which part of Garam to look at, for each thing. On a phone the glass is too small for all of it. */
const NEAR = { head: "head", hair: "head", face: "face", lips: "face", ear: "face", neck: "neck" };
/** What's only ever shown in its bag or its box. */
const isHeld = ({ slot }) => slot === BAG || slot === "under";

export class Closet {
  constructor(player, panel) {
    this.player = player;
    this.panel = panel;
    this.screen = "read"; // which page of the computer is open
    this.slot = "top"; // which part of Garam is being changed
    this.leave();
  }

  /** Forget what was being looked at, when the panel closes. */
  leave() {
    this.trying = {};
    this.found = null;
    this.look = null; // the thing that's been picked out, to read about or to buy
    this.picking = false; // on a phone: whether the pictures for one part are open
  }

  get state() { return this.player.game.state; }
  get story() { return this.player.story; }
  get free() { return this.player.game.view.free; }

  /** Draw the page again, with the cursor where it was. */
  #again() {
    const at = document.activeElement?.dataset?.key;
    this.panel.refresh();
    if (at) this.panel.dialog.querySelector(`[data-key="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
    // What's said about a thing can take up some of the room that it was in.
    this.panel.dialog.querySelector('.pick[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }

  #act(verb, id, n) {
    const done = this.player.deed(verb, id, n);
    this.#again();
    return done;
  }

  /** What Garam would have on, with this as well. */
  #with(item) {
    const { worn } = this.state;
    return !item || isHeld(item) && item.slot === BAG ? worn : { ...worn, [item.slot]: item.id };
  }

  /* --------------------------------------------------------------- the room */

  /** Garam, in whatever you're looking at, and what it would do to the levels. */
  #mirror(near = "top") {
    const glass = h("div.room__glass");
    const held = h("div.room__held");
    const levels = h("dl.room__levels");
    const show = (item, look = {}) => {
      const { state, story } = this;
      const on = item && state.worn[item.slot] === item.id;
      const carried = item?.slot === BAG;
      const worn = this.#with(item);
      const [now, then] = [liftOf(story, state.worn), liftOf(story, worn)];
      const drunk = carried && !state.buffs[item.id] ? item.use?.lift : null;
      const next = dressed(state.base, { t: state.lift.t - now.t + then.t + (drunk?.t || 0), e: state.lift.e - now.e + then.e + (drunk?.e || 0) });
      const body = { ...bodyOf(state), ...next, worn, ...look };
      const mood = look.hair || look.dye ? "amused" : !item || on ? "neutral" : carried || fits(story, state, item.id) ? "warm" : "guarded";
      const drawn = JSON.stringify([mood, body]);
      if (glass.drawn !== drawn) glass.innerHTML = portrait(YOU, { expression: mood, body });
      glass.drawn = drawn;
      glass.dataset.near = NEAR[item?.slot || near] || "body";
      held.hidden = !item || !isHeld(item);
      held.innerHTML = held.hidden ? "" : tile(item);
      levels.replaceChildren(...["t", "e"].map((id) => {
        const was = state.meters.level[id];
        return h("div", { class: `level is-${id}`, style: `--value:${next[id]}` },
          h("dt", NAMES[id]), h("dd", h("i"), h("span", next[id] === was ? String(was) : `${was} → ${next[id]}`)));
      }), h("div.room__purse", h("dt.unseen", "Money"), h("dd", won(state.purse))));
    };
    return { glass, held, levels, show };
  }

  /**
   * The room: Garam on one side, and what there is to pick from on the other.
   * `slots` puts the parts of the body round the mirror. `detail` says more about
   * what's been picked, `intro` is what there is to say before that, and `rack` is
   * everything there is.
   */
  #room({ mirror, slots = false, sign = null, way = null, detail = null, intro = null, rack, kind = "" }) {
    const { lift } = this.state;
    const all = SIDES.flat();
    const next = all[(all.indexOf(this.slot) + 1) % all.length];
    return h("div.room", { class: `${kind} ${slots ? "has-slots" : ""} ${slots && !this.picking ? "" : "is-picking"}` },
      h("div.room__stage", mirror.glass, mirror.held, sign,
        slots ? SIDES.map((side, at) => h("div.room__slots", { class: at ? "is-right" : "is-left", role: "group", ariaLabel: "What to change" }, side.map((slot) => this.#slot(slot)))) : null,
        slots ? h("div.room__way",
          h("button", { type: "button", dataset: { key: "way-back" }, ariaLabel: `${PARTS_OF[this.slot]}. Back to all of you`, onclick: () => this.home() }, h("i", { svg: icon("back") }), PARTS_OF[this.slot]),
          h("button", { type: "button", dataset: { key: "way-next" }, ariaLabel: `Next: ${PARTS_OF[next]}`, onclick: () => this.open(next) }, PARTS_OF[next], h("i", { svg: icon("go") }))) : way ? h("div.room__way.is-low", way) : null),
      h("div.room__side", mirror.levels,
        slots ? h("p.room__sum", h("span", "Tap a part to change it."), lift.t || lift.e ? h("span", "Clothes: ", lifts(lift)) : null) : null,
        h("div.room__detail", { role: "status", class: detail ? "" : "is-intro" }, detail || intro),
        h("div.room__rack", { dataset: { scroll: "" } }, intro ? h("div.room__intro", intro.map((one) => one?.cloneNode(true))) : null, rack)));
  }

  /** One part of Garam: what's there now, and a way to change it. */
  #slot(slot) {
    const { state, story } = this;
    const worn = itemOf(story, state.worn[slot]);
    const n = slot === BAG ? Object.keys(state.owned).filter((id) => itemOf(story, id)?.slot === BAG).length : 0;
    return h("button.slotter", {
      type: "button", ariaPressed: String(this.slot === slot), dataset: { key: `slot-${slot}` }, ariaLabel: `${PARTS_OF[slot]}${worn ? `: ${worn.name}` : n ? `: ${n} things` : ""}`,
      onclick: () => this.open(slot),
    }, h("i", { svg: worn ? tile(worn, bodyOf(state)) : icon(`slot_${slot}`), class: worn ? "is-worn" : "" }), h("span", PARTS_OF[slot]), n ? h("em", String(n)) : null);
  }

  /** Go to one part of the body, from wherever you are in the wardrobe. */
  open(slot) {
    this.slot = slot;
    this.trying = {};
    this.look = null;
    this.picking = true;
    this.panel.moved({ hair: "hair", [BAG]: "bag" }[slot] || "clothes");
    this.#again();
    this.panel.top();
  }

  /** On a phone, from the pictures back to all of Garam. */
  home() {
    const from = this.slot;
    this.trying = {};
    this.look = null;
    this.picking = false;
    this.panel.moved("clothes");
    this.#again();
    this.panel.dialog.querySelector(`[data-key="slot-${from}"]`)?.focus({ preventScroll: true, focusVisible: false });
  }

  room(slot) {
    if (slot !== "clothes") {
      this.slot = slot === "bag" ? BAG : slot;
      this.picking = true;
    }
    else if (["hair", BAG].includes(this.slot)) this.slot = "top";
    return this.slot === "hair" ? this.#hair() : this.slot === BAG ? this.#bag() : this.#clothes(this.slot);
  }

  /** A picture to tap, with its name. */
  #tile(item, { on = false, no = false, note = "", lift = null, count = 0, label = "", onclick, mirror }) {
    return h("li", h("button.pick", {
      type: "button", class: `${on ? "is-on" : ""} ${no ? "is-no" : ""}`, ariaPressed: String(this.look === item.id || (!this.look && on)), ariaLabel: [item.name, label || (on ? "on" : ""), no ? "doesn't fit" : "", note].filter(Boolean).join(", "), dataset: { key: item.id },
      onclick, onpointerenter: (event) => event.pointerType === "mouse" && mirror.show(item), onpointerleave: (event) => event.pointerType === "mouse" && mirror.show(...mirror.rest),
    }, h("span.pick__art", { svg: tile(item, bodyOf(this.state)) }, on ? h("i", { svg: icon("tick") }) : null, count > 1 ? h("em", `×${count}`) : null),
    h("b", item.name), note ? h("small", note) : lift?.t || lift?.e ? h("small", lifts(lift)) : null));
  }

  /** What a thing is, what it does, and whatever can be done with it. */
  #about(item, { lift = item.lift, note, tail = "", actions = [], more = null }) {
    return [h("h2", h("span", item.name), " ", lifts(lift)), h("p", note, tail ? h("small", " ", tail) : null), h("div.room__row", more, h("div.room__do", actions))];
  }

  #misfit(item) {
    const bars = barsTo(item.needs, this.state.meters.level);
    return bars.length ? [rich(bars[0].way === "under" ? item.loose : item.tight), " ", h("small", reason(bars))] : null;
  }

  /** The colours that something comes in. It's the same thread: it changes when it's told. */
  #hues(item) {
    if (!item.hues?.length || !this.state.owned[item.id]) return null;
    const now = this.state.hues[item.id] || "own";
    return h("div.hues", { role: "group", ariaLabel: "Colour" }, ["own", ...item.hues].map((hue) => h("button.hue", {
      type: "button", ariaPressed: String(hue === now), title: hue === "own" ? "As it came" : HUES[hue].name, ariaLabel: hue === "own" ? "As it came" : HUES[hue].name, dataset: { key: `hue-${hue}` }, style: `--hue:${hue === "own" ? item.color : HUES[hue].color}`,
      onclick: async () => {
        await ready(...portraitFiles(YOU, { body: { ...bodyOf(this.state), worn: this.#with(item), hues: { ...this.state.hues, [item.id]: hue } } }));
        this.#act("hue", item.id, hue);
      },
    })));
  }

  /* ------------------------------------------------------------- clothes */

  #clothes(slot) {
    const { state, story } = this;
    const { tailor, items } = story.wardrobe;
    const mirror = this.#mirror(slot);
    const mine = items.filter((item) => item.slot === slot && state.owned[item.id]);
    const worn = itemOf(story, state.worn[slot]);
    const item = (this.look && mine.find(({ id }) => id === this.look)) || worn;
    const sewing = this.free?.place?.id === tailor.at && passes(tailor.if, state);
    const pick = (one) => async () => {
      this.look = one.id;
      if (state.worn[slot] === one.id || !fits(story, state, one.id)) return this.#again();
      await ready(...portraitFiles(YOU, { body: { ...bodyOf(state), worn: this.#with(one) } }));
      return this.look === one.id && this.#act("wear", one.id);
    };
    const about = (one) => {
      const ok = fits(story, state, one.id);
      const on = state.worn[slot] === one.id;
      const loosen = sewing && one.needs && !state.altered[one.id];
      return this.#about(one, {
        note: ok || on ? [rich(one.about), state.altered[one.id] ? " Let out by Nari." : ""] : [this.#misfit(one), !loosen && passes(tailor.if, state) ? " Nari could let it out, at the Mall." : ""],
        more: this.#hues(one),
        actions: [
          loosen ? button(`Let it out, ${won(tailor.fee)}`, () => this.#act("alter", one.id), { dataset: { key: "alter" }, disabled: state.purse < tailor.fee }) : null,
        ],
      });
    };
    mirror.rest = [item && item !== worn ? item : null];
    mirror.show(...mirror.rest);
    return this.#room({
      mirror, slots: true,
      detail: item ? about(item) : [h("h2", PARTS_OF[slot]), h("p", BARE[slot])],
      rack: mine.length ? h("ul.picks",
        slot === "top" ? null : h("li", h("button.pick.is-none", { type: "button", dataset: { key: "off" }, ariaPressed: String(!item), onclick: () => { this.look = null; if (worn) this.#act("off", slot); else this.#again(); } }, h("span.pick__art", { svg: icon("none") }), h("b", "Nothing"))),
        mine.map((one) => this.#tile(one, { on: state.worn[slot] === one.id, no: !fits(story, state, one.id), lift: one.lift, onclick: pick(one), mirror })))
        : h("p.room__none", `You haven't got anything for here yet. ${this.#sellers(slot)}`),
    });
  }

  /** "Try Dahong, Zero or Musoe." */
  #sellers(slot) {
    const { shops, items } = this.story.wardrobe;
    const names = shops.filter((shop) => !shop.post && items.some((item) => item.slot === slot && item.shop === shop.id)).map(({ name }) => name);
    return names.length ? `Try ${names.join(", ").replace(/, ([^,]*)$/, " or $1")}.` : "";
  }

  /* ---------------------------------------------------------------- hair */

  #hair() {
    const { state, story, trying } = this;
    const { hair } = story.wardrobe;
    const mirror = this.#mirror("hair");
    const body = bodyOf(state);
    const pays = { hair: !isFree(state, "hair"), dye: !isFree(state, "dye") };
    const there = this.free?.place?.id === hair.at && passes(hair.if, state);
    const pick = (kind, id) => async () => {
      if (body[kind] === id) delete trying[kind];
      else trying[kind] = id;
      await ready(...portraitFiles(YOU, { body: { ...body, ...trying } }));
      if (trying === this.trying) this.#again(); // unless they've closed it, or changed their mind
    };
    const chosen = (kind) => trying[kind] || body[kind];
    const names = { hair: hair.cuts, dye: hair.dyes };
    const wanted = ["hair", "dye"].filter((kind) => trying[kind]);
    const fee = wanted.filter((kind) => pays[kind]).length * hair.fee;
    const far = wanted.some((kind) => pays[kind]) && !there;
    const commit = () => {
      const all = wanted.map((kind) => [kind, trying[kind]]);
      this.trying = {};
      for (const [kind, id] of all) this.player.deed(kind, id);
      this.#again();
    };
    const gratis = !pays.hair && !pays.dye ? "One cut and one colour are free, right now, wherever you are." : !pays.hair ? "One cut is free, right now, wherever you are." : !pays.dye ? "One colour is free, right now, wherever you are." : `It's ${won(hair.fee)} a go, at the follicle bar in the Mall. It takes twenty minutes.`;
    mirror.rest = [null, trying];
    mirror.show(...mirror.rest);
    return this.#room({
      mirror, slots: true, kind: "is-hair",
      intro: [h("h2", ["hair", "dye"].map((kind) => names[kind][body[kind]]).join(". ")), h("p", `${gratis} It does nothing to your levels. It's hair.`)],
      detail: wanted.length && [h("h2", ["hair", "dye"].map((kind) => names[kind][chosen(kind)]).join(". ")),
        h("p", far ? "The follicle bar's at the Mall, on a day off." : fee ? `${won(fee)}. You've got ${won(state.purse)}.` : "Free, this time."),
        h("div.room__do", far ? null : button("Have that", commit, { disabled: fee > state.purse, dataset: { key: "commit" } }), button("Leave it", () => { this.trying = {}; this.#again(); }, { class: "quiet", dataset: { key: "leave" } }))],
      rack: [
        h("h3.room__dyed", "Colour"),
        h("div.dyes", { role: "group", ariaLabel: "Colour" }, Object.entries(hair.dyes).map(([id, name]) => h("button.dye", { type: "button", title: name, dataset: { key: `dye-${id}` }, ariaPressed: String(id === chosen("dye")), onclick: pick("dye", id) },
          h("i", { style: `--dye:${DYES[id][0]}` }), h("span", name)))),
        h("h3", "Cut"),
        h("ul.picks.is-faces", Object.entries(hair.cuts).map(([id, name]) => h("li", h("button.pick", { type: "button", dataset: { key: `hair-${id}` }, class: id === body.hair ? "is-on" : "", ariaPressed: String(id === chosen("hair")), onclick: pick("hair", id) },
          h("span.pick__art", { svg: avatar(YOU, { expression: "neutral", body: { ...body, hair: id, dye: chosen("dye"), worn: { top: body.worn?.top } } }) }, id === body.hair ? h("i", { svg: icon("tick") }) : null), h("b", name))))),
      ],
    });
  }

  /* ----------------------------------------------------------------- bag */

  #bag() {
    const { state, story, free } = this;
    const mine = story.wardrobe.items.filter((item) => item.slot === BAG && (state.owned[item.id] || state.buffs[item.id]));
    const item = mine.find(({ id }) => id === this.look);
    const mirror = this.#mirror(BAG);
    const post = state.post.map((id) => itemOf(story, id).name);
    const name = (who) => story.characters.find(({ id }) => id === who).name;
    const about = (one) => {
      const given = !state.owned[one.id] ? [] : Object.keys(one.gift || {}).filter((who) => free && this.player.game.about.some((person) => person.who === who) && !state.gave[who]);
      const on = state.buffs[one.id];
      return this.#about(one, {
        lift: one.use?.lift, note: rich(on ? one.use.line : one.about),
        tail: on ? "Working till bedtime." : !free && one.use ? "You can use it on a day off." : !one.use && !given.length ? (one.id === story.romance?.rings ? "It's for when you ask somebody." : "It's a present.") : "",
        actions: [
          one.use && !on ? button("Use it", () => this.#act("use", one.id), { dataset: { key: "use" }, disabled: !free }) : null,
          ...given.slice(0, 1).map((who) => button(`Give it to ${name(who)}`, () => { const done = this.player.deed("give", one.id, 0, { quiet: true }); this.panel.dialog.close(); if (done) this.player.after(done); }, { dataset: { key: "give" } })),
        ],
      });
    };
    mirror.rest = [item || null];
    mirror.show(...mirror.rest);
    return this.#room({
      mirror, slots: true,
      detail: item && about(item),
      intro: [h("h2", "Your bag"), h("p", "Things to eat, drink, light, throw and give away. Whatever they do to your levels, it's gone by bedtime."), post.length ? h("p", `In the post: ${post.join(", ")}. It comes in the night.`) : null],
      rack: mine.length ? h("ul.picks", mine.map((one) => this.#tile(one, { on: Boolean(state.buffs[one.id]), label: state.buffs[one.id] ? "working" : "", count: state.owned[one.id], onclick: () => { this.look = one.id; this.#again(); }, mirror })))
        : h("p.room__none", "There's nothing in it but a receipt."),
    });
  }

  /* --------------------------------------------------------------- shops */

  shop(id) {
    const { state, story } = this;
    const shop = shopOf(story, id);
    const mirror = this.#mirror();
    const open = this.player.game.open(shop);
    const stock = open ? story.wardrobe.items.filter((item) => sells(shop, item)) : [];
    const item = stock.find((one) => one.id === this.look);
    const price = (one) => one.price + (shop.post ? shop.fee : 0);
    const has = (one) => one.slot !== BAG && state.owned[one.id];
    const { back } = this.panel.page || {};
    const about = (one) => {
      const on = state.worn[one.slot] === one.id;
      const ok = fits(story, state, one.id);
      const coming = state.post.includes(one.id);
      return this.#about(one, {
        lift: one.slot === BAG ? one.use?.lift : one.lift,
        note: ok ? rich(one.about) : this.#misfit(one),
        tail: coming ? "In the post. It comes in the night." : has(one) ? (ok || on ? "" : "It's yours already.") : state.purse < price(one) ? `You're ${won(price(one) - state.purse)} short.` : "",
        actions: coming ? null
          : has(one) ? (on ? button("Take it off", () => this.#act("off", one.slot), { class: "quiet", dataset: { key: "off" } }) : ok ? button("Put it on", () => this.#act("wear", one.id), { dataset: { key: "wear" } }) : null)
            : button([h("span", shop.post ? "Order it" : ok ? "Buy it" : "Buy for later"), " ", h("b", won(price(one)))], () => this.#act(shop.post ? "order" : "buy", one.id), { class: "is-price", dataset: { key: "buy" }, disabled: state.purse < price(one) }),
      });
    };
    const pick = (one) => async () => {
      this.look = one.id;
      await ready(...portraitFiles(YOU, { body: { ...bodyOf(state), worn: this.#with(one) } }));
      if (this.look === one.id) this.#again();
    };
    mirror.rest = [item || null];
    mirror.show(...mirror.rest);
    return this.#room({
      mirror, kind: "is-shop", sign: h("strong.room__sign", { lang: "ko", ariaHidden: "true", style: `--sign:${shop.color}` }, shop.sign),
      way: back && h("button", { type: "button", dataset: { key: "way-back" }, onclick: back }, h("i", { svg: icon("back") }), "The computer"),
      detail: item && about(item),
      intro: [h("h2", shop.name), h("p", open ? rich(shop.about) : [rich(shop.shut || "It's shut."), " ", h("small", reason(barsTo(shop.door, state.meters.level)))]), open ? h("p.room__hint", shop.post ? `${won(shop.fee)} for the post, and it's on the mat in the morning.` : "Tap anything to try it on.") : null],
      rack: h("ul.picks", stock.map((one) => this.#tile(one, { on: state.worn[one.slot] === one.id, no: !has(one) && !fits(story, state, one.id), note: has(one) ? "Yours" : state.post.includes(one.id) ? "In the post" : won(price(one)), count: one.slot === BAG ? state.owned[one.id] : 0, onclick: pick(one), mirror }))),
    });
  }

  /* ------------------------------------------------------------ computer */

  computer() {
    const { state, story, free } = this;
    const acts = story.city.acts.filter((act) => act.screen && allows(act, free.place, free.part) && passes(act.if, state));
    const shop = story.wardrobe.shops.find((one) => one.post && allows(one, free.place, free.part));
    const open = (screen) => () => { this.screen = screen; this.found = null; this.panel.refresh(); this.panel.top(); };
    const pages = {
      read: () => {
        const found = this.found && acts.find(({ id }) => id === this.found);
        if (found) return h("article.result", h("h3", found.name), found.lines[0].split("\n").map((line) => h("p", rich(line))), found.set ? h("p.result__know", "You know that now. It might come in.") : null, button("Look something else up", open("read"), { class: "main", dataset: { key: "again" } }));
        return h("div", h("p.panel__note", "You start typing, and it finishes for you. It doesn't take up any of the day."),
          h("ul.finds", acts.filter(({ screen }) => screen === "read").map((act) => {
            const known = state.tally[`did.${act.id}`];
            return h("li", button([h("span", act.name), known ? h("small", "Looked up") : null], () => { if (!known) this.player.deed("act", act.id); this.found = act.id; this.panel.refresh(); this.panel.top(); this.panel.dialog.querySelector("[data-key=again]")?.focus({ preventScroll: true }); }, { class: known ? "is-known" : "", dataset: { key: act.id } }));
          })));
      },
      watch: () => h("div", h("p.panel__note", state.busy ? "You've done something with this part of the day already. Leave, and come back." : "It takes up the rest of the evening, or the morning, or whichever it was."),
        h("ul.videos", acts.filter(({ screen }) => screen === "watch").map((act) => h("li", h("button.video", { type: "button", disabled: state.busy, dataset: { key: act.id }, onclick: () => this.#watch(act) },
          h("span.video__art", { svg: VIDEOS[act.id] || VIDEOS.watch_more }, h("small", act.note)), h("b", act.name), lifts(act.effects?.level)))))),
    };
    const names = [["read", "Look it up", "ask.net"], ["watch", "Watch", "up-next.tv"], ];
    const [, , address] = names.find(([id]) => id === this.screen) || names[0];
    return h("div.screen", h("div.screen__bar", { role: "group", ariaLabel: "The computer" }, names.map(([id, name]) => button(name, open(id), { ariaPressed: String(id === this.screen), dataset: { key: `screen-${id}` } })), shop ? button("Buy", () => this.panel.shop(shop.id, () => this.panel.computer()), { dataset: { key: "screen-buy" } }) : null, h("span", { ariaHidden: "true" }, address)),
      h("div.screen__page", { class: `is-${this.screen}` }, pages[this.screen]()));
  }

  #watch(act) {
    const done = this.player.deed("act", act.id, 0, { quiet: true });
    if (!done) return;
    this.panel.dialog.close();
    this.player.after(done);
  }
}
