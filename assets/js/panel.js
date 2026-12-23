// Everything that opens over the story: log, you, people, saves, printouts,
// settings and help, with clothes, shops and work from closet.js. One dialog, with tabs.

import { YOU } from "./engine.js";
import { bodyOf, cornerOf, describe, keeps } from "./body.js";
import { avatar, portrait } from "./art/portraits.js";
import { byChapter, chart } from "./art/chart.js";
import { sceneryThumb, hasScenery } from "./art/scenery.js";
import { h, $, rich } from "./dom.js";
import { store } from "./store.js";
import { Closet, lifts } from "./closet.js";

export const thumbnail = (bg) =>
  hasScenery(bg) ? h("div.thumb", { svg: sceneryThumb(bg) }) : h("div.thumb");

const UNDO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3"/></svg>';

/** One plain sentence on where you stand with somebody. */
export function standing(bond, from) {
  const gone = bond - from;
  if (gone < 0) return "Is giving you some room.";
  if (gone === 0) return "Is waiting to see.";
  if (gone < 6) return "Is warming to you.";
  if (gone < 14) return "Likes having you about.";
  return "Would pick up on the first ring.";
}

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
    h("div.printout__art", thumbnail(bg),
      cast ? h("span.is-guest", { svg: portrait(cast, { expression: "warm" }) }) : null,
      h("span", { svg: portrait(YOU, { expression: mood, body: print.body }) })),
    h("div.printout__text", h("h3", rich(scene.title)), h("p", rich(line))),
    h("div.printout__chart", { svg: chart(print.trace, large && innerWidth > 700 ? { width: 560, height: 200, size: 15 } : { width: 300, height: 150, size: 13 }) }));
}

