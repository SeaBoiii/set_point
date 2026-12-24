// The player: puts the engine, the stage and the panels on one page, and
// listens for keys, taps and swipes.

import { Game, YOU, afterwards, answer, lineUp } from "./engine.js";
import { LEVEL_INKS, bodyOf, keeps } from "./body.js";
import { avatar } from "./art/portraits.js";
import { chart } from "./art/chart.js";
import { Stage, inksFor } from "./stage.js";
import { h, $, fullScreen, phone, prose, rich, plain } from "./dom.js";
import { store } from "./store.js";
import { sound } from "./audio.js";
import { Panel, printout } from "./panel.js";
import { WORTH } from "./city.js";
import { FIRST as FIRST_ITEM, itemOf, won } from "./wardrobe.js";
import { outcomes } from "./romance.js";
import { Outing } from "./outing.js";
import { Hearts } from "./hearts.js";
import { reason } from "./closet.js";
import { icon } from "./art/icons.js";
import { Moment, lasts, needle, takes } from "./moment.js";

const WORD_MS = { slow: 75, normal: 38, fast: 16, instant: 0 };
const AUTO_MS = { slow: 340, normal: 240, fast: 160 }; // per word, plus a breath
const LEVELS = { t: "Testosterone", e: "Estrogen" };
const HELPS = { t: "T helps", e: "E helps", both: "Both help", low: "Less of both helps" };
/** A line of help for the first time, and how many times it takes to learn. */
const TIPS = {
  go: [3, "tap", () => (hasKeyboard.matches ? "Click anywhere, or press Space." : "Tap anywhere to go on.")],
  choose: [2, "tap", () => "Pick whatever would be a relief."],
  pace: [2, "tap", () => "Some things won't wait. Some only come to you if you do."],
  levels: [1, "you", () => "T and E moved. Neither's the good one."],
  city: [2, "tap", () => `${hasKeyboard.matches ? "Click" : "Tap"} a place to see what's there.`],
};
const app = $("#app");
const root = document.documentElement;
const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");
const hasKeyboard = matchMedia("(hover: hover) and (pointer: fine)");

class Player {
  constructor(story) {
    this.story = story;
    this.game = new Game(story);
    this.stage = new Stage($("#stage"));
    this.tubes = Object.fromEntries(Object.entries(LEVELS).map(([id, name]) => {
      const node = h(`div.tube.is-${id}`, { title: name }, h("i"), h("b", id.toUpperCase()));
      return [id, node];
    }));
    $("#stage").append(h("div.tubes", this.tubes.t, this.tubes.e));
    this.panel = new Panel($("#panel"), this);
    this.outing = new Outing(this, $("#city"));
    this.moment = new Moment();
    this.playing = false;
    this.auto = false;
    this.skipping = false;
    this.typing = null;
    this.timer = 0;
    this.shownAt = 0;
    this.chapters = new Map((story.chapters || []).map((chapter) => [chapter.label, chapter]));

    this.#controls();
    this.#input();
    document.addEventListener("fullscreenchange", () => app.dataset.screen === "title" && this.title());
    new ResizeObserver(([entry]) => {
      const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight;
      if (height) app.style.setProperty("--title-band", `${height}px`);
    }).observe($(".title__band"));
    prefersStill.addEventListener("change", () => this.#applySettings());
    document.addEventListener("visibilitychange", () => this.moment.hold(document.hidden || this.panel.isOpen));
    this.#applySettings();
  }

  /* ------------------------------------------------------------- settings */

  get still() {
    const { motion } = store.settings;
    return motion === "reduced" || (motion === "system" && prefersStill.matches);
  }

  /** Whether anything's against the clock. */
  get timed() { return store.settings.timing && !this.still; }

  #applySettings() {
    root.dataset.size = store.settings.size;
    root.dataset.motion = this.still ? "still" : "full";
    root.dataset.effects = store.settings.effects;
    this.stage.setLively(!this.still);
  }

  setting(name, value) {
    store.set(name, value);
    this.#applySettings();
    if (name === "sound") this.#sound();
    if (["effects", "timing", "motion"].includes(name) && this.playing && !this.typing) this.#choices(this.game.view);
  }

  toggleSound() {
    this.setting("sound", !store.settings.sound);
    this.#say(store.settings.sound ? "Sound on" : "Sound off");
    if (!this.playing) this.title();
  }

