// The city and the six people in it who might be more, in the editor's settings.
// What gets edited most has a box. The rest is there as it's written in the file.

import { WAYS } from "../romance.js";
import { h } from "../dom.js";
import { area, condition, field, raw, text } from "./fields.js";
import { put } from "./inspector.js";

const NEEDS = { date: "Going out", night: "One night", steady: "More than one", official: "Official", marry: "Marrying" };
export const PARTS = { d: "day", e: "evening", n: "night" };

const number = (value, onInput, props = {}) => h("input", {
  type: "number", value: value ?? "", placeholder: "0", ...props,
  oninput: (event) => onInput(event.target.value === "" ? undefined : Number(event.target.value)),
});
const fold = (title, ...inside) => h("details.fold", h("summary", title), inside);
const lines = (value, onInput) => area((value || []).join("\n"), (next) => onInput(next.split("\n").map((line) => line.trim()).filter(Boolean)));

/** Day, evening and night, as three boxes to tick. */
export function parts(value, onInput) {
  let now = value || "";
  return h("div.row", Object.entries(PARTS).map(([id, name]) => h("label.check", h("input", {
    type: "checkbox", checked: now.includes(id),
    onchange: (event) => {
      now = Object.keys(PARTS).filter((part) => (part === id ? event.target.checked : now.includes(part))).join("");
      onInput(now);
    },
  }), h("span", name))));
}

export function townSettings(editor, { edit }) {
  const { story } = editor.model;
  const { city, romance } = story;
  if (!city) return null;
  const change = (owner, name) => (key) => (value) => edit(`${name}/${key}`, () => put(owner, key, value));
  const where = (id) => city.places.find((place) => place.id === id)?.name || id;
  /** The whole thing, for what hasn't got a box. It's put back in one piece, once it reads. */
  const whole = (one, name) => {
    const box = h("div");
    // Written out when it's opened, so that it has what was typed in the boxes above.
    return h("details.fold", { ontoggle: (event) => event.target.open && box.replaceChildren(raw(one, (value) => edit(`${name}/raw`, () => {
      for (const key of Object.keys(one)) delete one[key];
      Object.assign(one, value);
    }))) }, h("summary", "As it's written in the file"), box);
  };

  const place = (one) => {
    const set = change(one, `place/${one.id}`);
    return h("div.card",
      h("div.pair", field("Name", text(one.name, set("name"))), field("Where", text(one.area, set("area")))),
      field("What it's for, in a few words", text(one.for, set("for"))),
      field("About it", area(one.about, set("about"))),
      field("Open", parts(one.open, set("open"))),
      field("When nothing happens, one line each time", lines(one.quiet, set("quiet"))),
      field("On the map only if", condition(one.if, set("if"))),
      whole(one, `place/${one.id}`));
  };

  const act = (one) => {
    const set = change(one, `act/${one.id}`);
    return h("div.card",
      h("div.pair", field("Name", text(one.name, set("name"))), field("Costs", number(one.cost, set("cost"), { min: 0, step: 1000 }))),
      field("Note", text(one.note, set("note"))),
      one.lines ? field("How it goes, one line each time", lines(one.lines, set("lines"))) : null,
      field("Offered only if", condition(one.if, set("if"))),
      whole(one, `act/${one.id}`));
  };

  const tick = (one) => {
    const set = change(one, `list/${one.id}`);
    return h("div.card",
      field("What it says", area(one.text, set("text"))),
      h("div.pair", field("Ticked off when", condition(one.if, set("if"))), field("Pays", number(one.pay, set("pay"), { min: 0, step: 1000 }))));
  };

  const KINDS = { quick: "Quick", long: "Long", both: "Both", people: "Somebody else" };
  const want = (one) => {
    const set = change(one, `wants/${one.id}`);
    return h("div.card",
      field("What Saem asks for", text(one.text, set("text"))),
      field("What it writes down, once they have", text(one.log, set("log"))),
      h("div.pair", field("Done when", condition(one.done, set("done")), "Counted from the start of the days off."), field("Asked only if", condition(one.if, set("if")))),
      field("What sort", h("select", { onchange: (event) => set("kind")(event.target.value) }, Object.entries(KINDS).map(([value, name]) => h("option", { value, selected: value === one.kind }, name))), "It never asks for two of a sort."),
      whole(one, `wants/${one.id}`));
  };
  const became = (one, i) => h("div.card",
    h("header", h("h3", one.name)),
    h("p.part__note", one.lines.at(-1).text),
    whole(one, `after/${i}`));

  const person = (one) => {
    const set = change(one, `heart/${one.who}`);
    return h("div.card",
      h("header", h("h3", story.characters.find(({ id }) => id === one.who)?.name || one.who)),
      h("div.pair",
        field("Which way round", h("select", { onchange: (event) => set("way")(event.target.value) }, Object.keys(WAYS).map((way) => h("option", { value: way, selected: way === one.way }, WAYS[way])))),
        field("Age", number(one.age, set("age"), { min: 19, max: 99 }))),
      h("div.pair", field("Falls for you faster if", condition(one.type, set("type"))), field("Which the reader's told is", text(one.likes, set("likes")))),
      field("About them", area(one.about, set("about"))),
      field("Known only if", condition(one.if, set("if"))),
      fold("What you do together", h("div.cards", Object.entries(one.talk || {}).map(([key, value]) => field({ lead: "Talk, when you lead", follow: "Talk, when you let them", talk: "Talk, when neither does" }[key] || key, lines(value, (next) => edit(`heart/${one.who}/talk${key}`, () => { one.talk[key] = next; })))))),
      whole(one, `heart/${one.who}`));
  };

  const byPlace = Map.groupBy ? Map.groupBy(city.acts, ({ at }) => at) : city.acts.reduce((map, one) => map.set(one.at, [...(map.get(one.at) || []), one]), new Map());
  return [
    h("section.part", h("h2", "The city"),
      h("p.part__note", "Where a day off can be spent. What might happen in a place is a scene like any other: open the scene, and look under “Out in the city”."),
      fold(`Places (${city.places.length})`, h("div.cards", city.places.map(place))),
      fold(`Things to do (${city.acts.length})`, [...byPlace].map(([at, acts]) => fold(`${where(at)} (${acts.length})`, h("div.cards", acts.map(act))))),
      fold(`The list on the fridge (${city.list.length})`, h("div.cards", city.list.map(tick))),
      city.wants ? fold(`What Saem asks for (${city.wants.length})`, h("div.cards", city.wants.map(want))) : null),
    story.after ? h("section.part", h("h2", "The last page"),
      h("p.part__note", "What became of everybody. Each has a few lines, and the first one that's true is shown."),
      fold(`Everybody (${story.after.length})`, h("div.cards", story.after.map(became)))) : "",
    romance ? h("section.part", h("h2", "Romance"),
      h("p.part__note", "Everything between people is out of 100. These are the points at which something new can happen."),
      h("div.effects", Object.entries(romance.needs).map(([id, at]) => h("label", h("span", NEEDS[id] || id), number(at, (value) => edit(`needs/${id}`, () => { romance.needs[id] = value || 0; }), { min: 0, max: 100 })))),
      fold(`People (${romance.people.length})`, h("div.cards", romance.people.map(person)))) : "",
  ];
}
