// Everything about one scene: what it's called, where it is, what's said, and
// where it goes next.

import { EXPRESSION_NAMES, outfitsOf } from "../art/portraits.js";
import { SCENERY, sceneryThumb, hasScenery, scenery } from "../art/scenery.js";
import { h } from "../dom.js";
import { field, text, area, button, condition, sceneInput, flags, clothes, effects } from "./fields.js";
import { parts } from "./town.js";
import { limits } from "./wardrobe.js";

/** Set or clear a property, so that empty ones don't pile up in the file. */
export function put(target, key, value) {
  const empty = value === "" || value === null || value === undefined || value === false
    || (Array.isArray(value) && !value.length)
    || (typeof value === "object" && value && !Array.isArray(value) && !Object.keys(value).length);
  if (empty) delete target[key];
  else target[key] = value;
}

const move = (items, from, by) => {
  const to = from + by;
  if (to < 0 || to >= items.length) return;
  items.splice(to, 0, ...items.splice(from, 1));
};

export class Inspector {
  /** `editor` gives: model, go(id), create(title, after), ask(), choose(), upload(), fetchImage(), play(), say() */
  constructor(root, editor) {
    this.root = root;
    this.editor = editor;
    this.open = new Set();
  }

  get story() { return this.editor.model.story; }

  /** Save an edit to one field without redrawing, so that the cursor stays put. */
  edit(group, change) {
    change();
    this.editor.model.commit(`${this.id}/${group}`);
  }

  /** Save an edit that adds, removes or moves something, and redraw. */
  reshape(change) {
    change();
    this.editor.model.commit();
    this.show(this.id);
  }

  show(id) {
    const same = this.id === id;
    const top = same ? this.root.scrollTop : 0;
    this.id = id;
    const scene = this.story.scenes[id];
    if (!scene) {
      this.root.replaceChildren(h("p.empty", "Pick a scene on the map, or in the list."));
      return;
    }
    this.root.replaceChildren(
      this.#head(id, scene),
      this.#place(scene),
      this.#script(scene),
      this.#after(id, scene),
      this.#out(id, scene),
      this.#rules(scene),
      this.#ending(scene),
      this.#foot(id));
    this.root.scrollTop = top;
  }

  #section(title, ...children) {
    return h("section.part", h("h2", title), ...children);
  }

