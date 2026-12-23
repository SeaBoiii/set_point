// Clothes, hair, the bag, the shops and the computer. The rules are in
// wardrobe.js, and every change goes through the engine's do().

import { YOU, isFree, passes } from "./engine.js";
import { allows } from "./city.js";
import { bodyOf } from "./body.js";
import { BAG, SLOTS, barsTo, dressed, fits, itemOf, liftOf, sells, shopOf, won } from "./wardrobe.js";
import { avatar, piece, portrait, portraitFiles } from "./art/portraits.js";
import { DYES } from "./art/clothes.js";
import { VIDEOS } from "./art/icons.js";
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

export class Closet {
  constructor(player, panel) {
    this.player = player;
    this.panel = panel;
    this.screen = "read"; // which page of the computer is open
    this.leave();
  }

  /** Forget what was being looked at, when the panel closes. */
  leave() {
    this.trying = {};
    this.found = null;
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
    return h("p.purse", h("b", won(this.state.purse)), h("span", "to your name"));
  }

  /* -------------------------------------------------------------- mirror */

  /** Garam, full of whatever you're looking at. */
  #mirror() {
    const glass = h("div.mirror__glass");
    const sum = h("dl.mirror__levels");
    const show = (item, look = {}) => {
      const { state, story } = this;
      const on = item && state.worn[item.slot] === item.id;
      const carried = item?.slot === BAG;
      const worn = !item || on || carried ? state.worn : { ...state.worn, [item.slot]: item.id };
      const [now, then] = [liftOf(story, state.worn), liftOf(story, worn)];
      const drunk = carried && !state.buffs[item.id] ? item.use?.lift : null;
      const next = dressed(state.base, { t: state.lift.t - now.t + then.t + (drunk?.t || 0), e: state.lift.e - now.e + then.e + (drunk?.e || 0) });
      const body = { ...bodyOf(state), ...next, worn, ...look };
      const mood = look.hair || look.dye ? "amused" : !item || on ? "neutral" : carried || fits(story, state, item.id) ? "warm" : "guarded";
      glass.innerHTML = portrait(YOU, { expression: mood, body });
      sum.replaceChildren(...["t", "e"].map((id) => {
        const now = state.meters.level[id];
        return h("div", { class: `level is-${id}`, style: `--value:${next[id]}` },
          h("dt", NAMES[id]), h("dd", h("i"), h("span", next[id] === now ? String(now) : `${now} → ${next[id]}`)));
      }));
    };
    show(null, this.trying);
    return { node: h("div.mirror", { ariaHidden: "true" }, glass, sum), show };
  }

  /** One thing on the rack. `actions` are its buttons. */
  #thing(item, mirror, { note, actions, lift = item.lift, state = "", count = 0 }) {
    return h("li.thing", { class: state, onpointerenter: () => mirror?.show(item), onfocusin: () => mirror?.show(item), onclick: () => mirror?.show(item) },
      h("div.thing__art", { svg: piece(item, bodyOf(this.state)) }, count > 1 ? h("b", `×${count}`) : null),
      h("div.thing__text", h("h4", item.name), lifts(lift), h("p", note)),
      h("div.thing__do", actions));
  }

  #misfit(item) {
    const bars = barsTo(item.needs, this.state.meters.level);
    return bars.length ? [rich(bars[0].way === "under" ? item.loose : item.tight), " ", h("small", reason(bars))] : null;
  }

  /* ------------------------------------------------------------- clothes */

  clothes() {
    const { state, story } = this;
    const { tailor, items } = story.wardrobe;
    const mirror = this.#mirror();
    const sewing = this.free?.place?.id === tailor.at && passes(tailor.if, state);
    const thing = (item) => {
      const on = state.worn[item.slot] === item.id;
      const ok = fits(story, state, item.id);
      const key = { dataset: { key: item.id } };
      const loosen = sewing && item.needs && !state.altered[item.id];
      return this.#thing(item, mirror, {
        state: on ? "is-on" : ok ? "" : "is-no",
        note: ok || on ? [rich(item.about), state.altered[item.id] ? h("small", " Let out by Nari.") : ""] : this.#misfit(item),
        actions: [
          on ? (item.id === "tee" ? h("span", "On") : button("Take off", () => this.#act("off", item.slot), key))
            : ok ? button("Put on", () => this.#act("wear", item.id), key) : loosen ? null : h("span", passes(tailor.if, state) ? "Nari could let it out, at the Mall" : "Doesn't fit"),
          loosen ? button(["Let it out", h("small", won(tailor.fee))], () => this.#act("alter", item.id), { dataset: { key: `alter-${item.id}` }, disabled: state.purse < tailor.fee }) : null,
        ],
      });
    };
    return h("div.closet", { onpointerleave: () => mirror.show(null) }, mirror.node,
      h("div.closet__rack", this.#purse(),
        h("p.panel__note", "What you have on moves the two levels, for as long as it's on. Shops, zips, jobs and people go by the levels."),
        Object.entries(SLOTS).map(([slot, name]) => {
          const mine = items.filter((item) => item.slot === slot && state.owned[item.id]);
          return mine.length ? h("section", h("h3", name), h("ul.things", mine.map(thing))) : null;
        })));
  }

  /* ---------------------------------------------------------------- hair */

  hair() {
    const { state, story, trying } = this;
    const { hair } = story.wardrobe;
    const mirror = this.#mirror();
    const body = bodyOf(state);
    const pays = { hair: !isFree(state, "hair"), dye: !isFree(state, "dye") };
    const there = this.free?.place?.id === hair.at && passes(hair.if, state);
    const pick = (kind, id) => async () => {
      if (body[kind] === id) delete trying[kind];
      else trying[kind] = id;
      await ready(...portraitFiles(YOU, { body: { ...body, ...trying } }));
      if (trying !== this.trying) return; // closed it, or changed their mind
      this.panel.refresh();
      this.panel.dialog.querySelector(`[data-key="${kind}-${id}"]`)?.focus({ preventScroll: true });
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
      this.panel.refresh();
    };
    return h("div.closet.is-hair", mirror.node,
      h("div.closet__rack",
        h("p.panel__note", !pays.hair || !pays.dye ? `${!pays.hair && !pays.dye ? "One cut and one colour are" : !pays.hair ? "One cut is" : "One colour is"} free, and you can have ${!pays.hair && !pays.dye ? "them" : "it"} right now, wherever you are. ` : "", `After that it's the follicle bar at the Mall, on a day off: ${won(hair.fee)} a go, and it takes twenty minutes. It does nothing to your levels. It's hair.`),
        h("h3", "Cut"),
        h("div.cuts", { role: "group", ariaLabel: "Cut" }, Object.entries(hair.cuts).map(([id, name]) => h("button.cut", { type: "button", dataset: { key: `hair-${id}` }, ariaPressed: String(id === chosen("hair")), onclick: pick("hair", id) },
          h("span", { svg: avatar(YOU, { expression: "neutral", body: { ...body, hair: id, dye: chosen("dye"), worn: { top: body.worn?.top } } }) }), name, id === body.hair ? h("small", "Now") : null))),
        h("h3", "Colour"),
        h("div.dyes", { role: "group", ariaLabel: "Colour" }, Object.entries(hair.dyes).map(([id, name]) => h("button.dye", { type: "button", dataset: { key: `dye-${id}` }, ariaPressed: String(id === chosen("dye")), onclick: pick("dye", id) },
          h("i", { style: `--dye:${DYES[id][0]}` }), name))),
        h("div.closet__do", wanted.length
          ? [h("p", h("b", wanted.map((kind) => names[kind][trying[kind]]).join(". ")), " ", h("span", far ? "The follicle bar's at the Mall, on a day off." : fee ? `${won(fee)}. You've got ${won(state.purse)}.` : "Free, this time.")),
            far ? null : button("That one", commit, { class: "main", disabled: fee > state.purse, dataset: { key: "commit" } }),
            button("Leave it", () => { this.trying = {}; this.panel.refresh(); }, { class: "quiet" })]
          : h("p", h("span", "Pick a cut or a colour, and look in the mirror.")))));
  }

  /* ----------------------------------------------------------------- bag */

  bag() {
    const { state, story, free } = this;
    const mine = story.wardrobe.items.filter((item) => item.slot === BAG && state.owned[item.id]);
    const on = Object.keys(state.buffs).map((id) => itemOf(story, id));
    const mirror = this.#mirror();
    const post = state.post.map((id) => itemOf(story, id).name);
    return h("div.closet", { onpointerleave: () => mirror.show(null) }, mirror.node, h("div.closet__rack", this.#purse(),
      h("p.panel__note", "Things to eat, drink, light, throw and give away. Whatever they do to your levels, it's gone by bedtime."),
      on.length ? h("section", h("h3", "Until bedtime"), h("ul.things", on.map((item) => this.#thing(item, null, { lift: item.use.lift, state: "is-on", note: rich(item.use.line), actions: h("span", "Used") })))) : null,
      post.length ? h("p.panel__note", `In the post: ${post.join(", ")}. It comes in the night.`) : null,
      mine.length ? h("section", on.length ? h("h3", "In the bag") : null, h("ul.things", mine.map((item) => {
        const given = Object.keys(item.gift || {}).filter((who) => free && this.player.game.about.some((one) => one.who === who) && !state.gave[who]);
        const name = (who) => story.characters.find(({ id }) => id === who).name;
        return this.#thing(item, mirror, {
          lift: item.use?.lift, count: state.owned[item.id], note: rich(item.about),
          actions: [
            item.use ? state.buffs[item.id] ? h("span", "Still working") : button("Use it", () => this.#act("use", item.id), { dataset: { key: item.id }, disabled: !free }) : null,
            ...given.slice(0, 1).map((who) => button(`Give it to ${name(who)}`, () => { const done = this.player.deed("give", item.id, 0, { quiet: true }); this.panel.dialog.close(); if (done) this.player.after(done); }, { dataset: { key: `give-${item.id}` } })),
            !item.use && !given.length ? h("span", item.id === story.romance?.rings ? "For when you ask somebody" : "It's a present") : null,
          ],
        });
      }))) : h("p", "There's nothing in it but a receipt."),
      free ? null : h("p.panel__note", "You can use things on a day off.")));
  }

  /* --------------------------------------------------------------- shops */

  shop(id) {
    const shop = shopOf(this.story, id);
    const mirror = this.#mirror();
    return h("div.closet", { style: `--sign:${shop.color}`, onpointerleave: () => mirror.show(null) }, mirror.node,
      h("div.closet__rack",
        h("div.closet__shop", h("strong", { lang: "ko", ariaHidden: "true" }, shop.sign), this.#purse()),
        h("p.panel__note", rich(shop.about)), this.#shelves(shop, mirror)));
  }

  #shelves(shop, mirror) {
    const { state, story } = this;
    if (!this.player.game.open(shop)) return h("p", rich(shop.shut || "It's shut."), " ", h("small", reason(barsTo(shop.door, state.meters.level))));
    return h("ul.things", story.wardrobe.items.filter((item) => sells(shop, item)).map((item) => {
      const carried = item.slot === BAG;
      const owned = state.owned[item.id];
      const on = state.worn[item.slot] === item.id;
      const ok = fits(story, state, item.id);
      const key = { dataset: { key: item.id } };
      const price = item.price + (shop.post ? shop.fee : 0);
      const coming = state.post.includes(item.id);
      const verb = shop.post ? "order" : "buy";
      const later = !ok && !shop.post;
      return this.#thing(item, mirror, {
        state: on ? "is-on" : ok ? "" : "is-no",
        lift: carried ? item.use?.lift : item.lift,
        count: carried ? owned : 0,
        note: ok ? rich(item.about) : this.#misfit(item),
        actions: coming ? h("span", "In the post")
          : owned && !carried ? (on ? button("Take off", () => this.#act("off", item.slot), key) : ok ? button("Put on", () => this.#act("wear", item.id), key) : h("span", "Yours"))
            : button(later ? [won(price), h("small", "for later")] : won(price), () => this.#act(verb, item.id), { ...key, class: "is-price", disabled: state.purse < price, ariaLabel: `${shop.post ? "Order" : "Buy"} ${item.name}${later ? " for later" : ""}, ${won(price)}` }),
      });
    }));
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
      buy: () => {
        const mirror = this.#mirror();
        return h("div.closet", { style: `--sign:${shop.color}`, onpointerleave: () => mirror.show(null) }, mirror.node, h("div.closet__rack",
          h("div.closet__shop", h("strong", { lang: "ko", ariaHidden: "true" }, shop.sign), this.#purse()),
          h("p.panel__note", rich(shop.about), ` ${won(shop.fee)} for the post, and it's on the mat in the morning.`), this.#shelves(shop, mirror)));
      },
    };
    const names = [["read", "Look it up", "ask.net"], ["watch", "Watch", "up-next.tv"], ...(shop ? [["buy", "Buy", "bballi.shop"]] : [])];
    const [, , address] = names.find(([id]) => id === this.screen) || names[0];
    return h("div.screen", h("div.screen__bar", { role: "group", ariaLabel: "The computer" }, names.map(([id, name]) => button(name, open(id), { ariaPressed: String(id === this.screen), dataset: { key: `screen-${id}` } })), h("span", { ariaHidden: "true" }, address)),
      h("div.screen__page", { class: `is-${this.screen}` }, pages[this.screen]()));
  }

  #watch(act) {
    const done = this.player.deed("act", act.id, 0, { quiet: true });
    if (!done) return;
    this.panel.dialog.close();
    this.player.after(done);
  }
}
