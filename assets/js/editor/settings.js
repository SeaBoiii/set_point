// The parts of the story that aren't scenes: its name, its people, its chapters.

import { avatar, hasPortrait } from "../art/portraits.js";
import { h } from "../dom.js";
import { field, text, area, button, sceneInput, measures } from "./fields.js";
import { put } from "./inspector.js";
import { townSettings } from "./town.js";
import { wardrobeSettings } from "./wardrobe.js";

export function storySettings(editor) {
  const { model } = editor;
  const body = h("div.settings");
  const edit = (group, change) => {
    change();
    model.commit(`settings/${group}`);
  };
  const reshape = (change) => {
    change();
    model.commit();
    draw();
  };

  const draw = () => {
    const { story } = model;
    const top = body.scrollTop;
    const unfolded = [...body.querySelectorAll("details")].map((node) => node.open);
    body.replaceChildren(
      h("section.part", h("h2", "The story"),
        field("Title", text(story.title, (value) => edit("title", () => { story.title = value; }))),
        field("Line under the title", text(story.tagline, (value) => edit("tagline", () => put(story, "tagline", value)))),
        field("First scene", sceneInput(story, story.start, (id) => reshape(() => { story.start = id; })))),

      h("section.part", h("h2", "People"),
        h("p.part__note", "Someone has a portrait if they're listed in assets/js/art/portraits.js. Others can speak, but can't be seen."),
        h("div.cards", story.characters.map((person) => h("div.card.person-card",
          h("div.person-card__face", hasPortrait(person.id) ? { svg: avatar(person.id) } : {}),
          h("div",
            h("div.pair",
              field("Name", text(person.name, (value) => edit(`${person.id}name`, () => { person.name = value; }), { onchange: () => editor.say("Lines written with the old name need changing too.") })),
              field("Who they are to you", text(person.role, (value) => edit(`${person.id}role`, () => put(person, "role", value))))),
            field("About them", area(person.bio, (value) => edit(`${person.id}bio`, () => put(person, "bio", value)))),
          ))))),

      h("section.part", h("h2", "Where the numbers start"),
        h("p.part__note", "From 0 to 100. The first two are the levels in the tubes. The rest are how close each person is."),
        h("div.effects", measures(story).map(([meter, id, name]) => h("label", { class: `is-${meter} is-${id}` }, h("span", name), h("input", {
          type: "number", min: 0, max: 100, value: story.meters[meter][id],
          oninput: (event) => edit(`${meter}${id}`, () => { story.meters[meter][id] = Math.max(0, Math.min(100, Number(event.target.value) || 0)); }),
        }))))),

      wardrobeSettings(editor, { edit, reshape }) || "",
      ...(townSettings(editor, { edit }) || []),

      h("section.part", h("h2", "Other voices"),
        field("One name per line", area((story.extras || []).join("\n"), (value) => edit("extras", () => put(story, "extras", value.split("\n").map((name) => name.trim()).filter(Boolean)))), "People who speak, but who the reader can't get close to.")),

      h("section.part", h("h2", "Chapters"),
        h("p.part__note", "A title card is shown when the chapter changes."),
        h("div.cards", (story.chapters || []).map((chapter, i) => h("div.card",
          h("header", h("h3", chapter.label || "Untitled"), h("div.order",
            button("↑", () => reshape(() => story.chapters.splice(i - 1, 0, ...story.chapters.splice(i, 1))), { ariaLabel: "Move up", disabled: i === 0 }),
            button("↓", () => reshape(() => story.chapters.splice(i + 1, 0, ...story.chapters.splice(i, 1))), { ariaLabel: "Move down", disabled: i === story.chapters.length - 1 }),
            button("Delete", () => reshape(() => story.chapters.splice(i, 1)), { class: "is-quiet" }))),
          h("div.pair",
            field("Label", text(chapter.label, (value) => edit(`chapter${i}label`, () => {
              for (const scene of Object.values(story.scenes)) if (scene.label === chapter.label) scene.label = value;
              chapter.label = value;
            }))),
            field("Title", text(chapter.title, (value) => edit(`chapter${i}title`, () => { chapter.title = value; })))),
          field("Line under it", text(chapter.note, (value) => edit(`chapter${i}note`, () => put(chapter, "note", value))))))),
        h("div.row", button("Add a chapter", () => reshape(() => { (story.chapters ||= []).push({ label: `Chapter ${story.chapters.length + 1}`, title: "" }); })))),
    );
    body.querySelectorAll("details").forEach((node, i) => { node.open = Boolean(unfolded[i]); });
    body.scrollTop = top;
  };
  draw();
  return body;
}