export class Panel {
  constructor(dialog, player) {
    this.dialog = dialog;
    this.player = player;
    this.closet = new Closet(player, this);
    this.tabs = [
      ["log", "Log", () => this.#log()],
      ["you", "You", () => this.#you()],
      ["clothes", "Clothes", () => this.closet.clothes()],
      ["shops", "Shops", () => this.closet.shops()],
      ["work", "Work", () => this.closet.work()],
      ["people", "People", () => this.#people()],
      ["saves", "Saves", () => this.#saves()],
      ["printouts", "Printouts", () => this.#printouts()],
      ["settings", "Settings", () => this.#settings()],
      ["help", "Help", () => this.#help()],
    ];
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      this.closet.leave();
      player.resume();
    });
  }

  get isOpen() { return this.dialog.open; }

  /** Open at a tab. Opening the tab that is already showing closes the panel. */
  open(tab = "you") {
    const inGame = this.player.playing;
    const { wardrobe } = this.player.story;
    const free = inGame && this.player.game.view.free;
    const here = { log: inGame, you: inGame, people: inGame, clothes: inGame && wardrobe, shops: free, work: free };
    const tabs = this.tabs.filter(([id]) => here[id] ?? true);
    if (!tabs.some(([id]) => id === tab)) tab = tabs[0][0];
    if (this.isOpen && this.tab === tab) return this.dialog.close();
    this.tab = tab;

    const strip = h("div.panel__tabs", { role: "tablist", ariaLabel: "Menu" }, tabs.map(([id, name]) =>
      h("button.panel__tab", {
        type: "button", role: "tab", id: `tab-${id}`, ariaSelected: String(id === tab), tabIndex: id === tab ? 0 : -1, autofocus: id === tab,
        "aria-controls": "panel-body", onclick: () => id !== this.tab && this.open(id),
      }, name)));
    strip.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const at = tabs.findIndex(([id]) => id === this.tab);
      this.open(tabs[(at + step + tabs.length) % tabs.length][0]);
      $(`#tab-${this.tab}`, this.dialog).focus();
    });

    const body = h("div.panel__body", { id: "panel-body", role: "tabpanel", tabIndex: 0, "aria-labelledby": `tab-${tab}` },
      tabs.find(([id]) => id === tab)[2]());
    this.dialog.replaceChildren(
      h("div.panel__head", strip, h("button.panel__close", { type: "button", onclick: () => this.dialog.close() }, "Close", h("kbd", "Esc"))),
      body,
      h("div.panel__foot",
        inGame ? h("button", { type: "button", onclick: () => this.#leave() }, "Title screen") : null,
        h("button", { type: "button", onclick: () => { this.player.toggleSound(); this.refresh(); } }, `Sound: ${store.settings.sound ? "on" : "off"}`),
        document.fullscreenEnabled ? h("button", { type: "button", onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()) }, "Full screen") : null));
    if (!this.isOpen) this.dialog.showModal();
    $(`#tab-${tab}`, this.dialog).scrollIntoView({ block: "nearest", inline: "center" });
    if (tab === "log") {
      body.scrollTop = body.scrollHeight;
      body.focus({ preventScroll: true });
    }
    return undefined;
  }

  /** Put something else in the page that's open. */
  body(node) { $(".panel__body", this.dialog).replaceChildren(node); }

  top() { $(".panel__body", this.dialog).scrollTop = 0; }

  #leave() {
    this.dialog.close();
    this.player.title();
  }

  refresh() {
    const { tab } = this;
    const scroll = $(".panel__body", this.dialog)?.scrollTop;
    this.tab = null;
    this.open(tab);
    $(".panel__body", this.dialog).scrollTop = scroll;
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

  /* ---------------------------------------------------------------- people */

  #people() {
    const { game, story } = this.player;
    // Only the ones you've met, so that the list gives nothing away.
    const met = new Set([...game.history, game.state].flatMap(({ play, i }) => {
      const beat = play.beats[i];
      return beat ? [beat.who, ...beat.stage.map(({ id }) => id)] : [];
    }));
    const people = story.characters.filter(({ id }) => met.has(id));
    if (!people.length) return h("p.panel__note", "You haven't met anybody yet.");
    return h("ul.people", people.map((c) => {
      const bond = game.state.meters.bond[c.id];
      const from = story.meters.bond[c.id];
      return h("li.person", { style: `--who:${c.color}` },
        h("div.person__face", { svg: avatar(c.id, { expression: bond === undefined ? "neutral" : bond > from + 5 ? "warm" : bond < from ? "guarded" : "soft" }) }),
        h("div.person__about",
          h("h3", c.name), h("p.person__role", c.role),
          bond === undefined ? null : h("p.person__standing", rich(standing(bond, from))),
          h("p.person__bio", rich(c.bio))));
    }));
  }

  /* ----------------------------------------------------------------- saves */

  #saves() {
    const { playing } = this.player;
    const slot = (save, name, index) => {
      const mine = index !== null;
      return h("li.slot", { class: save ? "" : "is-empty" },
        h("div.slot__art", save ? thumbnail(save.bg) : null, save?.who ? h("span.slot__who", { svg: avatar(save.who, { expression: "warm", body: bodyOf(save) }) }) : null),
        h("div.slot__text", h("b", save ? save.title : "Empty"), h("span", save ? `${save.label}. ${when(save.time)}` : name)),
        h("div.slot__actions",
          save ? h("button", { type: "button", onclick: () => this.player.load(save) }, "Load") : null,
          mine && playing ? h("button", { type: "button", onclick: () => this.#write(index, save) }, save ? "Replace" : "Save here") : null,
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
    return [
      choice("size", "Text size", [["s", "Small"], ["m", "Medium"], ["l", "Large"], ["xl", "Largest"]]),
      choice("speed", "Text speed", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"], ["instant", "Instant"]]),
      choice("auto", "Auto pace", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]], "How long Auto waits on each line."),
      choice("effects", "How a choice lands", [["after", "Show it after"], ["before", "Show it before"], ["off", "Hide it"]], "“Before” prints the numbers under each choice. “Hide it” takes the two tubes away, and lets the mirror tell you."),
      choice("sound", "Sound", [[false, "Off"], [true, "On"]], "Rain, trains and a slow tune."),
      choice("motion", "Movement", [["system", "Follow my device"], ["full", "On"], ["reduced", "Off"]]),
      h("div.setting.is-actions",
        h("button.is-quiet", { type: "button", onclick: () => this.#reset() }, "Erase everything")),
    ];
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
      ["Choose", "1–6"], ["Move between choices", "↑", "↓"],
      ["Log", "L"], ["Your body", "B"], ["Clothes", "W"], ["People", "P"], ["Saves", "S"], ["Printouts", "C"],
      ["Auto", "A"], ["Skip what you've read", "F"],
      ["Hide the text", "H"], ["Sound", "M"], ["Menu", "Esc"], ["This page", "?"],
    ];
    return [
      h("p.panel__note", "Read a line, go on to the next. When there's a choice, make it: whatever would be a relief. The tube on the left is testosterone, and the one on the right is estrogen. Neither is the good one. You can go back as far as you like, from the log or line by line."),
      this.player.story.wardrobe ? h("p.panel__note", "What you wear moves the levels too, for as long as it's on. You can get changed whenever you like. Between chapters there are two days off, for working and shopping. Shops read your levels at the door, and some clothes only fit some bodies, so a hat can be what gets you in.") : null,
      h("div.help",
        h("section.help__touch", h("h3", "Touch"),
          h("dl", [["Tap", "Go on"], ["Swipe right", "Go back a line"], ["Swipe up on the picture", "Log"], ["Swipe down on the text", "Hide it, to see the picture"]]
            .map(([key, text]) => h("div", h("dt", key), h("dd", text))))),
        h("section.help__keys", h("h3", "Keyboard"),
          h("dl", keys.map(([text, ...names]) => h("div", h("dt", names.map((name) => h("kbd", name))), h("dd", text)))))),
      h("p.panel__note.is-small", "Every picture is drawn by the page itself. ", h("a", { href: "editor.html" }, "Open the story editor")),
    ];
  }
}