  #sound() {
    if (store.settings.sound) sound.start(store.settings.volume);
    else sound.stop();
  }

  /* --------------------------------------------------------------- screens */

  #screen(name) {
    app.dataset.screen = name;
    $("#title").hidden = name !== "title";
    $("#band").hidden = name !== "story";
    $("#finale").hidden = name !== "finale";
    app.classList.remove("is-bare");
    app.classList.remove("has-card");
    if (name !== "story") this.outing.show(null);
    this.stage.keepClear(name === "title" ? $("#title-name") : null);
  }

  #inks(bg) {
    const inks = inksFor(bg);
    for (const [name, value] of Object.entries(inks)) root.style.setProperty(`--${name}`, value);
    // A light band needs darker versions of the two level colours.
    const [red, green, blue] = [1, 3, 5].map((at) => parseInt(inks.band.slice(at, at + 2), 16));
    this.light = red * 0.3 + green * 0.59 + blue * 0.11 > 140;
    root.dataset.band = this.light ? "day" : "night";
    for (const [id, colour] of Object.entries(LEVEL_INKS[root.dataset.band])) root.style.setProperty(`--${id}`, colour);
    $('meta[name="theme-color"]').content = inks.band;
    sound.place(bg);
  }

  title() {
    this.#stopTimers();
    this.playing = false;
    this.auto = this.skipping = false;
    this.#screen("title");
    this.#inks("skyline");
    // One person, three ways it could go.
    const could = (key, expression, body) => ({ id: YOU, key, expression, outfit: "", body: { frame: "a", voice: false, chest: false, beard: false, ...body } });
    this.stage.show({ bg: "skyline", stage: [
      could("quick", "amused", { t: 88, e: 18, voice: true, beard: true, hair: "short", worn: { top: "sharp" } }),
      could("both", "neutral", { t: 40, e: 40, hair: "mid", worn: { top: "split" } }),
      could("long", "soft", { t: 18, e: 88, chest: true, hair: "long", worn: { top: "drape" } }),
    ] });
    $("#title-tag").textContent = plain(this.story.tagline || "");

    const endings = Object.values(this.story.scenes).filter((scene) => scene.ending).length;
    const found = Object.keys(store.endings).filter((id) => this.story.scenes[id]?.ending).length;
    const { autosave } = store;
    const item = (sign, text, onclick, { note, main, on } = {}) => h("button", { type: "button", class: main ? "is-main" : "", ariaPressed: on === undefined ? null : String(on), onclick },
      h("i", { svg: icon(sign) }), h("span", text), note ? h("small", note) : null);
    $("#title-menu").replaceChildren(...[
      autosave ? item("begin", "Continue", () => this.load(autosave), { note: autosave.title, main: true }) : null,
      autosave ? item("again", "New story", () => this.begin()) : item("begin", "Begin", () => this.begin(), { main: true }),
      autosave || store.slots.some(Boolean) ? item("saves", "Saves", () => this.panel.open("saves")) : null,
      item("printouts", "Printouts", () => this.panel.open("printouts"), { note: `${found} of ${endings}` }),
      item("settings", "Settings", () => this.panel.open("settings")),
      // On a phone, the browser's own bars take up a fifth of the page. Sound's in the settings too.
      phone.matches && document.fullscreenEnabled && !matchMedia("(display-mode: standalone)").matches
        ? item("full", "Full screen", fullScreen, { on: Boolean(document.fullscreenElement) })
        : item(store.settings.sound ? "sound" : "mute", store.settings.sound ? "Sound on" : "Sound off", () => this.toggleSound()),
    ].filter(Boolean));
    $("#title-menu button").focus({ focusVisible: false, preventScroll: true });
  }

  /** Play one scene of a story that's being edited, staying on the same line if we can. */
  preview({ story, scene, stay, assume }) {
    const { state } = this.game;
    const line = stay && this.playing && state?.scene === scene && state.pick === null ? state.i : 0;
    this.story = this.game.story = story;
    this.game.scripts.clear();
    try {
      this.game.start(scene, { flags: [assume.from, ...FIRST[assume.from], ...(assume.flags || [])], worn: (assume.flags || []).filter((flag) => /^fit_/.test(flag)).map((flag) => flag.slice(4)), meters: { level: (LEANS[assume.lean] || LEANS.start) } });
    } catch (error) {
      this.#say(error.message);
      return;
    }
    while (this.game.state.i < line && this.game.state.scene === scene && this.game.state.i < this.game.state.play.beats.length - 1) this.game.advance();
    this.#enter({});
  }

  /** `over` is once a story's finished: there's no place in it to lose. */
  async begin(over = false) {
    const lost = store.autosave && !over ? " Your place in this story will be lost. Saves and printouts are kept." : "";
    // Whatever they'd bought by the end of another story can come along.
    const { owned, hues } = store.closet;
    const more = owned.filter((id) => id !== FIRST_ITEM && itemOf(this.story, id)).length;
    let brought;
    if (more) {
      const answer = await this.ask(`Start again from the beginning?${lost} There ${more === 1 ? "is one thing" : `are ${more} things`} in your wardrobe from last time.`, { bring: "Bring my clothes", none: "Start with nothing", "": "Cancel" });
      if (!answer) return;
      if (answer === "bring") brought = { owned, hues };
    } else if (lost && !(await this.confirm(`Start again from the beginning?${lost}`, "Start again"))) return;
    this.#sound();
    this.game.start(undefined, { brought });
    this.#enter({ card: true });
  }

  load(save) {
    if (!this.game.load(save)) {
      this.confirm("That save is from a version of the story that has changed too much to open.", "All right", null);
      return;
    }
    this.#sound();
    this.#enter({});
  }

  /** Garam, as the levels have left them. */
  get body() { return bodyOf(this.game.state); }

  rewind(at) {
    if (!this.game.rewind(at)) {
      this.panel.dialog.close();
      return;
    }
    this.#enter({});
  }

  #enter({ card = false }) {
    if (this.panel.isOpen) this.panel.dialog.close();
    this.playing = true;
    this.auto = this.skipping = false;
    this.#forget();
    this.label = card ? null : this.game.state.label;
    this.#screen("story");
    this.#render({ settled: !card });
  }

  /** The panel has closed: pick up where we were. */
  resume() {
    this.moment.hold(document.hidden);
    if (this.playing) this.#schedule();
  }

  async confirm(question, yes, no = "Cancel") {
    return (await this.ask(question, no ? { yes, "": no } : { yes })) === "yes";
  }

  /** Ask something, with a button for each answer: { value: "What it says" }. Resolves to the value, or "". */
  ask(question, answers) {
    const ask = $("#ask");
    return new Promise((resolve) => {
      ask.returnValue = "";
      ask.replaceChildren(h("form", { method: "dialog" },
        h("p", question),
        h("div", { class: Object.keys(answers).length > 2 ? "is-tall" : "" }, Object.entries(answers).map(([value, text], i) => h("button", { value, autofocus: !i, class: i ? "is-quiet" : "" }, text)))));
      ask.onclose = () => resolve(ask.returnValue);
      ask.showModal();
    });
  }

  /* ----------------------------------------------------------------- story */

  snapshot() {
    const { view, scene, state } = this.game;
    const who = (view.stage.find(({ id }) => id !== YOU) || view.stage[0])?.id || YOU;
    const title = view.free ? this.outing.words(view.free).title : scene.title;
    return { ...this.game.save(), title, label: state.label, bg: view.bg, who, time: Date.now() };
  }

  #passage() {
    const { scene, pick } = this.game.state;
    return pick === null ? scene : `${scene}#${pick}`;
  }

  /** settled: show the line whole, as when loading or going back. */
  #render({ settled = false } = {}) {
    this.#stopTimers();
    const { view } = this.game;
    const { scene, free } = view;
    const { label } = this.game.state;
    // On a day off there's nothing to read but what the place says.
    const words = free && this.outing.words(free);
    const beat = words ? { kind: "narration", text: words.text } : view.beat;
    if (label !== this.label) {
      this.label = label;
      const chapter = this.chapters.get(label);
      if (chapter?.title && !this.skipping) {
        this.#card(chapter);
        return;
      }
    }

    const speaks = beat && ["speech", "action"].includes(beat.kind);
    this.#inks(view.bg);
    this.stage.show({ bg: view.bg, image: scene.image, stage: view.stage, speaker: speaks ? beat.who : null, body: this.body, instant: this.skipping });
    this.outing.show(free);
    this.#meta(words ? { title: words.title, place: words.note } : scene, free);
    this.#levels();
    this.#progress();

    const before = $("#band").offsetHeight;
    this.#choices({ choices: null });
    if (this.tipping !== "go") this.#tip();
    const passage = this.#passage();
    const seen = free || store.isRead(passage, this.game.state.i);
    this.#beat({ beat, free }, settled || this.skipping || !beat || WORD_MS[store.settings.speed] === 0);
    if (this.skipping && !seen && beat) this.#stopSkipping("That's as far as you've read");
    if (beat && !free) store.markRead(passage, this.game.state.i);
    if (!this.typing) this.#settled();
    this.#grow(before);
    $("#page").scrollTop = 0;
    if (!scene.ending || !view.end) store.setAutosave(this.snapshot());
  }

  #meta({ title, place }, free = null) {
    const { state, scene } = this.game;
    // Something that happens on a day off happens somewhere.
    const where = place || (state.at && !free ? this.story.city.places.find(({ id }) => id === state.at)?.name : "");
    const key = JSON.stringify([title, where, this.body, free && [state.clock, state.purse, state.days]]);
    if (this.metaKey === key) return;
    this.metaKey = key;
    $("#meta").replaceChildren(
      h("button.me", { type: "button", title: "Your body (B)", ariaLabel: "Your body", svg: avatar(YOU, { body: this.body }), onclick: () => this.panel.open("you") }),
      // Where it's too long for the line, whole parts of it go, and not half a word.
      h("div", h("strong", plain(title || scene.title)), where ? h("span.band__where", plain(where).split(" · ").map((part) => h("span", part))) : ""),
      free ? this.outing.meter(free) : "");
  }

  /** Fill the two tubes, and say so if a change has come to stay. */
  #levels() {
    const { state } = this.game;
    for (const id of Object.keys(LEVELS)) {
      this.tubes[id].style.setProperty("--level", state.meters.level[id]);
    }
    const kept = keeps(state).map(([, name]) => name);
    // Not when going back, or when a save opens: only as it happens.
    if (this.kept && kept.length > this.kept.length && !this.skipping) {
      for (const name of kept.filter((one) => !this.kept.includes(one))) this.#say(`${name}. That one stays.`, YOU);
    }
    if (this.kept && state.shed.length && state.shed !== this.shed) {
      for (const id of state.shed) this.#say(`${itemOf(this.story, id).name}: it won't do up any more`, YOU);
    }
    this.shed = state.shed;
    this.kept = kept;
  }

  /** Don't announce what's already happened: when going back, or when a save opens. */
  #forget() {
    this.kept = null;
    this.fresh = this.game.state?.fresh;
    this.glad = this.game.state?.glad;
    this.arrived = this.game.state?.arrived;
  }

  /** What's come of it: things ticked off the list on the fridge, and what's come in the post. */
  #news() {
    const { fresh, arrived, glad, asked } = this.game.state;
    if (glad.length && glad !== this.glad) {
      for (const id of glad) this.#say(`Saem's got that down. ${won(WORTH.one)}`, null, "", "is-glad");
      if (asked.every(({ met }) => met)) this.#say(`That's all three. ${won(WORTH.all)} more`, null, "", "is-glad");
    }
    this.glad = glad;
    if (fresh.length && fresh !== this.fresh) {
      for (const id of fresh) {
        const { text, pay, gets = [] } = this.story.city.list.find((one) => one.id === id);
        this.#say(`${plain(text)} ${pay ? won(pay) : gets.map((one) => itemOf(this.story, one).name).join(", ")}`, null, "", "is-tick");
      }
    }
    if (arrived.length && arrived !== this.arrived) this.#say(`On the mat: ${arrived.map((id) => itemOf(this.story, id).name).join(", ")}`, null, "", "is-post");
    this.fresh = fresh;
    this.arrived = arrived;
  }

  /**
   * Everything that's done between the lines: going out, dressing, shopping,
   * working, talking to people. See do() in engine.js. `quiet` leaves the picture
   * alone, for after() or redraw() to follow.
   */
  deed(verb, id, n, { quiet = false } = {}) {
    const before = this.game.state.meters.level;
    const done = this.game.do(verb, id, n);
    if (!done) return null;
    const after = this.game.state.meters.level;
    const moved = Object.keys(LEVELS).map((level) => ({ meter: "level", id: level, delta: after[level] - before[level] })).filter(({ delta }) => delta);
    if (store.settings.effects !== "off") this.#land([...moved, ...(done.changes || []).filter(({ meter }) => meter !== "level")]);
    this.#news();
    if (!quiet) this.#render({ settled: !done.step });
    return done;
  }

  /** Show what came of something done with somebody: the line, or the scene, or the morning. */
  after(done) {
    if (done.dark && done.line) {
      this.#night(done);
      return;
    }
    if (done.line) this.outing.say(done.line, done.who);
    this.redraw({ typed: true });
  }

  redraw({ typed = false } = {}) {
    this.#render({ settled: !typed });
  }

  /** A night that's nobody else's business: the lights go out, one line, and it's morning. */
  #night({ line }) {
    this.#stopTimers();
    this.#inks("room");
    this.outing.show(null);
    const card = $("#card");
    card.replaceChildren(h("div.is-night", h("i", { svg: icon("n") }), line.split("\n").map((one) => h("p", rich(one)))));
    card.hidden = false;
    card.classList.remove("is-going");
  }

  leaveDay() {
    this.game.advance();
    this.#news();
    this.#render();
  }

  #progress() {
    const labels = [...this.chapters.keys()];
    const at = Math.max(0, labels.indexOf(this.game.state.label));
    $("#progress").firstElementChild.style.setProperty("--at", labels.length > 1 ? at / (labels.length - 1) : 0);
  }

  #beat({ beat, free }, whole) {
    const box = $("#text");
    box.className = "band__text";
    const card = free && this.outing.card(free);
    if (card) {
      box.replaceChildren(card);
      this.typing = null;
      return;
    }
    if (!beat) {
      box.replaceChildren();
      this.typing = null;
      return;
    }
    const content = prose(beat.text);
    const words = content.querySelectorAll ? [...content.querySelectorAll(".w")].length : 0;
    const character = this.story.characters.find((c) => c.id === beat.who);
    if (beat.kind === "text") {
      box.classList.add("is-thread");
      box.replaceChildren(...this.#thread(beat, character, content));
      if (!whole) sound.message();
    } else {
      const speaks = beat.name && beat.name !== "You" && beat.kind !== "action";
      if (beat.kind === "voice") box.classList.add("is-voice");
      if (!beat.name) box.classList.add("is-narration");
      box.replaceChildren(
        speaks ? h("p.name", beat.name, beat.kind === "voice" ? h("i.wave", { ariaLabel: "voice note" }, ...Array.from({ length: 13 }, () => h("b"))) : null) : "",
        ...(free ? this.#lines(beat.text) : [h("p.line", content)]));
    }
    this.words = words;
    if (whole) {
      this.typing = null;
      box.classList.add("is-whole");
    } else {
      const ms = beat.kind === "text" ? 0 : WORD_MS[store.settings.speed];
      box.style.setProperty("--ms", `${ms}ms`);
      this.typing = setTimeout(() => this.#settled(), words * ms + 260);
    }
  }

  /** A few lines at once, with the words counted right through. */
  #lines(text) {
    let from = 0;
    return text.split("\n").map((line) => {
      const content = prose(line);
      const words = [...content.querySelectorAll(".w")];
      words.forEach((word, i) => word.style.setProperty("--i", from + i));
      from += words.length;
      return h("p.line", content);
    });
  }

  // Messages that follow one another stay on screen as a conversation.
  #thread(beat, character, content) {
    const { beats } = this.game.state.play;
    const earlier = [];
    for (let i = this.game.state.i - 1; i >= 0 && beats[i].kind === "text" && earlier.length < 4; i -= 1) earlier.unshift(beats[i]);
    const row = (line, who, body, last) => h("div.message", { class: last ? "is-new" : "" },
      h("span.message__face", who ? { svg: avatar(who.id), style: `--who:${who.color}` } : {}, who ? null : line.name[0]),
      h("div.message__body", h("p.name", line.name), h("p.bubble", body)));
    return [
      ...earlier.map((line) => row(line, this.story.characters.find((c) => c.id === line.who), rich(line.text), false)),
      row(beat, character, content, true),
    ];
  }

  /** What somebody new needs to know just now, until they've shown that they know it. */
  #tip(id) {
    const tip = $("#tip");
    const [times, sign, text] = TIPS[id] || [];
    this.tipping = id && store.tip(id) < times ? id : null;
    tip.hidden = !this.tipping;
    if (this.tipping) tip.replaceChildren(h("i", { svg: icon(sign) }), h("span", text()));
  }

  #tipped(...ids) {
    if (ids.includes(this.tipping)) store.tipped(this.tipping);
  }

  /** The current line has finished appearing. */
  #settled() {
    clearTimeout(this.typing);
    this.typing = null;
    const { view } = this.game;
    const before = $("#band").offsetHeight;
    $("#text").classList.add("is-whole");
    this.#tip(view.free ? (view.free.place || this.outing.at ? "" : "city") : view.choices ? (this.timed && view.choices.some(({ pace }) => pace) ? "pace" : "choose") : this.moved ? "levels" : "go");
    if (view.choices || view.free) {
      this.#choices(view);
      this.#grow(before);
      this.auto = this.auto && false;
      if (this.skipping) this.#stopSkipping();
      this.#states();
    }
    $("#band").classList.toggle("is-waiting", !view.choices && !view.free);
    this.shownAt = performance.now();
    this.#schedule();
  }

  /** A row that does something, when it isn't a choice in the story. */
  #row({ icon: sign, text, note, run, main }, at) {
    return h("button.choice.is-row", { type: "button", class: main ? "is-main" : "", style: `--i:${at}`, onclick: () => performance.now() - this.shownAt < 200 || run() },
      h("i", { ariaHidden: "true", svg: icon(sign) }), h("span", text, note ? h("small", note) : null));
  }

  /** On a phone, two things share a line if there's little to say about them, and the rest have one each. */
  #paired(things) {
    const long = ({ text, note, no }) => text.length > 15 || String(no || (typeof note === "string" ? note : "")).length > 22;
    let half = false;
    return things.map((thing, at) => {
      const second = half;
      half = !half && !long(thing) && at + 1 < things.length && !long(things[at + 1]);
      return { ...thing, side: second ? "" : half ? "is-half" : "is-wide" };
    });
  }

  #tile({ glyph, text, note, no, run, dead, side }, at) {
    return h("button.choice.tile", { type: "button", class: `${side} ${no ? "is-no" : ""}`, disabled: dead, style: `--i:${at}`, onclick: () => performance.now() - this.shownAt < 200 || run() },
      glyph, h("span", h("b", text), h("small", no || note)));
  }

  #choices({ choices, free }) {
    this.moment.clear();
    const box = $("#choices");
    box.classList.toggle("is-tiles", Boolean(free?.place));
    box.classList.toggle("is-errands", Boolean(free && !free.place));
    app.classList.toggle("is-choosing", Boolean(choices && !free));
    if (free) {
      const things = this.#paired(free.place ? this.outing.things(free) : []);
      const rows = free.place ? [this.outing.leaving(free)] : this.outing.errands(free);
      box.replaceChildren(...things.map((thing, at) => this.#tile(thing, at)), ...rows.map((row, at) => this.#row(row, things.length + at)));
      return;
    }
    if (!choices) {
      box.replaceChildren();
      return;
    }
    const numbers = store.settings.effects === "before";
    const { scene, state } = this.game;
    const { timed } = this;
    const words = choices.reduce((sum, { text }) => sum + text.split(/\s+/).length, 0);
    // Somebody who hasn't seen this before needs longer to see what it is.
    const patience = store.tip("pace") ? 1 : 1.5;
    box.replaceChildren(...lineUp(state.scene, scene, choices).map((choice, at) => {
      const { bars, dear, chance, cost, odds } = choice;
      const effects = numbers ? this.#sums(choice.effects) : [];
      const locked = bars.length || dear;
      const pace = timed && !locked ? choice.pace : null;
      const notes = [
        bars.length ? h("em", reason(bars)) : null,
        dear ? h("em", `${won(cost)}. You've got ${won(state.purse)}.`) : cost ? h("em", won(cost)) : null,
        !locked && chance !== null ? h("em.odds", { class: `is-${odds}`, style: `--chance:${chance}` }, h("u"), `${chance}% chance. ${HELPS[odds] || ""}`) : null,
        ...effects.map((line) => h("em", line)),
      ].filter(Boolean);
      const button = h("button.choice", { type: "button", class: `${choice.who ? "has-face" : ""} ${locked ? "is-no" : ""}`, disabled: Boolean(locked), onclick: () => this.#pick(choice), style: `--i:${at}` },
        h("i", { ariaHidden: "true" }, String(at + 1)),
        choice.who ? h("span.choice__face", { svg: avatar(choice.who), style: `--who:${this.story.characters.find((c) => c.id === choice.who)?.color}`, ariaHidden: "true" }) : null,
        h("span", rich(choice.text), notes.length ? h("small", notes) : null));
      if (pace === "quick") {
        button.classList.add("is-paced");
        button.append(this.moment.clock("quick", lasts(words, state.meters.level) * patience, () => {
          button.disabled = true;
          button.classList.add("is-gone");
        }));
      }
      if (pace === "long") {
        // It keeps its place while it's on its way, so that nothing moves under a thumb.
        button.disabled = true;
        button.classList.add("is-paced", "is-coming");
        button.append(this.moment.clock("long", takes(words, state.meters.level), () => {
          button.disabled = false;
          button.classList.remove("is-coming");
        }));
      }
      return button;
    }));
    if (this.panel.isOpen || document.hidden) this.moment.hold(true);
  }

  /** What's picked happens, unless it mightn't come off. Then there's a needle to stop. */
  #pick(choice) {
    if (performance.now() - this.shownAt < 280) return;
    if (choice.chance === null || !this.timed) {
      this.choose(choice.index);
      return;
    }
    this.moment.clear();
    const before = $("#band").offsetHeight;
    this.#tip();
    const pad = needle(choice, (roll) => this.choose(choice.index, roll));
    $("#choices").replaceChildren(h("div.try",
      h("p", rich(choice.text), h("small", "Stop the needle on the mark.")), pad,
      h("div", h("button", { type: "button", onclick: () => this.choose(choice.index) }, "Leave it to luck"),
        h("button", { type: "button", onclick: () => { this.#choices(this.game.view); this.#grow(0); } }, "Think again"))));
    this.shownAt = performance.now();
    this.#grow(before);
    pad.focus({ preventScroll: true, focusVisible: false });
  }

  #sums({ level = {}, bond = {}, heart = {} } = {}) {
    const name = (id) => this.story.characters.find((c) => c.id === id)?.name || id;
    const signed = (what, delta) => (delta ? `${what} ${delta > 0 ? "+" : "−"}${Math.abs(delta)}` : "");
    return [
      ...Object.keys(LEVELS).map((id) => signed(id.toUpperCase(), Math.round(answer(level[id] || 0, this.game.state.base?.[id] ?? 0)))),
      ...Object.entries(bond).map(([id, delta]) => signed(name(id), delta)),
      ...Object.entries(heart).map(([id, delta]) => signed(`${name(id)} ♥\uFE0E`, delta)),
    ].filter(Boolean);
  }

  // The band rises to fit what's in it, in place of jumping there.
  #grow(before) {
    const band = $("#band");
    const page = $("#page");
    this.rising?.cancel(); // or it's measured half way up
    app.classList.toggle("is-long", page.scrollHeight > page.clientHeight + 2);
    const after = band.offsetHeight;
    // How far it reaches over the picture, so that the tubes can stand on it.
    // On a phone, it doesn't: they're side by side, or the picture stops where a place's band starts.
    const { bottom, right } = $("#stage").getBoundingClientRect();
    const apart = band.offsetLeft >= right - 1 || (phone.matches && app.classList.contains("is-place"));
    const covered = apart ? 0 : Math.max(0, bottom - app.offsetHeight + after);
    $("#stage").style.setProperty("--covered", `${covered}px`);
    this.stage.cover(covered);
    this.#clear();
    if (this.still || phone.matches || !before || Math.abs(after - before) < 4) return;
    this.rising = band.animate([{ height: `${before}px` }, { height: `${after}px` }], { duration: 240, easing: "cubic-bezier(.2,.7,.2,1)" });
  }

  choose(index, roll = Math.floor(Math.random() * 100)) {
    // A double tap meant for the last line shouldn't land on a choice.
    if (performance.now() - this.shownAt < 280) return;
    this.#tipped("choose", "pace");
    const { opens } = this.game.scene.choices[index];
    const changes = this.game.choose(index, roll);
    if (!changes) return;
    navigator.vibrate?.(8);
    if (store.settings.effects !== "off") this.#land(changes);
    if (changes.chance !== null) this.#say(changes.missed ? "It didn't come off" : "It came off", null, "", changes.missed ? "is-miss" : "is-hit");
    this.#news();
    this.#render();
    if (opens) this.panel.open(opens);
  }

  /** The tubes say what it did to you. The chips say how it went down. */
  #land(changes) {
    const levels = Object.fromEntries(changes.filter(({ meter }) => meter === "level").map(({ id, delta }) => [id, delta]));
    for (const [id, delta] of Object.entries(levels)) {
      const flash = h("em", `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`);
      this.tubes[id].querySelector("em")?.remove();
      this.tubes[id].append(flash);
      setTimeout(() => flash.remove(), 2600);
    }
    this.moved = Object.keys(levels).length > 0;
    sound.level(levels.t, levels.e);
    $("#levels").textContent = Object.entries(levels).map(([id, delta]) => `${LEVELS[id]} ${delta > 0 ? "up" : "down"} ${Math.abs(delta)}`).join(", ");
    for (const { id, delta } of changes.filter(({ meter, delta }) => meter === "heart" && delta)) {
      const { name, color } = this.story.characters.find((c) => c.id === id);
      this.#say(h("span", `${name} `, h("b.hearts", h("i", { svg: icon("heart") }), `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`)), id, color);
    }
    for (const { id, delta } of changes.filter(({ meter, delta }) => meter === "bond" && Math.abs(delta) >= 3)) {
      const character = this.story.characters.find((c) => c.id === id);
      this.#say(`${character.name} ${delta >= 8 ? "is very close to you" : delta > 0 ? "warms to you" : "gives you some room"}`, id, character.color);
    }
  }

  #say(text, who, colour = "", kind = "") {
    const chip = h("p.chip", { class: kind, style: colour ? `--who:${colour}` : "" },
      who ? h("i", { svg: avatar(who, { expression: "warm", body: who === YOU ? this.body : undefined }) }) : null, h("span", text));
    const chips = $("#chips");
    // The latest about somebody replaces what was said about them before.
    if (who) for (const old of chips.querySelectorAll(`[data-who="${who}"]`)) old.remove();
    if (who) chip.dataset.who = who;
    chips.append(chip);
    this.#clear();
    const stay = 2900 + Math.max(0, chip.textContent.length - 30) * 45;
    setTimeout(() => chip.classList.add("is-going"), stay);
    setTimeout(() => chip.remove(), stay + 400);
  }

  /** As many messages as there's picture for, so that they don't lie on the words. */
  #clear() {
    const stage = $("#stage");
    const room = stage.clientHeight - (this.stage.covered || 0);
    const most = room < 130 ? 1 : stage.clientWidth < 640 ? 2 : 3;
    for (const old of [...$("#chips").children].slice(0, -most)) old.remove();
  }

  advance() {
    if (!$("#card").hidden) return this.#closeCard();
    if (app.classList.contains("is-bare")) return this.bare(false);
    if (this.typing) return this.#settled();
    const { view } = this.game;
    if (view.choices || view.free) {
      if (this.panel.isOpen) return undefined;
      const active = document.activeElement?.closest?.(".choice");
      if (!active && hasKeyboard.matches) $(".choice")?.focus();
      return undefined;
    }
    if (view.end) return this.#ending();
    this.#tipped("go", "levels");
    this.moved = false;
    this.game.advance();
    this.#news();
    return this.#render();
  }

  back() {
    if (!$("#card").hidden) this.#closeCard();
    if (app.dataset.screen === "finale") {
      this.#screen("story");
      return this.#render({ settled: true });
    }
    this.auto = this.skipping = false;
    if (!this.game.back()) return this.#say("This is the first line");
    this.label = this.game.state.label;
    this.#forget();
    this.#states();
    return this.#render({ settled: true });
  }

  /* ----------------------------------------------------- cards and endings */

  #card(chapter) {
    const card = $("#card");
    const { trace } = this.game.state;
    this.#inks(this.game.view.bg);
    card.replaceChildren(h("div.card__page",
      h("span", chapter.label), h("strong", chapter.title), chapter.note ? h("em", chapter.note) : null,
      trace.length > 3 && store.settings.effects !== "off" ? h("div.card__chart", { svg: chart(trace, { mode: this.light ? "day" : "night", width: Math.min(880, Math.round(innerWidth * 0.84)), height: 96, labels: false }) }) : null));
    card.hidden = false;
    app.classList.add("has-card");
    card.classList.remove("is-going");
    // Set the scene up behind the card, so that it's there when the card lifts.
    const { view } = this.game;
    this.stage.show({ bg: view.bg, image: view.scene.image, stage: [], body: this.body, instant: true });
    this.outing.show(null);
    this.#meta(view.scene);
    this.#levels();
    $("#text").replaceChildren();
    $("#choices").replaceChildren();
    this.timer = setTimeout(() => this.#closeCard(), 2600);
  }

  #closeCard() {
    const card = $("#card");
    if (card.hidden || card.classList.contains("is-going")) return;
    clearTimeout(this.timer);
    card.classList.add("is-going");
    app.classList.remove("has-card");
    setTimeout(() => {
      card.hidden = true;
      card.classList.remove("is-going");
    }, this.still ? 0 : 380);
    this.#render();
  }

  #ending() {
    const { scene } = this.game;
    const id = this.game.state.scene;
    if (!scene.ending) {
      this.title();
      return;
    }
    this.#stopTimers();
    this.auto = this.skipping = false;
    const love = outcomes(this.story, this.game.state);
    const isNew = store.found(id, { trace: this.game.state.trace, body: this.body, love });
    store.keep(this.game.state);
    const all = Object.entries(this.story.scenes).filter(([, s]) => s.ending);
    const found = all.filter(([key]) => store.endings[key]).length;

    // The first line of every chapter you've been through, to start again from.
    const starts = [];
    for (const line of this.game.transcript()) {
      if (line.kind === "scene" && line.label !== starts.at(-1)?.label && this.chapters.get(line.label)?.title) starts.push(line);
    }
    this.#screen("finale");
    $("#chips").replaceChildren();
    $("#finale").replaceChildren(
      h("div.finale__card", printout(scene, store.endings[id], true)),
      h("div.finale__text",
        h("h2", isNew ? "A new printout" : "You've been here before"),
        h("p", `${found} of ${all.length} endings.`, found < all.length ? " Something else could be a relief." : " That's all of them."),
        Hearts.after(this.story, love, afterwards(this.story, this.game.state)),
        h("h3", "Go back to a week"),
        h("div.finale__chapters", starts.map((line) =>
          h("button", { type: "button", onclick: () => this.rewind(line.at) }, h("small", line.label), this.chapters.get(line.label).title))),
        h("div.finale__actions",
          h("button", { type: "button", onclick: () => this.begin(true) }, "Start again"),
          h("button", { type: "button", onclick: () => this.panel.open("printouts") }, "Printouts"),
          h("button", { type: "button", onclick: () => this.title() }, "Title screen"))));
    this.playing = true;
    $("#finale").scrollTop = 0;
    $("#finale").focus({ preventScroll: true }); // not a button: the reader may still be tapping Space
  }

  /* ------------------------------------------------ auto, skip, bare view */

  #stopTimers() {
    this.moment.clear();
    clearTimeout(this.timer);
    clearTimeout(this.typing);
    this.typing = null;
    this.timer = 0;
  }

  #schedule() {
    clearTimeout(this.timer);
    if (!(this.auto || this.skipping) || this.typing || this.panel.isOpen || app.dataset.screen !== "story") return;
    const { view } = this.game;
    if (view.choices || view.free) return;
    if (this.skipping && view.end) {
      this.#stopSkipping();
      return;
    }
    const wait = this.skipping ? 70 : 900 + (this.words || 0) * AUTO_MS[store.settings.auto];
    this.timer = setTimeout(() => this.advance(), wait);
  }

  toggleAuto() {
    this.auto = !this.auto;
    this.skipping = false;
    this.#states();
    this.#schedule();
  }

  toggleSkip() {
    if (this.skipping) return this.#stopSkipping();
    if (this.typing) this.#settled();
    this.skipping = true;
    this.auto = false;
    this.#states();
    return this.#schedule();
  }

  #stopSkipping(message) {
    this.skipping = false;
    if (message) this.#say(message);
    this.#states();
  }

  /** Clear the text away to look at the picture. */
  bare(on = !app.classList.contains("is-bare")) {
    app.classList.toggle("is-bare", on);
    this.moment.hold(on || document.hidden);
  }

  #controls() {
    const make = (id, text, key, run) => h("button", {
      type: "button", id: `do-${id}`, "aria-keyshortcuts": key === "←" ? "ArrowLeft" : key === "Esc" ? "Escape" : key,
      onclick: (event) => {
        run();
        if (event.detail) event.currentTarget.blur(); // so that Space goes on with the story
      },
    }, h("i", { svg: icon(id) }), h("span", text), h("kbd", key));
    $("#controls").replaceChildren(
      make("back", "Back", "←", () => this.back()),
      make("log", "Log", "L", () => this.panel.open("log")),
      make("auto", "Auto", "A", () => this.toggleAuto()),
      make("skip", "Skip", "F", () => this.toggleSkip()),
      make("menu", "Menu", "Esc", () => this.panel.open("you")));
    this.#states();
  }

  #states() {
    $("#do-auto").ariaPressed = String(this.auto);
    $("#do-skip").ariaPressed = String(this.skipping);
  }

  /* ----------------------------------------------------------------- input */

  #input() {
    addEventListener("keydown", (event) => this.#key(event));

    // Taps and swipes. A tap on anything that isn't a control goes on. The style
    // sheet's touch-action keeps the browser from taking the swipes for itself.
    let from = null;
    app.addEventListener("pointerdown", (event) => {
      from = event.isPrimary ? { x: event.clientX, y: event.clientY, scroll: $("#page").scrollTop, touch: event.pointerType !== "mouse", inBand: Boolean(event.target.closest("#band")) } : null;
    });
    app.addEventListener("pointercancel", () => { from = null; });
    app.addEventListener("click", (event) => {
      if (app.dataset.screen !== "story" || event.target.closest("button, a")) return;
      if (getSelection()?.toString()) return;
      const start = from;
      from = null;
      if (start) {
        const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
        if (moved > 24 || Math.abs($("#page").scrollTop - start.scroll) > 8) return;
      }
      this.advance();
    });
    app.addEventListener("pointerup", (event) => {
      if (!from?.touch || app.dataset.screen !== "story") return;
      const dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) {
        if (dx > 0) this.back();
        else if (!this.game.view.choices) this.advance();
      } else if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.8) {
        const page = $("#page");
        if (dy < 0 && !from.inBand) this.panel.open("log");
        else if (dy > 0 && from.inBand && page.scrollHeight <= page.clientHeight + 2) this.bare(true);
      }
    });
    // The wheel goes back through the story, as in most visual novels.
    $("#stage").addEventListener("wheel", (event) => {
      if (event.deltaY < -20 && app.dataset.screen === "story") this.panel.open("log");
    }, { passive: true });
  }

  #key(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || $("#ask").open) return;
    if (event.target.closest?.("input, textarea, select")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const tabs = { l: "log", b: "you", w: "clothes", i: "hair", g: "bag", p: "people", t: "town", s: "saves", c: "printouts", "?": "help" };

    if (key in tabs) {
      event.preventDefault();
      this.panel.open(tabs[key]);
      return;
    }
    if (key === "m") {
      this.toggleSound();
      return;
    }
    if (this.panel.isOpen) return; // the dialog looks after its own keys

    if (app.dataset.screen !== "story") {
      if (key === "Escape" && app.dataset.screen === "finale") this.back();
      this.#arrows(event, app.dataset.screen === "title" ? "#title-menu button" : "#finale button");
      return;
    }

    const onButton = event.target.closest?.("button");
    const options = [...$("#choices").children];
    switch (key) {
      case " ":
      case "Enter":
        if (onButton) return; // let it click
        event.preventDefault();
        if (!event.repeat) this.advance();
        return;
      case "ArrowRight":
      case "PageDown":
        event.preventDefault();
        if (!event.repeat) this.advance();
        return;
      case "ArrowLeft":
      case "Backspace":
      case "PageUp":
        event.preventDefault();
        this.back();
        return;
      case "ArrowDown":
      case "ArrowUp":
        this.#arrows(event, "#choices button");
        return;
      case "Escape":
        event.preventDefault();
        if (app.classList.contains("is-bare")) this.bare(false);
        else this.panel.open("you");
        return;
      case "a": this.toggleAuto(); return;
      case "f": this.toggleSkip(); return;
      case "h": this.bare(); return;
      default:
        if (/^[1-9]$/.test(key)) options[Number(key) - 1]?.click();
    }
  }

  #arrows(event, selector) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const buttons = [...document.querySelectorAll(selector)];
    if (!buttons.length) return;
    event.preventDefault();
    const at = buttons.indexOf(document.activeElement);
    const next = at < 0 ? (step > 0 ? 0 : buttons.length - 1) : (at + step + buttons.length) % buttons.length;
    buttons[next].focus();
  }
}

