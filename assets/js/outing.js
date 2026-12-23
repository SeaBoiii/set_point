// A day off: the map with its pins, and what there is to do once you're there.
// It fills the picture and the band. The pages that open over them are in
// closet.js, computer.js and hearts.js, and the rules are in city.js.

import { PARTS, PART_NAMES, allows, openAt, shopsAt } from "./city.js";
import { DATED, heartOf, isKnown, partnerOf, tieOf, wants } from "./romance.js";
import { barsTo, itemOf, won } from "./wardrobe.js";
import { isFree, passes } from "./engine.js";
import { MAP } from "./art/town.js";
import { ICONS, icon } from "./art/icons.js";
import { framing } from "./art/scenery.js";
import { avatar } from "./art/portraits.js";
import { h, $, rich } from "./dom.js";
import { lifts, reason } from "./closet.js";
import { hearts } from "./hearts.js";

const NEXT = { d: "On to the evening", e: "On to the night", n: "Home, and to bed" };
const roll = (sides) => Math.floor(Math.random() * sides);

/** T, E, both or neither: what something's likely to raise. */
export const glyphOf = (level = {}) => {
  const up = ["t", "e"].filter((id) => level[id] > 0);
  return h("b.glyph", { class: up.length ? `is-${up.join("")}` : "", ariaHidden: "true" }, up.length ? up.join("").toUpperCase() : "~");
};

export class Outing {
  constructor(player, layer) {
    this.player = player;
    this.layer = layer;
    this.said = null;
    this.pin = null;
    new ResizeObserver(() => this.#place()).observe(layer);
    layer.addEventListener("click", (event) => event.target === layer && this.#point(null));
  }

  get game() { return this.player.game; }
  get state() { return this.game.state; }
  get story() { return this.player.story; }

  /** Say something, for as long as they're here and it's still this part of the day. */
  say(text, who = null) {
    this.said = { text, who, at: this.state.at, clock: this.state.clock };
  }

  /* ----------------------------------------------------------------- words */

  /** What the band says: { title, note, text }. */
  words({ place, part, left, day }) {
    const { state, story } = this;
    const said = this.said && this.said.at === state.at && this.said.clock === state.clock ? this.said.text : null;
    const when = `${["First", "Second", "Third"][day] || "Last"} day, ${PART_NAMES[part].toLowerCase()}`;
    if (place) return { title: place.name, note: when, text: said || place.quiet[state.clock % place.quiet.length] };
    if (!left) return { title: "Seoul", note: "The days are over", text: said || "That's both days gone. All over the city, somebody's putting the chairs up." };
    const start = { d: "Where to?", e: "It's evening. Where to?", n: "It's late, and hardly anything's shut. Where to?" }[part];
    return { title: "Seoul", note: when, text: said || (state.clock ? start : `${story.scenes[state.scene].free * PARTS.length} outings, and nobody's waiting for you. Where to?`) };
  }

  /** The parts of the days off, gone and to come, and the purse. */
  meter({ left, part }) {
    const { clock, days, purse } = this.state;
    return h("div.hud", { title: `${left} ${left === 1 ? "outing" : "outings"} left` },
      h("span.hud__days", { role: "img", ariaLabel: `${left} ${left === 1 ? "outing" : "outings"} left` }, Array.from({ length: days * PARTS.length }, (_, at) =>
        h("i", { class: at < clock ? "is-gone" : at === clock ? "is-now" : "", svg: icon(PARTS[at % PARTS.length]) }))),
      h("b", won(purse)), left ? null : h("span.unseen", PART_NAMES[part]));
  }

  /* ------------------------------------------------------------------- map */

  /** Put the pins up, or take them down. */
  show(free) {
    const open = Boolean(free && !free.place);
    this.layer.hidden = !open;
    $("#app").classList.toggle("is-map", open);
    if (!open) {
      this.pin = null;
      return;
    }
    const { story, state } = this;
    if (!free.left) this.pin = null;
    const places = story.city.places.filter((place) => passes(place.if, state));
    this.layer.replaceChildren(...places.map((place) => {
      const shut = !openAt(place, free.part);
      const loves = this.#company(place, free.part).filter(({ who }) => tieOf(state, who) >= DATED);
      return h("button.pin", {
        type: "button", class: `${shut || !free.left ? "is-shut" : ""} ${state.tally[`been.${place.id}`] ? "" : "is-new"}`, disabled: !free.left,
        dataset: { pin: place.id, x: place.pin[0], y: place.pin[1] }, ariaPressed: String(this.pin === place.id),
        ariaLabel: `${place.name}. ${place.area}${shut ? ". Shut" : ""}${loves.length ? `. ${loves.map(({ who }) => this.#name(who)).join(" and ")} might be there` : ""}`,
        onclick: () => this.#point(place, free),
      }, h("i", { svg: icon(ICONS[place.id] ? place.id : "pin") }), h("span", place.short || place.name.replace(/^The /, "")), loves.length ? h("em", { svg: icon("heart") }) : null);
    }));
    this.#place();
  }

  #place() {
    const { clientWidth: width, clientHeight: height } = this.layer;
    if (!width || !height) return;
    const [x, y, wide, high] = framing("map", width, height).split(" ").map(Number);
    const scale = width / wide;
    this.layer.classList.toggle("is-tight", scale * MAP.width < 620);
    // Without room beside the city, the two tubes lie down along the top.
    $("#app").classList.toggle("is-slim", (width - scale * MAP.width) / 2 < 40);
    for (const pin of this.layer.children) {
      pin.style.left = `${((pin.dataset.x - x) / wide) * width}px`;
      pin.style.top = `${((pin.dataset.y - y) / high) * height}px`;
    }
  }

  /** Choose a pin, or none. Choosing the same one again goes there. */
  #point(place, free) {
    if (place && this.pin === place.id && openAt(place, free.part)) {
      this.#go(place);
      return;
    }
    this.pin = place?.id || null;
    for (const pin of this.layer.children) pin.ariaPressed = String(pin.dataset.pin === this.pin);
    this.player.redraw();
  }

  #go(place) {
    this.pin = null;
    this.player.deed("go", place.id, roll(5040));
  }

  #name(who) { return this.story.characters.find(({ id }) => id === who)?.name || who; }

  /** Who'd be there, that the reader knows. */
  #company(place, part) {
    return (place.who || []).filter(({ who, when, if: only }) => (!when || when.includes(part)) && passes(only, this.state) && (!partnerOf(this.story, who) || isKnown(partnerOf(this.story, who), this.state)));
  }