  /** A part that remembers whether it's open between redraws. */
  #fold(key, title, isOpen, ...children) {
    const started = this.open.has(key) || isOpen;
    return h("details.fold", { open: started, ontoggle: (event) => (event.target.open ? this.open.add(key) : this.open.delete(key)) }, h("summary", title), ...children);
  }

  #head(id, scene) {
    const { story } = this;
    const from = this.editor.model.arrivals(id);
    return h("header.inspector__head",
      field("Title", text(scene.title, (value) => this.edit("title", () => { scene.title = value; }), { class: "is-title" })),
      h("div.pair",
        field("Chapter", h("select", { onchange: (event) => this.edit("label", () => { scene.label = event.target.value; }) },
          [...new Set([...(story.chapters || []).map(({ label }) => label), scene.label || ""])].map((label) => h("option", { value: label, selected: label === (scene.label || "") }, label || "None")))),
        field("Name in the file", h("div.joined", h("output.is-code", id), button("Rename", () => this.#rename(id))))),
      h("p.arrivals", from.length ? "Comes from " : id === story.start ? "The story starts here." : scene.at ? `Might happen at ${[scene.at].flat().map((at) => story.city?.places.find((place) => place.id === at)?.name || at).join(", or ")}.` : scene.with ? `Something you do with ${story.characters.find((c) => c.id === scene.with)?.name || scene.with}.` : "Nothing leads here yet.",
        [...new Set(from.map((exit) => exit.from))].map((other, i) => [i ? ", " : "", h("button.link", { type: "button", onclick: () => this.editor.go(other) }, story.scenes[other].title || other)])));
  }

  async #rename(id) {
    const { model } = this.editor;
    const to = await this.editor.ask({
      title: "Rename in the file",
      label: "Letters, numbers and underscores. Everything that points here will follow.",
      value: id,
      ok: "Rename",
      check: (value) => (!/^[a-z]\w*$/i.test(value) ? "Start with a letter. Use only letters, numbers and underscores." : value !== id && model.story.scenes[value] ? "There's already a scene with that name." : ""),
    });
    if (!to || to === id) return;
    model.rename(id, to);
    this.id = to;
    model.commit();
    this.editor.go(to);
  }

  #place(scene) {
    const art = scene.image ? h("img", { src: scene.image, alt: "" }) : hasScenery(scene.bg) ? h("span", { svg: sceneryThumb(scene.bg) }) : null;
    return this.#section("Place",
      h("div.place",
        h("button.place__art", { type: "button", ariaLabel: "Change the picture", onclick: () => this.#pickPlace(scene) }, art),
        h("div",
          field("Caption", text(scene.place, (value) => this.edit("place", () => put(scene, "place", value)))),
          h("div.row", button(hasScenery(scene.bg) ? scenery(scene.bg).name : "Pick a place", () => this.#pickPlace(scene)), button(scene.image ? "Change image" : "Use an image", () => this.#image(scene)),
            scene.image ? button("Remove image", () => this.reshape(() => { delete scene.image; }), { class: "is-quiet" }) : null))));
  }

  async #pickPlace(scene) {
    const bg = await this.#choosePlace(scene.bg);
    if (bg) this.reshape(() => { scene.bg = bg; });
  }

  #choosePlace(now) {
    return this.editor.choose("Pick a place", SCENERY.map(({ id, name }) => ({ value: id, label: name, selected: id === now, art: sceneryThumb(id) })));
  }

  async #image(scene) {
    const path = await this.editor.image(scene.image, this.id);
    if (path) this.reshape(() => { scene.image = path; });
  }

  #script(scene) {
    const { story } = this;
    const box = area(scene.text, (value) => this.edit("text", () => { scene.text = value; }), { class: "script", rows: 12, ariaLabel: "Text" });
    const insert = (string, { line = true } = {}) => {
      const { selectionStart: at, value } = box;
      const before = line && at > 0 && value[at - 1] !== "\n" ? "\n" : "";
      box.focus();
      box.setRangeText(before + string, at, box.selectionEnd, "end");
      const gap = box.value.lastIndexOf("“”", box.selectionEnd);
      if (gap >= at) box.setSelectionRange(gap + 1, gap + 1);
      box.dispatchEvent(new Event("input"));
    };
    const picker = (label, options, onPick) => h("select.picker", { ariaLabel: label, onchange: (event) => { onPick(event.target.value); event.target.value = ""; } }, h("option", { value: "" }, label), options.map(([value, name]) => h("option", { value }, name)));
    return this.#section("Text",
      h("div.row.tools",
        picker("Someone speaks", [...story.characters.map(({ name }) => [`${name} (neutral): “”`, name]), ["You: “”", "You"], ...(story.extras || []).map((name) => [`${name}: “”`, name])], insert),
        picker("Expression", EXPRESSION_NAMES.map((name) => [name, name]), (name) => this.#express(box, name)),
        picker("Who's there", [
          ...story.characters.flatMap(({ id, name }) => [[id, name], ...outfitsOf(id).map((outfit) => [`${id}.${outfit}`, `${name}, ${outfit === "home" ? "at home" : outfit === "white" ? "in white" : "dressed up"}`])]).map(([value, name]) => [`@stage ${value}:neutral\n`, name]),
          ["@stage\n", "Nobody"],
        ], insert),
        button("Move to…", async () => {
          const bg = await this.#choosePlace("");
          if (bg) insert(`@bg ${bg}\n`);
        }),
        button("Only if…", () => insert("[if ] ", { line: true }))),
      box,
      this.#fold("help", "How to write this", false, HELP()));
  }

  /** Put an expression on the line the cursor is on. */
  #express(box, expression) {
    const { value, selectionStart: at } = box;
    const start = value.lastIndexOf("\n", at - 1) + 1;
    const end = value.indexOf("\n", at) < 0 ? value.length : value.indexOf("\n", at);
    const line = value.slice(start, end);
    const next = line.replace(/^((?:\[if [^\]]+\]\s*)?[^:“(\[@]{1,32}?)\s*(?:\(\w+\))?:/, `$1 (${expression}):`);
    if (next === line) {
      this.editor.say("Put the cursor on a line where someone speaks.");
      return;
    }
    box.focus();
    box.setRangeText(next, start, end, "end");
    box.dispatchEvent(new Event("input"));
  }

  #target(value, onPick) {
    const { editor } = this;
    return h("div.joined",
      sceneInput(this.story, value, onPick, { onNew: (title) => { const id = editor.model.add(title, { after: this.id }); onPick(id); } }),
      button("Go", () => value && this.story.scenes[value] && editor.go(value), { ariaLabel: "Go to that scene", disabled: !this.story.scenes[value] }));
  }

  #order(items, i, what) {
    return h("div.order",
      button("↑", () => this.reshape(() => move(items, i, -1)), { ariaLabel: `Move ${what} up`, disabled: i === 0 }),
      button("↓", () => this.reshape(() => move(items, i, 1)), { ariaLabel: `Move ${what} down`, disabled: i === items.length - 1 }),
      button("Delete", () => this.reshape(() => items.splice(i, 1)), { class: "is-quiet", ariaLabel: `Delete ${what}` }));
  }

  #after(id, scene) {
    const choices = scene.choices || [];
    const jumps = typeof scene.next === "string" ? [{ to: scene.next }] : scene.next || [];
    const keepJumps = (list) => put(scene, "next", list.length === 1 && !list[0].if ? list[0].to : list);
    return this.#section("What happens next",
      choices.length ? null : h("p.part__note", jumps.length ? null : scene.ending ? "This is an ending." : "Give the reader a choice, or go straight to another scene."),
      h("ol.cards", choices.map((choice, i) => this.#choice(choice, i, choices, id))),
      jumps.length ? h("div.cards", jumps.map((jump, i) => h("div.card",
        h("header", h("h3", choices.length ? "Without asking" : "Goes to"), jumps.length > 1 || choices.length ? this.#order(jumps, i, "this exit") : button("Delete", () => this.reshape(() => { delete scene.next; }), { class: "is-quiet" })),
        this.#target(jump.to, (to) => this.reshape(() => { jump.to = to; keepJumps(jumps); })),
        field("Only if", condition(jump.if, (value) => this.edit(`next${i}`, () => { put(jump, "if", value); keepJumps(jumps); })), i < jumps.length - 1 ? "The first one that holds is taken." : null, { quiet: true })))) : null,
      this.story.wardrobe && !scene.ending && !choices.length ? h("div.pair", field("Days off, before going on", text(scene.free, (value) => this.edit("free", () => put(scene, "free", Math.max(0, Math.min(3, Math.round(Number(value)) || 0)) || "")), { type: "number", min: 0, max: 3, placeholder: "0" }), "Each one's a shift, if they want it. The shops are open too.")) : null,
      choices.length > 1 ? h("label.check", h("input", { type: "checkbox", checked: Boolean(scene.ordered), onchange: (event) => this.edit("ordered", () => put(scene, "ordered", event.target.checked || "")) }), h("span", "Show the choices in this order. Otherwise they're shuffled, the same way every time.")) : null,
      scene.ending || scene.free ? null : h("div.row",
        button("Add a choice", () => this.reshape(() => { scene.choices = [...choices, { text: "", next: "" }]; })),
        button(jumps.length ? "Add another exit" : "Go straight on", () => this.reshape(() => { scene.next = jumps.length ? [{ to: "", if: "" }, ...jumps] : [{ to: "" }]; }))));
  }

  #choice(choice, i, choices, id) {
    const { story } = this;
    const touched = Object.values(choice.effects || {}).reduce((sum, deltas) => sum + Object.keys(deltas).length, 0);
    return h("li.card",
      h("header", h("h3", `Choice ${i + 1}`), this.#order(choices, i, `choice ${i + 1}`)),
      area(choice.text, (value) => this.edit(`choice${i}`, () => { choice.text = value.replace(/\n/g, " "); }), { ariaLabel: "What the reader sees", placeholder: "What the reader sees" }),
      field("Leads to", this.#target(choice.next, (to) => this.reshape(() => { choice.next = to; })), this.story.scenes[id].at || this.story.scenes[id].with ? "Leave it empty, and they're back in the city." : null),
      field("What happens first", area(choice.reply, (value) => this.edit(`reply${i}`, () => put(choice, "reply", value)), { placeholder: "Nothing. Written like the scene's text." }), null, { quiet: true }),
      this.#fold(`${id}/${i}`, touched || choice.if || choice.set ? `Changes and conditions (${[touched && `${touched} in numbers`, choice.set && `sets ${choice.set.join(", ")}`, choice.if && "conditional"].filter(Boolean).join(", ")})` : "Changes and conditions", false,
        effects(story, choice.effects, (value) => this.edit(`effects${i}`, () => put(choice, "effects", value))),
        field("Whose face is beside it", h("select", { onchange: (event) => this.edit(`who${i}`, () => put(choice, "who", event.target.value)) }, [["", "Nobody's"], ...story.characters.map((c) => [c.id, c.name])].map(([value, name]) => h("option", { value, selected: value === (choice.who || "") }, name)))),
        h("div.pair",
          field("How long it takes to say", h("select", { onchange: (event) => this.reshape(() => put(choice, "pace", event.target.value)) }, [["", "As long as they like"], ["quick", "It won't wait: gone in a few seconds"], ["long", "It only comes to somebody who waits"]].map(([value, name]) => h("option", { value, selected: value === (choice.pace || "") }, name)))),
          h("label.check", h("input", { type: "checkbox", checked: Boolean(choice.last), onchange: (event) => this.edit(`last${i}`, () => put(choice, "last", event.target.checked || "")) }), h("span", "Always at the bottom"))),
        field("Remember", flags(choice.set, (value) => this.edit(`set${i}`, () => put(choice, "set", value))), "Words to check for later, such as word_hyung. Put ! in front of one to forget it."),
        story.wardrobe ? h("div.pair",
          field("Costs", text(choice.cost, (value) => this.edit(`cost${i}`, () => put(choice, "cost", Number(value) || "")), { type: "number", min: 0, step: 1000, placeholder: "0" })),
          field("Pays", text(choice.pay, (value) => this.edit(`pay${i}`, () => put(choice, "pay", Number(value) || "")), { type: "number", min: 0, step: 1000, placeholder: "0" }))) : null,
        story.wardrobe ? field("Put in the bag", clothes(story, choice.gets, (value) => this.edit(`gets${i}`, () => put(choice, "gets", value)))) : null,
        story.wardrobe ? h("div", h("p.field__label", "Only for somebody with"), limits(choice.needs, (value) => this.edit(`needs${i}`, () => put(choice, "needs", value)))) : null,
        field("It might not come off", h("select", { onchange: (event) => this.reshape(() => put(choice, "odds", event.target.value)) }, [["", "It always does"], ["t", "Better odds with more T"], ["e", "Better odds with more E"], ["both", "Better odds with more of both"], ["low", "Better odds with less of both"], ...(choice.odds && !["t", "e", "both", "low"].includes(choice.odds) ? [[choice.odds, String(choice.odds)]] : [])].map(([value, name]) => h("option", { value, selected: value === String(choice.odds || "") }, name)))),
        choice.odds ? field("What happens if it doesn't", area(choice.miss?.reply, (value) => this.edit(`miss${i}`, () => put(choice, "miss", { ...choice.miss, reply: value })))) : null,
        field("Then open", h("select", { onchange: (event) => this.edit(`opens${i}`, () => put(choice, "opens", event.target.value)) }, [["", "Nothing"], ["clothes", "The clothes"], ["hair", "The mirror, for a haircut"], ["bag", "The bag"], ["people", "The people"], ["town", "The list on the fridge"], ["you", "The body page"]].map(([value, name]) => h("option", { value, selected: value === (choice.opens || "") }, name)))),
        story.wardrobe ? field("Give, and put straight on", clothes(story, choice.gives, (value) => this.edit(`gives${i}`, () => put(choice, "gives", value)))) : null,
        field("Offer only if", condition(choice.if, (value) => this.edit(`if${i}`, () => put(choice, "if", value))))));
  }

  /** An encounter waits in a place for somebody to walk in on it. */
  #out(id, scene) {
    const { city } = this.story;
    if (!city || scene.ending || (!scene.at && this.editor.model.arrivals(id).length)) return null;
    const known = new Set(city.places.map((place) => place.id));
    const split = (value) => value.split(/[\s,]+/).filter(Boolean);
    const event = (key, value) => this.edit(`event${key}`, () => {
      const next = { ...scene.event, [key]: value };
      put(scene, "event", next.name || next.note || next.on?.length ? next : "");
    });
    const back = (key, value) => this.edit(`back${key}`, () => {
      const next = { ...scene.back, [key]: value };
      put(scene, "back", next.name || next.after?.length ? next : "");
    });
    const problem = h("p.field__problem", { role: "alert" });
    return this.#fold(`${id}/out`, `Out in the city${scene.at ? "" : " (no)"}`, Boolean(scene.at),
      field("It might happen at", h("div", flags([scene.at || []].flat(), (value) => {
        const wrong = value.filter((at) => !known.has(at));
        problem.textContent = wrong.length ? `There's nowhere called ${wrong.join(" or ")}.` : "";
        this.edit("at", () => put(scene, "at", value.length === 1 ? value[0] : value));
      }), problem), `One place, or a few: ${[...known].join(", ")}.`),
      scene.at ? field("When", parts(scene.when || "den", (value) => this.edit("when", () => put(scene, "when", value)))) : null,
      scene.at ? h("div.pair",
        field("Only if", condition(scene.if, (value) => this.edit("if", () => put(scene, "if", value)))),
        field("How often, next to the others", text(scene.often, (value) => this.edit("often", () => put(scene, "often", Number(value) || "")), { type: "number", min: 1, max: 9, placeholder: "1" }))) : null,
      scene.at ? this.#fold(`${id}/back`, `Somebody who's back${scene.back ? "" : " (no)"}`, Boolean(scene.back), h("div.pair",
        field("After any of these scenes", text([scene.back?.after || []].flat().join(" "), (value) => back("after", split(value))), "On an earlier day off, that is."),
        field("What it says on the place", text(scene.back?.name, (value) => back("name", value)), "Such as “A swan you know”."))) : null,
      scene.at ? this.#fold(`${id}/event`, `Something that's on${scene.event ? "" : " (no)"}`, Boolean(scene.event), h("div.pair",
        field("In the days off at", text([scene.event?.on || []].flat().join(" "), (value) => event("on", split(value))), "The scene with the days off in it, such as d_three."),
        field("Name", text(scene.event?.name, (value) => event("name", value)))),
        field("What it says about it", text(scene.event?.note, (value) => event("note", value)))) : null);
  }

  #rules(scene) {
    const enter = scene.enter || [];
    const skip = scene.skip || [];
    return this.#fold(`${this.id}/rules`, `On arrival${enter.length + skip.length ? ` (${enter.length + skip.length})` : ""}`, false,
      h("p.part__note", "Rules that run before the reader sees anything."),
      skip.map((jump, i) => h("div.card",
        h("header", h("h3", "Go somewhere else"), this.#order(skip, i, "this rule")),
        field("If", condition(jump.if, (value) => this.edit(`skip${i}`, () => put(jump, "if", value)))),
        field("Go to", this.#target(jump.to, (to) => this.reshape(() => { jump.to = to; }))))),
      enter.map((rule, i) => h("div.card",
        h("header", h("h3", "Change something"), this.#order(enter, i, "this rule")),
        field("If", condition(rule.if, (value) => this.edit(`enter${i}`, () => put(rule, "if", value)))),
        field("Remember", flags(rule.set, (value) => this.edit(`enterset${i}`, () => put(rule, "set", value)))),
        this.story.wardrobe ? h("div.pair",
          field("Pay", text(rule.pay, (value) => this.edit(`enterpay${i}`, () => put(rule, "pay", Number(value) || "")), { type: "number", step: 1000 })),
          field("Give", clothes(this.story, rule.gets, (value) => this.edit(`entergets${i}`, () => put(rule, "gets", value))))) : null,
        effects(this.story, rule.effects, (value) => this.edit(`entereffects${i}`, () => put(rule, "effects", value))))),
      h("div.row",
        button("Go somewhere else if…", () => this.reshape(() => { scene.skip = [...skip, { to: "", if: "" }]; })),
        button("Change something", () => this.reshape(() => { scene.enter = [...enter, {}]; }))));
  }

  #ending(scene) {
    const { ending } = scene;
    const toggle = h("label.check", h("input", { type: "checkbox", checked: Boolean(ending), onchange: (event) => this.reshape(() => {
      if (event.target.checked) {
        scene.ending = { bg: scene.bg, hint: "", line: "" };
        delete scene.next;
        delete scene.choices;
      } else delete scene.ending;
    }) }), h("span", "The story can end here"));
    if (!ending) return this.#section("Ending", toggle, scene.choices?.length || scene.next ? h("p.part__note", "This takes away the ways out of the scene.") : null);
    return this.#section("Ending", toggle,
      field("Line under the title, on the printout", area(ending.line, (value) => this.edit("line", () => put(ending, "line", value)))),
      field("Hint, while the printout is blank", area(ending.hint, (value) => this.edit("hint", () => put(ending, "hint", value)))),
      field("Who's in the picture with you", h("select", { onchange: (event) => this.edit("cast", () => put(ending, "cast", event.target.value)) }, [["", "Nobody"], ...this.story.characters.map((c) => [c.id, c.name])].map(([value, name]) => h("option", { value, selected: value === (ending.cast || "") }, name)))),
      h("div.row", button(`The picture shows ${hasScenery(ending.bg) ? scenery(ending.bg).name : "nowhere"}`, async () => {
        const bg = await this.#choosePlace(ending.bg);
        if (bg) this.reshape(() => { ending.bg = bg; });
      })));
  }

  #foot(id) {
    const { editor } = this;
    const { model } = editor;
    return h("footer.row.inspector__foot",
      button("Play from here", () => editor.play()),
      button("Copy scene", () => {
        const copy = model.add(`${model.story.scenes[id].title || id} (copy)`, { after: id, like: id });
        model.commit();
        editor.go(copy);
      }),
      id === model.story.start ? null : button("Make this the start", () => { model.story.start = id; model.commit(); editor.go(id); }),
      button("Delete scene", () => {
        const from = model.arrivals(id).map((exit) => exit.from);
        const { title } = model.story.scenes[id];
        model.remove(id);
        model.commit();
        editor.go(from[0] && model.story.scenes[from[0]] ? from[0] : model.story.start);
        editor.say(`“${title || id}” is gone.${from.length ? ` ${from.length === 1 ? "One exit" : `${from.length} exits`} now lead${from.length === 1 ? "s" : ""} nowhere.` : ""}`, ["Undo", () => editor.undo()]);
      }, { class: "is-quiet", disabled: Object.keys(model.story.scenes).length < 2 }));
  }
}

