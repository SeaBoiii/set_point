// A day off: everywhere there is to go, and what there is to do once you're there.
// It fills the picture and the band. The pages that open over them are in
// closet.js, computer.js and hearts.js, and the rules are in city.js.

import { PARTS, PART_NAMES, WORTH, allows, eventsOn, familiar, openAt, shopsAt, sightOf, wantOf } from "./city.js";
import { DATED, heartOf, isKnown, partnerOf, tieOf, wants } from "./romance.js";
import { barsTo, itemOf, won } from "./wardrobe.js";
import { isFree, passes } from "./engine.js";
import { ICONS, icon } from "./art/icons.js";
import { locate, sceneryThumb } from "./art/scenery.js";
import { avatar } from "./art/portraits.js";
import { h, $, phone, rich } from "./dom.js";
import { store } from "./store.js";
import { lifts, reason } from "./closet.js";
import { hearts } from "./hearts.js";

const NEXT = { d: "On to the evening", e: "On to the night", n: "Home, and to bed" };
const COUNT = { 3: "Three", 6: "Six", 9: "Nine" };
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
    this.at = null; // the place they're thinking of going to
    // The places end where the band starts.
    new ResizeObserver(([{ target }]) => target.offsetHeight && $("#app").style.setProperty("--deck", `${target.offsetHeight}px`)).observe($("#band"));
  }

  get game() { return this.player.game; }
  get state() { return this.game.state; }
  get story() { return this.player.story; }

  /** Say something, for as long as they're here and it's still this part of the day. */
  say(text, who = null) {
    this.said = { text, who, at: this.state.at, clock: this.state.clock };
  }

  /* ----------------------------------------------------------------- words */

  get #said() { return this.said && this.said.at === this.state.at && this.said.clock === this.state.clock ? this.said.text : null; }

  /** What the band says: { title, note, text }. */
  words({ place, part, left, day }) {
    const { state, story } = this;
    const said = this.#said;
    const when = `${["First", "Second", "Third"][day] || "Last"} day, ${PART_NAMES[part].toLowerCase()}`;
    if (place) return { title: place.name, note: when, text: said || place.quiet[state.clock % place.quiet.length] };
    if (!left) return { title: "Seoul", note: "The days are over", text: said || "That's both days gone. All over the city, somebody's putting the chairs up." };
    const start = { d: "Where to?", e: "It's evening. Where to?", n: "It's late, and hardly anything's shut. Where to?" }[part];
    return { title: "Seoul", note: when, text: said || (state.clock ? start : `${COUNT[story.scenes[state.scene].free * PARTS.length] || "Some"} outings, and nobody's waiting for you. Where to?`) };
  }

  /** The parts of the days off, gone and to come, and the purse. */
  meter({ left, part }) {
    const { clock, days, purse } = this.state;
    return h("div.hud", { title: `${left} ${left === 1 ? "outing" : "outings"} left` },
      h("span.hud__days", { role: "img", ariaLabel: `${left} ${left === 1 ? "outing" : "outings"} left` }, Array.from({ length: days * PARTS.length }, (_, at) =>
        h("i", { class: at < clock ? "is-gone" : at === clock ? "is-now" : "", svg: icon(PARTS[at % PARTS.length]) }))),
      h("b", won(purse)), left ? null : h("span.unseen", PART_NAMES[part]));
  }

  /* ---------------------------------------------------------------- places */

  /** Lay out everywhere there is to go, or put it all away. */
  show(free) {
    const open = Boolean(free && !free.place);
    const fresh = open && this.layer.hidden;
    this.layer.hidden = !open;
    $("#app").classList.toggle("is-city", open);
    $("#app").classList.toggle("is-place", Boolean(free?.place));
    if (!open || !free.left) this.at = null;
    $("#app").classList.toggle("is-picked", Boolean(this.at));
    this.#watch();
    if (!open) return;
    const places = this.story.city.places.filter((place) => passes(place.if, this.state));
    const now = places.filter((place) => openAt(place, free.part));
    const shut = places.filter((place) => !now.includes(place));
    // "New" says something only once most of them aren't.
    const fresher = places.filter((place) => place.id !== "home" && !this.state.tally[`been.${place.id}`]);
    const isNew = (place) => fresher.length * 2 <= places.length && fresher.includes(place);
    this.layer.replaceChildren(...[
      // On a phone, where the band's kept small. Once they know what to do, it's only there if there's something to say.
      store.tip("city") < 2 || !free.left || this.#said ? h("p.city__ask", { ariaHidden: "true" }, rich(this.words(free).text), store.tip("city") < 2 ? h("b", " Tap one to look.") : null) : null,
      free.left ? this.#asked(free) : null,
      h("ul.spots", now.map((place) => this.#spot(place, free, isNew(place)))),
      shut.length ? h("h2.city__shut", "Shut just now") : null,
      shut.length ? h("ul.spots.is-shut", shut.map((place) => this.#spot(place, free))) : null,
    ].filter(Boolean));
    if (fresh) this.layer.scrollTop = 0;
  }

  /** Where something could be done now: the first of its places that's open. */
  #where(at, part) {
    return [at || []].flat().map((id) => this.story.city.places.find((place) => place.id === id)).find((place) => place && openAt(place, part) && passes(place.if, this.state));
  }

  /** What's on, and what Saem would like. Tapping either picks out the place. */
  #asked({ part }) {
    const { state, story } = this;
    const pointer = (place) => (place ? { onclick: () => this.#point(place, this.game.view.free, true) } : { disabled: true });
    const on = eventsOn(story, state).map((event) => {
      const place = this.#where(event.at, part);
      const now = place && event.when.includes(part);
      const { name } = story.city.places.find(({ id }) => id === event.at);
      return h("button.on", { type: "button", ...pointer(place) }, h("i", { svg: icon("star") }), h("span", h("b", event.name), h("small", h("span.on__note", rich(event.note), " "), `${name}, ${now ? "now" : event.when.split("").map((one) => PART_NAMES[one].toLowerCase()).join(" or ")}.`)));
    });
    const asked = state.asked.map(({ id, met }) => ({ ...wantOf(story, id), met })).filter(({ text }) => text);
    const left = asked.filter(({ met }) => !met).length;
    // On a phone, it's folded up after the first outing, so that the places come first.
    const when = `${state.scene}, ${state.clock ? "later" : "first"}`;
    const open = this.folded?.when === when ? this.folded.open : !state.clock || !phone.matches;
    const note = !left ? "All of it. Thank you" : state.clock ? `${asked.length - left} of ${asked.length} done` : `${won(WORTH.one)} each, ${won(WORTH.one * asked.length + WORTH.all)} the lot`;
    return on.length || asked.length ? h("div.asked", on,
      asked.length ? h("details.saem", { open, ontoggle: ({ target }) => { this.folded = { when, open: target.open }; } }, h("summary", h("b", "Saem asks"), h("small", note)),
        h("ul", asked.map(({ text, met, at }) => h("li", { class: met ? "is-met" : "" }, h("button", { type: "button", ...(met ? { disabled: true } : pointer(this.#where(at, part))) },
          h("i", { svg: met ? icon("tick") : "" }), h("span", text), met ? h("span.unseen", "Done.") : null))))) : null) : null;
  }

  #spot(place, free, isNew = false) {
    const { state } = this;
    const open = openAt(place, free.part);
    const about = open ? this.#company(place, free.part) : [];
    const has = ({ at }) => [at || []].flat().includes(place.id);
    const isOn = open && eventsOn(this.story, state).some((event) => event.at === place.id && event.when.includes(free.part));
    const isAsked = open && state.asked.some(({ id, met }) => !met && has(wantOf(this.story, id) || {}));
    const back = open && !isOn && familiar(this.story, state, place.id);
    const loves = about.filter(({ who }) => tieOf(state, who) >= DATED);
    return h("li", h("button.spot", {
      type: "button", disabled: !free.left, dataset: { spot: place.id }, ariaPressed: String(this.at === place.id),
      ariaLabel: `${place.name}. ${place.for}${open ? "" : `. ${this.#hours(place)}`}${isOn ? ". Something's on" : ""}${back ? `. ${back}` : ""}${about.length ? `. ${about.map(({ who }) => this.#name(who)).join(" and ")} might be there` : ""}`,
      onclick: () => this.#point(place, free),
    },
    h("span.spot__art", { svg: sceneryThumb(sightOf(place, open ? free.part : PARTS.find((part) => openAt(place, part)))) },
      open ? (isOn ? h("em.is-on", "On now") : back ? h("em.is-back", back) : isAsked ? h("em.is-asked", "Saem asks") : isNew ? h("em", "New") : null) : h("em", this.#hours(place)),
      about.length ? h("span.spot__who", about.map(({ who }) => h("i", { svg: avatar(who, { expression: "warm" }), style: `--who:${this.#colour(who)}`, class: loves.some((one) => one.who === who) ? "is-love" : "" }))) : null),
    h("b", place.name), h("small", place.for)));
  }

  /** "Opens in the evening" */
  #hours(place) {
    const [first] = PARTS.filter((part) => openAt(place, part));
    return { d: "Opens in the daytime", e: "Opens in the evening", n: "Opens at night" }[first];
  }

  /** Choose a place, or none. Choosing the same one again goes there, unless it's only being pointed out. */
  #point(place, free, only = false) {
    if (place && !only && this.at === place.id && openAt(place, free.part)) {
      this.#go(place);
      return;
    }
    this.at = place?.id || null;
    if (place) store.tipped("city");
    for (const spot of this.layer.querySelectorAll(".spot")) spot.ariaPressed = String(spot.dataset.spot === this.at);
    const { scrollTop } = this.layer;
    this.player.redraw();
    this.layer.scrollTop = scrollTop;
    const chosen = this.at && this.layer.querySelector(`[data-spot="${this.at}"]`);
    chosen?.focus({ preventScroll: true });
    // The details take up some of the room, once they're there.
    requestAnimationFrame(() => chosen?.scrollIntoView({ block: "nearest", behavior: this.player.still ? "auto" : "smooth" }));
  }

  /** On a phone, the back button puts a place back before it does anything else. */
  #watch() {
    if (Boolean(this.at) === Boolean(this.watcher) || !window.CloseWatcher || !matchMedia("(pointer: coarse)").matches) return;
    if (!this.at) {
      this.watcher.destroy();
      this.watcher = null;
      return;
    }
    this.watcher = new CloseWatcher();
    this.watcher.onclose = () => {
      this.watcher = null;
      if (this.at) this.#point(null);
    };
  }

  #go(place) {
    this.at = null;
    this.player.deed("go", place.id, roll(5040));
  }

  #name(who) { return this.story.characters.find(({ id }) => id === who)?.name || who; }

  #colour(who) { return this.story.characters.find(({ id }) => id === who)?.color; }

  /** Who'd be there, that the reader knows. */
  #company(place, part) {
    return (place.who || []).filter(({ who, when, if: only }) => (!when || when.includes(part)) && passes(only, this.state) && (!partnerOf(this.story, who) || isKnown(partnerOf(this.story, who), this.state)));
  }

  /** The place they're thinking of: where it is, and what they'd find. */
  card({ part }) {
    const place = this.story.city.places.find(({ id }) => id === this.at);
    if (!place) return null;
    const { state, story } = this;
    const shops = shopsAt(story, place, part).filter((shop) => !shop.post && passes(shop.if, state));
    const jobs = story.wardrobe.jobs.filter((job) => allows(job, place, part) && passes(job.if, state) && !state.shifts[job.id] && !barsTo(job.needs, state.meters.level).length);
    const open = openAt(place, part);
    const on = open && eventsOn(story, state).find((event) => event.at === place.id && event.when.includes(part));
    return h("div.where",
      h("div.where__map", { svg: locate(...place.pin), ariaHidden: "true" }),
      h("h2", place.name, h("small", place.area)),
      // What's on there now says more than what the place is always like.
      on ? h("p.where__on", h("b", `${on.name}.`), " ", rich(on.note)) : h("p.where__about", open ? "" : `${this.#hours(place)}. `, rich(place.about)),
      open ? h("ul.where__tags",
        this.#company(place, part).map(({ who }) => h("li.is-face", h("i", { svg: avatar(who, { expression: "warm" }), style: `--who:${this.#colour(who)}` }), this.#name(who))),
        shops.map((shop) => h("li", h("b", { lang: "ko", style: `--sign:${shop.color}`, ariaHidden: "true" }, shop.sign), shop.name)),
        jobs.length ? h("li", h("b.is-won", { ariaHidden: "true" }, "₩"), jobs.length > 1 ? `${jobs.length} jobs` : "Work") : null) : null);
  }

  /** The buttons under the places. */
  errands(free) {
    const { state, story, player } = this;
    const place = story.city.places.find(({ id }) => id === this.at);
    const next = player.chapters.get(story.scenes[story.scenes[state.scene].next]?.label);
    const seeing = (story.romance?.people || []).filter((person) => isKnown(person, state) && (tieOf(state, person.who) || !wants(story, state, person, "date").length));
    if (place) {
      return [
        openAt(place, free.part) ? { icon: "go", text: `Go ${place.id === "home" ? "home" : `to ${place.name.replace(/^The /, "the ")}`}.`, run: () => this.#go(place), main: true } : null,
        { icon: "back", text: "Not there.", run: () => this.#point(null) },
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
        note: known ? [hearts(heartOf(state, who)), state.talked[who] ? "" : h("span", "Talk")] : "Give something", run: () => panel.person(who) };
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
