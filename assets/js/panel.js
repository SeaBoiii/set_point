// Everything that opens over the story, in one dialog, with a bar along the
// bottom where the story's own buttons are. The wardrobe, the shops, the computer,
// the people and the games are in closet.js, hearts.js and games.js.

import { YOU, passes } from "./engine.js";
import { bodyOf, cornerOf, describe, keeps } from "./body.js";
import { avatar, portrait } from "./art/portraits.js";
import { byChapter, chart } from "./art/chart.js";
import { icon } from "./art/icons.js";
import { sceneryThumb, scenery, hasScenery } from "./art/scenery.js";
import { h, $, fullScreen, phone, rich } from "./dom.js";
import { store } from "./store.js";
import { Closet, lifts } from "./closet.js";
import { Hearts } from "./hearts.js";
import { plain, play } from "./games.js";
import { wantOf } from "./city.js";
import { shopOf, wage, won } from "./wardrobe.js";

export const thumbnail = (bg) =>
  hasScenery(bg) ? h("div.thumb", { svg: sceneryThumb(bg) }) : h("div.thumb");

const UNDO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3"/></svg>';

const PORTRAIT_OF = { t: "amused", e: "soft", both: "laugh", low: "tired", even: "warm" };

const when = (time) =>
  new Date(time).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/**
 * An ending, on the paper that Dr Baek's machine would print it on. `print` is
 * the run that reached it: { trace, body }. Without one, it's blank, with a hint.
 */
export function printout(scene, print, large = false) {
  const { bg, hint, line, cast } = scene.ending;
  const flat = [["Prologue", 20, 20], ["Week Twelve", 20, 20]];
  if (!print?.trace) {
    return h("article.printout.is-blank",
      h("p.printout__hint", rich(hint)),
      h("div.printout__chart", { svg: chart(flat, { width: 640, height: 120, labels: false }), ariaHidden: "true" }));
  }
  const mood = PORTRAIT_OF[cornerOf(print.body)];
  return h("article.printout",
    scenery(bg)?.peopled
      // Everybody's in the picture already, so there's a photograph of the reader clipped to it.
      ? h("div.printout__art.is-whole", thumbnail(bg), h("span.printout__you", { svg: avatar(YOU, { expression: mood, body: print.body }) }))
      : h("div.printout__art", thumbnail(bg),
        cast ? h("span.is-guest", { svg: portrait(cast, { expression: "warm" }) }) : null,
        h("span", { svg: portrait(YOU, { expression: mood, body: print.body }) })),
    h("div.printout__text", h("h3", rich(scene.title)), h("p", rich(line))),
    h("div.printout__chart", { svg: chart(print.trace, large && innerWidth > 700 ? { width: 560, height: 200, size: 15 } : { width: 300, height: 150, size: 13 }) }));
}

// The bar along the bottom, and which pages each button leads to. Where there's
// more than one, they're side by side at the top. The wardrobe has its own way round.
const BAR = [
  ["you", "You", ["you"]],
  ["wardrobe", "Wardrobe", ["clothes", "hair", "bag"]],
  ["people", "People", ["people", "town"]],
  ["saves", "Saves", ["saves", "log", "printouts"]],
  ["settings", "Settings", ["settings", "help"]],
];

