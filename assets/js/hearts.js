// The people: everybody you've met, and a page for each one that you could fall
// for. The rules, and what everything's worth, are in romance.js.

import { PARTS, PART_NAMES, openAt, partOf, placeOf } from "./city.js";
import { DATED, MARRIED, NIGHT, OFFICIAL, STEADY, TIES, WAYS, heartOf, isKnown, isType, partnerOf, spouse, talkEffects, tieOf, wants } from "./romance.js";
import { itemOf, shopOf, won } from "./wardrobe.js";
import { avatar, portrait } from "./art/portraits.js";
import { icon } from "./art/icons.js";
import { sceneryThumb } from "./art/scenery.js";
import { h, rich } from "./dom.js";
import { lifts } from "./closet.js";

/** "♥\uFE0E 32" */
export const hearts = (points) => h("span.hearts", { ariaLabel: `${points} points` }, h("i", { svg: icon("heart") }), String(points));

const button = (text, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, text);

/** One plain sentence on where you stand with somebody who's only a friend. */
export function standing(bond, from) {
  const gone = bond - from;
  if (gone < 0) return "Is giving you some room.";
  if (gone === 0) return "Is waiting to see.";
  if (gone < 6) return "Is warming to you.";
  if (gone < 14) return "Likes having you about.";
  return "Would pick up on the first ring.";
}

export class Hearts {
  constructor(player, panel) {
    this.player = player;
    this.panel = panel;
  }

  get state() { return this.player.game.state; }
  get story() { return this.player.story; }
  get free() { return this.player.game.view.free; }
  #cast(who) { return this.story.characters.find(({ id }) => id === who); }