  /** The place they're pointing at. */
  card({ part }) {
    const place = this.story.city.places.find(({ id }) => id === this.pin);
    if (!place) return null;
    const { state, story } = this;
    const shops = shopsAt(story, place, part).filter((shop) => !shop.post && passes(shop.if, state));
    const jobs = story.wardrobe.jobs.filter((job) => allows(job, place, part) && passes(job.if, state) && !state.shifts[job.id] && !barsTo(job.needs, state.meters.level).length);
    const open = openAt(place, part);
    const when = PARTS.filter((one) => openAt(place, one)).map((one) => PART_NAMES[one].toLowerCase());
    return h("div.where",
      h("h2", place.name, h("small", place.area)),
      h("p", rich(open ? place.about : `It's shut. Open ${when.length > 1 ? "daytime and evening" : when[0] === "daytime" ? "in the daytime" : when[0] === "night" ? "at night" : "in the evening"}.`)),
      open ? h("ul.where__tags",
        this.#company(place, part).map(({ who }) => h("li.is-face", h("i", { svg: avatar(who, { expression: "warm" }), style: `--who:${story.characters.find(({ id }) => id === who)?.color}` }), this.#name(who))),
        shops.map((shop) => h("li", h("b", { lang: "ko", style: `--sign:${shop.color}`, ariaHidden: "true" }, shop.sign), shop.name)),
        jobs.length ? h("li", h("b.is-won", { ariaHidden: "true" }, "₩"), jobs.length > 1 ? `${jobs.length} jobs` : "Work") : null) : null);
  }