const HELP = () => h("dl.help",
  [
    ["One line is one moment.", "The reader taps to see the next. Blank lines are only for you."],
    ["Nari (serious): “Arms.”", `Nari says it, with that face. There's ${EXPRESSION_NAMES.join(", ")}.`],
    ["Nari (tired): She looks at the clock.", "Without quotation marks, it's something she does."],
    ["You: “All right.”", "The reader speaks. With a face, as in You (tired): …, Garam comes on stage too."],
    ["Nine [text]: Hello, Seven", "A message on the phone. [voice] is a voice note."],
    ["*or*", "Emphasis."],
    ["@stage you:soft nari:amused", "Who's there. @stage on its own clears it. Garam wears whatever the reader picked, unless you say: you.gown."],
    ["@bg roof", "Move somewhere else, mid-scene."],
    ["[if start_f] …", "Shown only if that was remembered."],
    ["!start_f   a & b   (a | b) & c", "Not, and, or."],
    ["level.t >= 46   level.t > level.e   bond.nine >= 10", "The two levels, and how close somebody is."],
    ["corner.t   corner.e   corner.both   corner.low   corner.even", "Where the two levels have got to, taken together."],
    ["worn.beret   purse >= 50000", "What the reader has on, and what they've got in the bank."],
    ["seen.w10_pier", "The reader has been through that scene."],
    ["heart.nari >= 25   with.nari >= 4", "How far it's got with somebody: 1 is been out, 2 one night, 3 more than one, 4 official, 5 married."],
    ["owned.rings   been.park   did.dance >= 2   met >= 10", "What's in the bag, where they've been, what they've done there, and how many strangers they've met."],
  ].map(([code, meaning]) => [h("dt", code), h("dd", meaning)]));