  /** The points, with a mark at each step. */
  #bar(who) {
    const { needs } = this.story.romance;
    const points = heartOf(this.state, who);
    return h("div.heartbar", { role: "img", ariaLabel: `${points} points out of 100`, style: `--value:${points}` }, h("i"), Object.values(needs).map((need) => h("u", { class: points >= need ? "is-past" : "", style: `left:${need}%` })));
  }

  /** The next step with somebody, and the hearts that it takes. */
  #next(who) {
    const { needs } = this.story.romance;
    const tie = tieOf(this.state, who);
    const [text, need] = tie < DATED ? ["go out together", needs.date] : tie < NIGHT ? ["a night", needs.night] : tie < OFFICIAL ? ["make it official", needs.official] : tie < MARRIED && !spouse(this.state) ? ["marry", needs.marry] : [];
    return text ? h("p.person__next", `Next: ${text}`, heartOf(this.state, who) < need ? [", at ", hearts(need)] : ".") : null;
  }

  /* ---------------------------------------------------------------- people */

  list() {
    const { game, story } = this.player;
    const { state } = this;
    // Only the ones you've met, so that the list gives nothing away.
    const met = new Set([...game.history, state].flatMap(({ play, i }) => {
      const beat = play.beats[i];
      return beat ? [beat.who, ...beat.stage.map(({ id }) => id)] : [];
    }));
    // A save from an edited story has no history, but it has what came of it.
    for (const { id } of story.characters) if (heartOf(state, id) || state.meters.bond[id] !== story.meters.bond[id]) met.add(id);
    const lovable = (story.romance?.people || []).filter((person) => (person.if || met.has(person.who)) && isKnown(person, state));
    const others = story.characters.filter(({ id }) => met.has(id) && !lovable.some(({ who }) => who === id));
    if (!lovable.length && !others.length) return h("p.panel__note", "You haven't met anybody yet.");
    const face = (id, expression) => h("div.person__face", { svg: avatar(id, { expression }) });
    return [
      lovable.length ? h("section", h("p.panel__note", "Anybody here might be more than a friend. You can see as many of them as will have you. You can marry one."),
        h("ul.people", lovable.map((person) => {
          const c = this.#cast(person.who);
          const tie = tieOf(state, person.who);
          return h("li.person", { style: `--who:${c.color}` }, face(c.id, tie >= NIGHT ? "warm" : "soft"),
            h("div.person__about", h("h3", button(c.name, () => this.panel.person(person.who), { dataset: { key: `person-${c.id}` } })), h("p.person__role", tie ? `${c.role}. ${TIES[tie]}.` : c.role),
              h("div.person__heart", hearts(heartOf(state, person.who)), this.#bar(person.who)),
              this.#next(person.who)),
            h("i.person__more", { svg: icon("more"), ariaHidden: "true" }));
        }))) : null,
      others.length ? h("section", lovable.length ? h("h2.panel__title", "Everybody else") : null, h("ul.people", others.map((c) => {
        const bond = state.meters.bond[c.id];
        const from = story.meters.bond[c.id];
        return h("li.person", { style: `--who:${c.color}` }, face(c.id, bond === undefined ? "neutral" : bond > from + 5 ? "warm" : bond < from ? "guarded" : "soft"),
          h("div.person__about", h("h3", c.name), h("p.person__role", c.role),
            bond === undefined ? null : h("p.person__standing", rich(standing(bond, from))), h("p.person__bio", rich(c.bio))));
      }))) : null,
    ];
  }

  /* ------------------------------------------------------------ one person */

  /** Say what's in the way of a step, in words. */
  #why({ why, need, have, who }, person) {
    const { story, state } = this;
    const { t, e } = state.meters.level;
    if (why === "points") return h("span", hearts(need), ` You're at ${have}.`);
    if (why === "date") return h("span", "Go out together first.");
    if (why === "type") return h("span", `Not at T ${t} and E ${e}. Likes ${person.likes}.`);
    if (why === "late") return h("span", "After dark.");
    if (why === "official") return h("span", "Make it official first.");
    if (why === "rings") return h("span", `It takes two rings. ${shopOf(story, itemOf(story, story.romance.rings).shop).name} has some.`);
    if (why === "married") return h("span", `You're married to ${this.#cast(who).name}.`);
    return null;
  }

  /** Do it, close the page, and let the story show what happened. */
  #do(verb, id, n) {
    const { player } = this;
    const done = player.deed(verb, id, n, { quiet: true });
    if (!done) return;
    if (this.panel.isOpen) this.panel.dialog.close();
    player.after(done);
  }

  page(who) {
    const { state, story, free } = this;
    const c = this.#cast(who);
    const person = partnerOf(story, who);
    const known = person && isKnown(person, state);
    const here = Boolean(free && this.player.game.about.some((one) => one.who === who));
    const presents = here && !state.gave[who] ? Object.keys(state.owned).map((id) => itemOf(story, id)).filter((item) => item?.gift?.[who] && !Object.values(state.worn).includes(item.id)) : [];
    const give = presents.length ? h("section", h("h3", "Give a present"), h("div.moves", presents.map((item) => button([h("b", item.name), h("small", "One a day off")], () => this.#do("give", item.id), { dataset: { key: `give-${item.id}` } })))) : null;
    const tie = known ? tieOf(state, who) : 0;
    const head = h("header.lover__head", { style: `--who:${c.color}` },
      h("div.lover__face", { svg: portrait(who, { expression: tie >= NIGHT ? "soft" : "warm" }) }),
      h("div", h("h2", `${c.role}${known ? `, ${person.age}` : ""}`),
        known ? [h("p.lover__tie", hearts(heartOf(state, who)), " ", tie ? TIES[tie] : "Nothing yet"), this.#bar(who)] : null));
    if (!known) return h("div.lover", head, h("p", rich(c.bio)), give);

    const type = isType(person, state);
    const { t, e } = state.meters.level;
    const talk = this.#talk(person, here);
    return h("div.lover", head,
      here ? [talk, give] : null, // what there's to do now comes before what there is to know
      h("p", rich(person.about)),
      h("dl.lover__likes",
        h("div", { class: `is-${person.way}` }, h("dt", WAYS[person.way]), h("dd", { leads: "Let them, and it goes further.", follows: "Go first, and it goes further.", turns: "Swap over each time, and it goes further." }[person.way])),
        h("div", { class: type ? "is-yes" : "" }, h("dt", `Likes ${person.likes}`), h("dd", type ? "That's you, just now." : `You're at T ${t} and E ${e}.`)),
        tie >= NIGHT && person.fancies ? h("div", { class: state.worn.under === person.fancies ? "is-yes" : "" }, h("dt", `Likes: ${itemOf(story, person.fancies).name.toLowerCase()}`), h("dd", state.worn.under === person.fancies ? "You've got it on." : state.owned[person.fancies] ? "You own that." : `${shopOf(story, itemOf(story, person.fancies).shop).name} has it.`)) : null),
      here ? null : talk, this.#dates(person, here), this.#steps(person, here, tie),
      tie >= DATED && tie < MARRIED && free && (here || !free.place) ? button("Call it off", () => this.#end(person), { class: "quiet" }) : null);
  }

  #talk({ who, way }, here) {
    const { state, free, story } = this;
    const { name } = this.#cast(who);
    if (!here) {
      const when = story.city.places.filter((place) => place.who?.some((one) => one.who === who)).map((place) => place.name);
      return free ? h("section", h("h3", "Talk"), h("p.lover__no", free.place ? "Not here just now. " : "", `Try ${when.join(", or ")}. ${partnerOf(story, who).where}.`)) : null;
    }
    if (state.talked[who]) return h("section", h("h3", "Talk"), h("p.lover__no", "You've talked. Leave some for next time."));
    const last = state.turns[who];
    return h("section", h("h3", "Talk"), h("div.moves",
      [["Take the lead", 0], [`Let ${name} lead`, 1], ["Just talk", 2]].map(([text, n]) => button([h("b", text), lifts(talkEffects(n).level), way === "turns" && last === n ? h("small", "Same as last time") : null], () => this.#do("talk", who, n), { dataset: { key: `talk-${n}` } }))));
  }

  #dates(person, here) {
    const { state, story, free } = this;
    const { who, dates } = person;
    const bars = wants(story, state, person, "date");
    const part = partOf(state.clock);
    const can = free?.left && (!free.place || here) && !(free.place && state.busy);
    return h("section", h("h3", "Go out"),
      bars.length ? h("p.lover__no", bars.map((bar) => this.#why(bar, person))) : h("ul.steps", dates.map((date) => {
        const place = placeOf(story, date.at);
        const open = PARTS.filter((one) => (date.when || "den").includes(one) && openAt(place, one));
        const now = open.includes(part);
        const dear = (date.cost || 0) > state.purse;
        const times = state.tally[`did.${date.id}`];
        return h("li.step", h("div", h("b", date.name), h("span", [place.name, date.cost ? won(date.cost) : "", times ? "You've done this one" : ""].filter(Boolean).join(". "))),
          !now ? h("span.step__no", open.map((one) => PART_NAMES[one]).join(", ")) : !can ? h("span.step__no", free?.place ? "Next outing" : "On a day off") : dear ? h("span.step__no", "Too dear") : button("Go", () => this.#do("date", date.id), { dataset: { key: `date-${date.id}` }, ariaLabel: `Go: ${date.name}` }));
      })));
  }

  #steps(person, here, tie) {
    const { state, story, free } = this;
    const { who } = person;
    const { name } = this.#cast(who);
    const can = free?.left && (!free.place || here);
    const step = (verb, title, text, action) => {
      const bars = wants(story, state, person, verb);
      const done = bars[0]?.why === "done";
      return h("li.step", { class: done ? "is-done" : "" },
        h("div", h("b", title), done ? h("span", text.done) : bars.length ? h("span", bars.map((bar) => this.#why(bar, person))) : h("span", text.open)),
        done ? h("i.step__tick", { svg: icon("heart") }) : bars.length ? null : can ? button(action, () => this.#do(verb, who), { dataset: { key: verb } }) : h("span.step__no", "On a day off"));
    };
    return h("section", h("h3", "Get closer"), h("ul.steps",
      step("night", tie < NIGHT ? "One night" : tie < STEADY ? "Another night" : "Spend the night", { open: tie < NIGHT ? "See what it is in the morning." : tie >= OFFICIAL ? "Any night you like." : "It's getting to be a habit." }, "Stay"),
      step("official", "Make it official", { open: "Say so, out loud. It needn't be the only one.", done: "Everybody knows." }, "Ask"),
      step("marry", "Marry", { open: `You can only do this once. ${name} is waiting for you to finish the sentence.`, done: "Done, with rings." }, "Propose")));
  }

  async #end({ who }) {
    if (await this.player.confirm(`Call it off with ${this.#cast(who).name}? It goes back to nearly nothing.`, "Call it off", "Don't")) this.#do("end", who);
  }

  /** What came of it, and what became of everybody else, for the last page. */
  static after(story, loves, others) {
    const find = (who) => story.characters.find(({ id }) => id === who);
    const row = ({ who, bg, name, line, love }) => h("li", { class: love ? "is-love" : "" },
      h("i", { svg: who ? avatar(who, { expression: "warm" }) : sceneryThumb(bg), style: who ? `--who:${find(who)?.color}` : "" }),
      h("p", h("b", name), " ", rich(line)));
    const rows = [
      ...loves.map(({ who, line, tie }) => ({ who, name: `${find(who).name}. ${TIES[tie]}`, line, love: true })),
      ...others.map(({ who, bg, name, text }) => ({ who, bg, name, line: text })),
    ];
    return rows.length ? h("section.after", h("h3", "What became of everybody"), h("ul", rows.map(row))) : null;
  }
}