export class Panel {
  constructor(dialog, player) {
    this.dialog = dialog;
    this.player = player;
    this.closet = new Closet(player, this);
    this.hearts = new Hearts(player, this);
    this.pages = {
      you: ["You", () => this.#you()],
      clothes: ["Wardrobe", () => this.closet.room("clothes")],
      hair: ["Wardrobe", () => this.closet.room("hair")],
      bag: ["Wardrobe", () => this.closet.room("bag")],
      people: ["People", () => this.hearts.list()],
      town: ["Town", () => this.#town()],
      saves: ["Saves", () => this.#saves()],
      log: ["Log", () => this.#log()],
      printouts: ["Printouts", () => this.#printouts()],
      settings: ["Settings", () => this.#settings()],
      help: ["Help", () => this.#help()],
    };
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    // On a phone, the back button goes back one step, if there's a step to go back.
    dialog.addEventListener("cancel", (event) => {
      const back = this.tab ? this.closet.picking && (() => this.closet.home()) : this.page?.back;
      if (event.target !== dialog || !back || !phone.matches) return;
      event.preventDefault();
      back();
    });
    dialog.addEventListener("close", () => {
      this.closet.leave();
      this.page = null;
      player.resume();
    });
  }

  get isOpen() { return this.dialog.open; }

  /** Which pages there are just now: only a few of them mean anything before the story starts. */
  get #open() {
    const inGame = this.player.playing;
    const { wardrobe, city } = this.player.story;
    const here = { log: inGame, you: inGame, people: inGame, clothes: inGame && wardrobe, hair: inGame && wardrobe?.hair, bag: inGame && city, town: inGame && city };
    return Object.keys(this.pages).filter((id) => here[id] ?? true);
  }

  /** Open at a page. Opening the page that is already showing closes the panel. */
  open(tab = "you") {
    this.player.moment.hold(true);
    const open = this.#open;
    if (!open.includes(tab)) tab = open.includes("you") ? "you" : "saves";
    if (this.isOpen && this.tab === tab) return this.dialog.close();
    this.tab = tab;
    this.page = null;
    const [title, render] = this.pages[tab];
    const beside = BAR.find(([, , ids]) => ids.includes(tab))[2].filter((id) => open.includes(id));
    const isRoom = title === "Wardrobe";
    const top = beside.length > 1 && !isRoom
      ? h("nav.panel__beside", { ariaLabel: "Pages" }, beside.map((id) => h("button", { type: "button", id: `page-${id}`, ariaCurrent: id === tab ? "page" : null, onclick: () => id !== this.tab && this.open(id) }, this.pages[id][0])))
      : h("h1.panel__name", title);
    this.#fill(title, top, h("div.panel__body", { id: "panel-body", tabIndex: isRoom ? -1 : 0 }, render()), isRoom ? "is-room" : "");
    if (tab === "log") {
      const body = $(".panel__body", this.dialog);
      body.scrollTop = body.scrollHeight;
      body.focus({ preventScroll: true });
    }
    return undefined;
  }

  /** The wardrobe has gone from one of its pages to another by itself. */
  moved(tab) { this.tab = tab; }

  #fill(title, top, body, kind = "") {
    this.dialog.ariaLabel = title;
    this.dialog.className = `panel ${kind}`;
    this.dialog.replaceChildren(h("div.panel__head", top, this.#close()), body, this.#bar());
    if (!this.isOpen) this.dialog.showModal();
  }

  #close() {
    return h("button.panel__close", { type: "button", onclick: () => this.dialog.close() }, "Close", h("kbd", "Esc"));
  }

  /** The way round the menu. It stays where the story's own buttons are. */
  #bar() {
    const open = this.#open;
    const go = BAR.map(([sign, name, ids]) => [sign, name, ids.filter((id) => open.includes(id))]).filter(([, , ids]) => ids.length);
    const bar = h("nav.menu", { ariaLabel: "Menu" },
      go.map(([sign, name, ids]) => {
        const here = ids.includes(this.tab);
        return h("button", { type: "button", id: `menu-${sign}`, ariaCurrent: here ? "page" : null, autofocus: here, onclick: () => {
          if (here) return sign === "wardrobe" && this.closet.picking ? this.closet.home() : this.top();
          this.closet.leave();
          return this.open(ids[0]);
        } }, h("i", { svg: icon(sign) }), h("span", name));
      }),
      h("button.menu__close", { type: "button", onclick: () => this.dialog.close() }, h("i", { svg: icon("close") }), h("span", "Close")));
    bar.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const all = [...bar.children];
      all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus();
    });
    return bar;
  }

  /* ----------------------------------------------------------------- pages */

  /** A page that isn't in the menu: `render` draws it, and draws it again when something changes. */
  #show(title, render, back = null, kind = "") {
    this.tab = null;
    this.page = { title, render, back, kind };
    const heading = h("h1.panel__name", { id: "panel-name", tabIndex: -1, autofocus: true }, title);
    this.#fill(title, [back ? h("button.panel__back", { type: "button", onclick: back }, h("i", { svg: icon("back") }), "Back") : null, heading], h("div.panel__body", { id: "panel-body" }, render()), kind);
    this.top();
  }

  shop(id, back = null) {
    this.closet.look = null;
    this.#show(shopOf(this.player.story, id).name, () => this.closet.shop(id), back, "is-room");
  }

  computer() { this.#show("The computer", () => this.closet.computer()); }

  /** Somebody's page. From the list of people, there's a way back to it. */
  person(who) {
    const { name } = this.player.story.characters.find((c) => c.id === who);
    this.#show(name, () => this.hearts.page(who), this.isOpen && this.tab === "people" ? () => this.open("people") : null);
  }

  /** Play a job, or something to do, if there's a game to it. `done(score)` comes after the page has closed. */
  play(thing, done) {
    const kind = thing.game || "tape";
    const finish = (score) => {
      if (this.isOpen && this.page?.thing === thing) this.dialog.close();
      done(score);
    };
    if (this.player.still) {
      // Without the moving parts, it goes very well every other time.
      const well = Math.random() < 0.5;
      done(plain(kind) + (well ? { tape: 1, beat: 4 }[kind] || 0 : 0));
      return;
    }
    const skip = thing.pay ? `Just do the shift, for ${won(wage(thing))}` : kind === "claw" ? "Close your eyes, and press" : "Just do it";
    const { pad, page } = play(kind, { style: thing.style }, { art: thing.pay ? sceneryThumb(thing.bg) : null, skip }, finish);
    this.#show(thing.name, () => page, null, "is-game");
    this.page.thing = thing;
    pad.focus({ preventScroll: true });
  }

  /** Whatever part of the page it is that scrolls. */
  get #scroller() { return $("[data-scroll]", this.dialog) || $(".panel__body", this.dialog); }

  top() { this.#scroller.scrollTop = 0; }

  #leave() {
    this.dialog.close();
    this.player.title();
  }

  refresh() {
    if (!this.isOpen) return;
    const { tab, page } = this;
    const { scrollTop } = this.#scroller;
    this.tab = null; // or opening it would close it
    if (page) this.#show(page.title, page.render, page.back, page.kind);
    else this.open(tab);
    this.#scroller.scrollTop = scrollTop;
  }

  /* ------------------------------------------------------------------- log */

  #log() {
    const { game } = this.player;
    const lines = game.transcript();
    return h("ol.log", lines.map((line) => {
      if (line.kind === "scene") {
        return h("li.log__scene", h("b", rich(line.title)), line.place ? h("span", rich(line.place)) : null);
      }
      const again = h("button.log__again", { type: "button", title: "Go back to here", ariaLabel: "Go back to here", onclick: () => this.player.rewind(line.at), svg: UNDO });
      if (line.kind === "choice") return h("li.log__choice", h("p", rich(line.text)), again);
      const speaks = line.name && line.name !== "You" && line.kind !== "action";
      return h("li", { class: `log__line is-${line.kind}` }, speaks ? h("b", line.name) : null, h("p", rich(line.text)), again);
    }));
  }

  /* ------------------------------------------------------------------- you */

  #you() {
    const { state } = this.player.game;
    const body = bodyOf(state);
    const { headline, lines } = describe(body);
    const kept = keeps(state);
    return h("div.you",
      h("div.you__figure", { svg: portrait(YOU, { expression: PORTRAIT_OF[cornerOf(body)], body }) }),
      h("div.you__levels",
        h("h2", headline),
        h("dl", [["t", "Testosterone", "Quick"], ["e", "Estrogen", "Long"]].map(([id, name, nature]) =>
          h("div", { class: `level is-${id}`, style: `--value:${body[id]}` },
            h("dt", name, h("small", nature)), h("dd", h("i"), h("span", String(body[id])))))),
        state.lift.t || state.lift.e ? h("p.you__lift", "What you've got on: ", lifts(state.lift)) : null),
      h("div.you__chart", h("h3", "So far"), h("div", { svg: chart(state.trace, { mode: document.documentElement.dataset.band, width: Math.min(640, innerWidth - 40), height: 200, size: 15 }) }),
        h("details", h("summary", "As numbers"), h("table", h("thead", h("tr", ["", "T", "E"].map((name) => h("th", { scope: "col" }, name)))),
          h("tbody", byChapter(state.trace).map(([label, t, e]) => h("tr", h("th", { scope: "row" }, label), h("td", String(t)), h("td", String(e)))))))),
      h("div.you__lines", h("h3", "How it feels"), h("dl", lines.map(([part, text]) => h("div", h("dt", part), h("dd", rich(text)))))),
      h("div.you__keeps", h("h3", "What stays"),
        kept.length
          ? h("ul", kept.map(([, name, text]) => h("li", h("b", name), " ", rich(text))))
          : h("p", "Nothing yet. The levels go up and down. Some of what they do doesn't.")),
      h("p.panel__note.is-small", "Saem is made up, and so is its timetable. If you want to know what hormones would do to you, ask a doctor."));
  }

  /* ------------------------------------------------------------------ town */

  #town() {
    const { state } = this.player.game;
    const { story } = this.player;
    const { list, places } = story.city;
    const done = list.filter(({ id }) => state.done[id]).length;
    const meetings = Object.entries(story.scenes).filter(([, scene]) => scene.at);
    const met = meetings.filter(([id]) => state.seen[id]).length;
    const asked = state.asked.map(({ id, met }) => ({ ...wantOf(story, id), met })).filter(({ text }) => text);
    return h("div.town",
      asked.length || state.log.length ? h("section.relief", h("h3", "What Saem asks"), h("p", "Three things, whenever you've got days off. It writes down what was a relief."),
        asked.length ? h("ul.saem", asked.map(({ text, met }) => h("li", { class: met ? "is-met" : "" }, h("i", { svg: met ? icon("tick") : "" }), h("span", text), met ? h("span.unseen", " Done.") : null))) : null,
        state.log.length ? h("details", { open: state.log.length < 4 }, h("summary", `The relief log: ${state.log.length}`), h("ol", state.log.toReversed().map(([week, id]) => h("li", h("b", week), rich(wantOf(story, id)?.log || id))))) : null) : null,
      h("section.fridge", h("h3", "On the fridge"), h("p", `In Taeo's writing, mostly. ${done} of ${list.length} done. It pays, from the jar.`),
        h("ul", list.map(({ id, text, pay, gets }) => h("li", { class: state.done[id] ? "is-done" : "" }, h("i", { ariaHidden: "true" }), h("span", rich(text), state.done[id] ? h("span.unseen", " Done.") : null), h("b", pay ? won(pay) : gets ? "A prize" : ""))))),
      h("section", h("h3", `Things that have happened to you: ${met} of ${meetings.length}`),
        h("ul.stamps", places.filter((place) => passes(place.if, state) || state.tally[`been.${place.id}`]).map((place) => {
          const mine = meetings.filter(([, scene]) => [scene.at].flat()[0] === place.id);
          if (!mine.length) return null;
          return h("li", h("b", place.name), h("div", mine.map(([id, scene]) => h("span", { class: state.seen[id] ? "is-met" : "", title: state.seen[id] ? scene.title : "Not yet" }, state.seen[id] ? rich(scene.title) : "?"))));
        }))));
  }