/* -------------------------------------------------------------------- start */

async function loadStory() {
  if (new URLSearchParams(location.search).has("draft")) {
    const draft = localStorage.getItem("set-point/draft");
    if (draft) return JSON.parse(draft);
  }
  const response = await fetch("data/story.json");
  if (!response.ok) throw new Error(`data/story.json: ${response.status}`);
  return response.json();
}

// The editor shows this page in a frame, and sends it the story as it's written.
const LEANS = { start: {}, quick: { t: 78, e: 16 }, long: { t: 16, e: 78 }, both: { t: 74, e: 74 }, low: { t: 8, e: 8 } };
const FIRST = { start_m: ["voice_low"], start_f: ["chest"], start_a: [] };
function listen(player) {
  addEventListener("message", ({ origin, source, data }) => {
    if (origin !== location.origin || source !== parent || data?.type !== "play" || !data.story.scenes[data.scene]) return;
    player.preview(data);
  });
  parent.postMessage({ type: "ready" }, location.origin);
}

async function boot() {
  try {
    const story = await loadStory();
    document.title = plain(story.title || "Visual novel");
    $("#title-name").textContent = story.title;
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 1200))]);
    const player = new Player(story);
    const from = new URLSearchParams(location.search).get("scene");
    if (from && story.scenes[from]) {
      player.game.start(from);
      player.playing = true;
      player.load(player.game.save());
    } else {
      player.title();
    }
    app.classList.add("is-ready");
    if (parent !== window) listen(player);
  } catch (error) {
    console.error(error);
    app.replaceChildren(h("div.trouble",
      h("h1", "The story didn't load"),
      h("p", location.protocol === "file:"
        ? "Browsers won't open it straight from a folder. Run “python3 server.py” and go to http://localhost:8000."
        : "Check your connection, then try again."),
      h("button", { type: "button", onclick: () => location.reload() }, "Try again")));
  }
}

boot();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
