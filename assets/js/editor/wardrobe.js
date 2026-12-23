// The shops, the clothes and the jobs, in the editor's settings.

import { SLOTS } from "../wardrobe.js";
import { HUES, isPainted } from "../art/clothes.js";
import { LAYERS } from "../art/layers.js";
import { tile } from "../art/portraits.js";
import { SCENERY } from "../art/scenery.js";
import { h } from "../dom.js";
import { area, button, condition, effects, field, text } from "./fields.js";
import { put } from "./inspector.js";

const number = (value, onInput, props = {}) => h("input", {
  type: "number", value: value ?? "", placeholder: "0", ...props,
  oninput: (event) => onInput(event.target.value === "" ? undefined : Number(event.target.value)),
});

/** A cleaned-up { t: [low, high], e: [low, high], apart }: parts that ask for nothing are left out. */
const tidy = (needs) => {
  const next = {};
  for (const id of ["t", "e"]) if (needs[id] && (needs[id][0] > 0 || needs[id][1] < 100)) next[id] = needs[id];
  if (needs.apart !== undefined) next.apart = needs.apart;
  return next;
};

/** "From … to …" for each level. */
export function limits(value, onInput) {
  const now = structuredClone(value || {});
  const set = (id, at, amount) => {
    now[id] ||= [0, 100];
    now[id][at] = Math.max(0, Math.min(100, amount ?? (at ? 100 : 0)));
    onInput(tidy(now));
  };
  return h("div.effects", [["t", "Testosterone"], ["e", "Estrogen"]].flatMap(([id, name]) => [["from", 0], ["up to", 1]].map(([word, at]) =>
    h("label", { class: `is-level is-${id}` }, h("span", `${name} ${word}`), number(now[id] && (at ? now[id][1] < 100 : now[id][0] > 0) ? now[id][at] : undefined, (amount) => set(id, at, amount), { min: 0, max: 100, placeholder: at ? "100" : "0" })))));
}

const fold = (title, ...inside) => h("details.fold", h("summary", title), inside);