  /** The buttons under the map. */
  errands(free) {
    const { state, story, player } = this;
    const place = story.city.places.find(({ id }) => id === this.pin);
    const next = player.chapters.get(story.scenes[story.scenes[state.scene].next]?.label);
    const seeing = (story.romance?.people || []).filter((person) => isKnown(person, state) && (tieOf(state, person.who) || !wants(story, state, person, "date").length));
    if (place) {
      return [
        openAt(place, free.part) ? { icon: "go", text: `Go ${place.id === "home" ? "home" : `to ${place.name.replace(/^The /, "the ")}`}.`, run: () => this.#go(place), main: true } : null,
        { icon: "pin", text: "Somewhere else.", run: () => this.#point(null) },
      ].filter(Boolean);
    }
    return [
      seeing.length && free.left ? { icon: "ring", text: "Ring somebody.", note: seeing.map(({ who }) => this.#name(who)).join(", "), run: () => player.panel.open("people") } : null,
      { icon: "hanger", text: "Get changed.", note: "Clothes, hair, and your bag", run: () => player.panel.open("clothes") },
      { icon: "next", text: free.left ? "Get on with it." : "Get on with it, then.", note: next && `${next.label}: ${next.title}`, main: !free.left, run: () => (free.left > 2 ? this.#sure(free) : player.leaveDay()) },
    ].filter(Boolean);
  }

  async #sure({ left }) {
    if (await this.player.confirm(`There's time for ${left} more outings. Go straight on to next week?`, "Get on with it", "Not yet")) this.player.leaveDay();
  }

  /* ----------------------------------------------------------------- place */

  /** Everything there is to do here, now: [{ glyph, text, note, run, no }] */
  things({ place, part }) {
    const { state, story, game, player } = this;
    const { panel } = player;
    const { wardrobe, city } = story;
    const level = state.meters.level;
    const here = (one) => allows(one, place, part) && passes(one.if, state);
    const locked = (one, run) => {
      const bars = barsTo(one.needs, level);
      return { bars, no: bars.length ? reason(bars) : "", run: bars.length ? () => this.#refuse(`${one.no}\n${reason(bars)}`) : run };
    };

    const people = game.about.map(({ who }) => {
      const person = partnerOf(story, who);
      const known = person && isKnown(person, state);
      const gift = Object.keys(state.owned).some((id) => itemOf(story, id)?.gift?.[who]) && !state.gave[who];
      if (!known && !gift) return null;
      return { glyph: h("span.tile__face", { svg: avatar(who, { expression: "warm" }), style: `--who:${story.characters.find(({ id }) => id === who)?.color}` }), text: this.#name(who),
        note: known ? [hearts(heartOf(state, who)), state.talked[who] ? "" : h("span", "Talk")] : "You've got something for them", run: () => panel.person(who) };
    });

    const shops = shopsAt(story, place, part).filter((shop) => !shop.post && passes(shop.if, state)).map((shop) => {
      const bars = barsTo(shop.door, level);
      return { glyph: h("span.tile__sign", { lang: "ko", style: `--sign:${shop.color}`, ariaHidden: "true" }, [...shop.sign.replace(/[\s·]/g, "")][0]), text: shop.name, no: bars.length ? reason(bars) : "", note: "Have a look",
        run: bars.length ? () => this.#refuse(`${player.deed("knock", shop.id)?.line || shop.shut}\n${reason(bars)}`) : () => panel.shop(shop.id) };
    });

    const jobs = state.busy ? [] : wardrobe.jobs.filter((job) => here(job) && !state.shifts[job.id]).map((job) => {
      const { no, run } = locked(job, () => panel.play(job, (hits) => this.#work(job, hits)));
      return { glyph: h("b.glyph.is-won", { ariaHidden: "true" }, "₩"), text: job.name, no, note: [h("span", won(job.pay)), lifts(job.effects?.level)], run };
    });

    const acts = city.acts.filter((act) => here(act) && !act.screen && (act.quick || !state.busy) && !(act.once && state.tally[`did.${act.id}`])).map((act) => {
      const { no, run } = locked(act, act.game ? () => panel.play(act, (score) => this.#act(act, score)) : () => this.#act(act));
      const best = (act.grades?.at(-1)?.effects || act.effects)?.level;
      const dear = (act.cost || 0) > state.purse;
      return { glyph: act.game === "claw" ? h("b.glyph", { svg: icon("claw") }) : glyphOf(best), text: act.name, no: dear ? `${won(act.cost)}. You've got ${won(state.purse)}.` : no, dead: dear,
        note: act.cost && !/₩/.test(act.note + act.name) ? `${won(act.cost)}. ${act.note}` : act.note, run };
    });

    const computer = city.acts.some((act) => act.screen && here(act)) ? [{ glyph: h("b.glyph", { svg: icon("computer") }), text: "The computer", note: "Look things up, watch things, buy things", run: () => panel.computer() }] : [];
    const { hair, tailor } = wardrobe;
    const bar = hair?.at === place.id && passes(hair.if, state) ? [{ glyph: h("b.glyph", { svg: icon("scissors") }), text: "The follicle bar", note: isFree(state, "hair") ? "Any cut, any colour. The first is free" : `Any cut, any colour, ${won(hair.fee)}`, run: () => panel.open("hair") }] : [];
    const tight = tailor?.at === place.id && passes(tailor.if, state) && Object.keys(state.owned).some((id) => itemOf(story, id)?.needs && !state.altered[id]);
    const sewing = tight ? [{ glyph: h("b.glyph", { svg: icon("needle") }), text: "Have something let out", note: `Nari, ${won(tailor.fee)}. Then it always fits`, run: () => panel.open("clothes") }] : [];
    const bag = Object.keys(state.owned).some((id) => itemOf(story, id)?.use && !state.buffs[id]) ? [{ glyph: h("b.glyph", { svg: icon("bag") }), text: "Your bag", note: "Use something", run: () => panel.open("bag") }] : [];
    return [...people.filter(Boolean), ...shops, ...computer, ...jobs, ...acts, ...bar, ...sewing, ...bag];
  }

  leaving({ part }) {
    return { icon: "next", text: "Leave.", note: NEXT[part], run: () => this.player.deed("leave") };
  }

  #refuse(text) {
    this.say(text);
    this.player.redraw({ typed: true });
  }

  #act(act, score) {
    const done = this.player.deed("act", act.id, score, { quiet: true });
    if (!done) return;
    this.say(done.got ? `${done.line}\nYou've got: ${itemOf(this.story, done.got).name}.` : done.line);
    this.player.redraw({ typed: true });
  }

  #work(job, hits) {
    const done = this.player.deed("work", job.id, hits, { quiet: true });
    if (!done) return;
    const said = done.pay === job.pay ? "" : done.pay > job.pay ? ", with a tip" : done.pay < job.pay * 0.8 ? ", less a bit for what you dropped" : ", less a bit";
    this.say(`${done.line}\n*${won(done.pay)}${said}.*`);
    this.player.redraw({ typed: true });
  }
}