  /* ----------------------------------------------------------------- saves */

  #saves() {
    const { playing } = this.player;
    const slot = (save, name, index) => {
      const mine = index !== null;
      return h("li.slot", { class: save ? "" : "is-empty" },
        h("div.slot__art", save ? thumbnail(save.bg) : { svg: icon("plus") }, save?.who ? h("span.slot__who", { svg: avatar(save.who, { expression: "warm", body: bodyOf(save) }) }) : null),
        h("div.slot__text", h("b", save ? save.title : "Empty"), h("span", save ? `${save.label}. ${when(save.time)}` : name)),
        h("div.slot__actions",
          save ? h("button", { type: "button", onclick: () => this.player.load(save) }, "Load") : null,
          mine && playing ? h("button", { type: "button", class: "is-quiet", onclick: () => this.#write(index, save) }, save ? "Replace" : "Save here") : null,
          mine && save ? h("button.is-quiet", { type: "button", onclick: () => this.#erase(index) }, "Delete") : null));
    };
    return [
      h("p.panel__note", "Your place is kept automatically. Save here to come back to a moment and choose differently."),
      h("ul.slots",
        store.autosave ? slot(store.autosave, "Automatic", null) : null,
        store.slots.map((save, index) => slot(save, `Slot ${index + 1}`, index))),
    ];
  }

  async #write(index, existing) {
    if (existing && !(await this.player.confirm(`Replace “${existing.title}”?`, "Replace"))) return;
    if (!store.setSlot(index, this.player.snapshot())) await this.player.confirm("This browser won't let the story keep saves. Private windows often don't.", "All right", null);
    this.refresh();
  }

  async #erase(index) {
    if (!(await this.player.confirm(`Delete “${store.slots[index].title}”?`, "Delete"))) return;
    store.setSlot(index, null);
    this.refresh();
  }

  /* ------------------------------------------------------------- printouts */

  #printouts() {
    const all = Object.entries(this.player.story.scenes).filter(([, scene]) => scene.ending);
    const count = all.filter(([id]) => store.endings[id]).length;
    return [
      h("p.panel__note", count === all.length
        ? `All ${all.length}. There's nobody left to turn into.`
        : `${count} of ${all.length} endings found. The blank ones say how to get there.`),
      h("ul.printouts", all.map(([id, scene]) => h("li", printout(scene, store.endings[id])))),
    ];
  }

  /* -------------------------------------------------------------- settings */

  #settings() {
    const { settings } = store;
    const choice = (name, label, options, note) => {
      const id = `set-${name}`;
      return h("fieldset.setting", h("legend", label),
        h("div.segments", options.map(([value, text]) =>
          h("label", h("input", {
            type: "radio", name: id, value: String(value), checked: settings[name] === value,
            onchange: () => this.player.setting(name, value),
          }), h("span", text)))),
        note ? h("p", note) : null);
    };
    return h("div.settings",
      choice("size", "Text size", [["s", "Small"], ["m", "Medium"], ["l", "Large"], ["xl", "Largest"]]),
      choice("speed", "Text speed", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"], ["instant", "Instant"]]),
      choice("auto", "Auto pace", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]], "How long Auto waits on each line."),
      choice("effects", "How a choice lands", [["after", "Show it after"], ["before", "Show it before"], ["off", "Hide it"]], "“Before” prints the numbers under each choice. “Hide it” takes the two tubes away, and lets the mirror tell you."),
      choice("timing", "Timing", [[true, "On"], [false, "Off"]], "Some choices don't wait, some take a while to come to you, and a needle decides what comes off. “Off” shows you everything at once, and leaves the rest to luck."),
      choice("sound", "Sound", [[false, "Off"], [true, "On"]], "Rain, trains and a slow tune."),
      choice("motion", "Movement", [["system", "Follow my device"], ["full", "On"], ["reduced", "Off"]]),
      h("div.setting.is-actions",
        this.player.playing ? h("button", { type: "button", onclick: () => this.#leave() }, "Title screen") : null,
        document.fullscreenEnabled ? h("button", { type: "button", onclick: fullScreen }, "Full screen") : null,
        h("button.is-quiet", { type: "button", onclick: () => this.#reset() }, "Erase everything")));
  }

  async #reset() {
    if (!(await this.player.confirm("Erase every save, printout and setting on this device?", "Erase everything"))) return;
    store.reset();
    location.reload();
  }

  /* ------------------------------------------------------------------ help */

  #help() {
    const keys = [
      ["Go on", "Space", "Enter", "→"], ["Go back a line", "←", "Backspace"],
      ["Choose", "1–9"], ["Move between choices", "↑", "↓"],
      ["Log", "L"], ["Your body", "B"], ["Clothes", "W"], ["Hair", "I"], ["Bag", "G"], ["People", "P"], ["Town", "T"], ["Saves", "S"], ["Printouts", "C"],
      ["Auto", "A"], ["Skip what you've read", "F"],
      ["Hide the text", "H"], ["Sound", "M"], ["Menu", "Esc"], ["This page", "?"],
    ];
    const { wardrobe, city } = this.player.story;
    const how = (glyph, title, text) => h("li", glyph, h("h3", title), h("p", text));
    const sign = (id) => h("b.glyph", { svg: icon(id), ariaHidden: "true" });
    return [
      h("ul.how",
        how(sign("tap"), "Reading", "Tap to go on. When there's a choice, pick whatever would be a relief. You can go back as far as you like, a line at a time or from the log."),
        how(h("b.glyph.is-te", { ariaHidden: "true" }, "TE"), "T and E", "T's on the left, and it's quick: it goes up when you act before you think. E's on the right, and it's long: it goes up when you stay with something. Neither's the good one."),
        wardrobe ? how(sign("hanger"), "Clothes", "What you've got on moves your levels, for as long as it's on. Shops read them at the door, and some clothes only fit some bodies, so a hat can be what gets you in. Your first haircut and your first colour are free.") : null,
        city ? how(sign("go"), "Days off", "Five times, there are two days off. Each has a daytime, an evening and a night, and going anywhere uses one up. In a place you can do one big thing, and any number of small ones. Some choices might not come off. They say how likely it is.") : null,
        city ? how(sign("people"), "People", "Six of them might turn into more. Talk, go out, and bring presents. It takes 25 hearts for a night, 60 to make it official and 85 to marry, and it goes further when you're their type. See as many as you like. You can marry one.") : null),
      h("div.help",
        h("section.help__touch", h("h3", "Touch"),
          h("dl", [["Tap", "Go on"], ["Swipe right", "Go back a line"], ["Swipe up on the picture", "Log"], ["Swipe down on the text", "Hide it, to see the picture"]]
            .map(([key, text]) => h("div", h("dt", key), h("dd", text))))),
        h("section.help__keys", h("h3", "Keyboard"),
          h("dl", keys.map(([text, ...names]) => h("div", h("dt", names.map((name) => h("kbd", name))), h("dd", text)))))),
      h("p.panel__note.is-small", "Everything's painted in watercolour. The chart and the tubes are drawn by the page itself. ", h("a", { href: "editor.html" }, "Open the story editor")),
    ];
  }
}