export function wardrobeSettings(editor, { edit, reshape }) {
  const { story } = editor.model;
  const { wardrobe } = story;
  if (!wardrobe) return null;
  const { shops, jobs, items, tailor, hair } = wardrobe;
  // Each box changes one thing, under a key that lets Undo take typing back in one go.
  const change = (owner, name) => (key) => (value) => edit(`${name}/${key}`, () => put(owner, key, value));

  const garment = (item) => {
    const set = change(item, item.id);
    return h("div.card.person-card",
      h("div.person-card__face", isPainted(item) ? { svg: tile(item) } : {}),
      h("div",
        h("div.pair", field("Name", text(item.name, set("name"))), item.shop ? field("Price", number(item.price, set("price"), { min: 0, step: 1000 })) : field("Price", h("p.field__note", "Not for sale. The story gives it."))),
        field("About it", area(item.about, set("about"))),
        LAYERS.hues[item.id] ? field("Other colours it comes in", h("div.row", LAYERS.hues[item.id].map((hue) => h("label.check", h("input", {
          type: "checkbox", checked: item.hues?.includes(hue),
          onchange: (event) => edit(`${item.id}/hues`, () => {
            const next = LAYERS.hues[item.id].filter((one) => (one === hue ? event.target.checked : item.hues?.includes(one)));
            put(item, "hues", next.length ? next : undefined);
          }),
        }), h("span", HUES[hue].name))))) : null,
        h("p.field__label", "What it does while it's on"),
        h("div.effects", [["t", "Testosterone"], ["e", "Estrogen"]].map(([id, name]) => h("label", { class: `is-level is-${id}` }, h("span", name), number(item.lift?.[id], (amount) => edit(`${item.id}/lift${id}`, () => {
          const lift = { ...item.lift };
          if (amount) lift[id] = amount;
          else delete lift[id];
          put(item, "lift", lift);
        }), { min: -20, max: 20 })))),
        fold(item.needs ? "Who it fits (not everyone)" : "Who it fits",
          limits(item.needs, set("needs")),
          field("When a level's too low for it", area(item.loose, set("loose"))),
          field("When a level's too high for it", area(item.tight, set("tight"))))));
  };

  const door = (shop) => {
    const set = change(shop, shop.id);
    return h("div.card",
      h("div.pair", field("Name", text(shop.name, set("name"))), field("Sign", text(shop.sign, set("sign")))),
      h("div.pair", field("Where", text(shop.place, set("place"))), field("Colour of the sign", h("input", { type: "color", value: shop.color, oninput: (event) => set("color")(event.target.value) }))),
      field("About it", area(shop.about, set("about"))),
      fold("The door",
        limits(shop.door, (value) => edit(`${shop.id}/door`, () => { shop.door = value; })),
        field("Furthest apart the two may be", number(shop.door?.apart, (value) => edit(`${shop.id}/apart`, () => { shop.door = tidy({ ...shop.door, apart: value }); }), { min: 0, max: 100, placeholder: "Any" })),
        field("What it says when it won't open", area(shop.shut, set("shut")))),
      fold(`What it sells (${items.filter((item) => item.shop === shop.id).length})`, h("div.cards", items.filter((item) => item.shop === shop.id).map(garment))));
  };

  const shift = (job, i) => {
    const set = change(job, job.id);
    return h("div.card",
      h("header", h("h3", job.name || "Untitled"), button("Delete", () => reshape(() => jobs.splice(i, 1)), { class: "is-quiet", disabled: jobs.length < 2 })),
      h("div.pair", field("Name", text(job.name, set("name"))), field("Pay", number(job.pay, set("pay"), { min: 0, step: 1000 }))),
      h("div.pair", field("Where", text(job.place, set("place"))), field("Picture", h("select", { onchange: (event) => set("bg")(event.target.value) }, SCENERY.map(({ id, name }) => h("option", { value: id, selected: id === job.bg }, name))))),
      field("About it", area(job.about, set("about"))),
      field("How it goes, one line each time", area((job.lines || []).join("\n"), (value) => set("lines")(value.split("\n").map((line) => line.trim()).filter(Boolean)))),
      fold("Changes and conditions",
        effects(story, job.effects, set("effects")),
        h("p.field__label", "Who they'll have"),
        limits(job.needs, set("needs")),
        field("What they say to the others", area(job.no, set("no"))),
        field("Offered only if", condition(job.if, set("if")))));
  };

  const given = items.filter((item) => !item.shop);
  return h("section.part", h("h2", "Clothes, shops and work"),
    h("p.part__note", `Clothes move the two levels for as long as they're on. The levels decide which doors open, and what does up. New clothes have to be painted first: tools/art/garam.py cuts them out. They go on: ${Object.values(SLOTS).join(", ").toLowerCase()}.`),
    h("div.pair",
      field("Money at the start", number(wardrobe.purse, (value) => edit("purse", () => { wardrobe.purse = value || 0; }), { min: 0, step: 1000 })),
      field("Letting something out", number(tailor.fee, (value) => edit("tailor", () => { tailor.fee = value || 0; }), { min: 0, step: 1000 })),
      field("A haircut", number(hair.fee, (value) => edit("hair", () => { hair.fee = value || 0; }), { min: 0, step: 1000 }))),
    fold(`Shops (${shops.length})`, h("div.cards", shops.map(door))),
    fold(`Not for sale (${given.length})`, h("div.cards", given.map(garment))),
    fold(`Jobs (${jobs.length})`, h("div.cards", jobs.map(shift)),
      h("div.row", button("Add a job", () => reshape(() => {
        let n = jobs.length + 1;
        while (jobs.some(({ id }) => id === `job${n}`)) n += 1;
        jobs.push({ id: `job${n}`, name: "New job", place: "", bg: jobs[0].bg, pay: 40000, about: "", lines: ["You do it."] });
      })))));
}
