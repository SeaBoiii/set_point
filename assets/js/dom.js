// Small DOM helpers shared by the player and the editor.

/** h("button.big", { onclick, title }, "Text", otherNode) */
export function h(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split(".");
  const node = document.createElement(name || "div");
  if (classes.length) node.className = classes.join(" ");
  if (props instanceof Node || typeof props !== "object" || Array.isArray(props) || props === null) {
    children.unshift(props);
    props = {};
  }
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.classList.add(...String(value).split(" ").filter(Boolean));
    else if (key === "style") node.style.cssText = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key === "svg") draw(node, value);
    // Not node.onclick: there, a handler that happens to return false cancels the event.
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key in node && key !== "list") node[key] = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false).map((child) => (typeof child === "string" ? print(child) : child)));
  return node;
}

// Pictures of people, kept so that a new expression doesn't have to load them again.
const loaded = new Map();

/** Resolves when some pictures can be shown, or after a second on a slow connection. */
export function ready(...files) {
  const images = files.map((file) => {
    const image = loaded.get(file) || Object.assign(new Image(), { src: file });
    if (!file.includes("/places/")) loaded.set(file, image);
    return image.decode().catch(() => {});
  });
  return Promise.race([Promise.all(images), new Promise((done) => setTimeout(done, 1000))]);
}

/**
 * Put a drawing in a node. It's only ever one of our own. Somebody painted in
 * layers appears all at once, the first time, and not head first.
 */
export function draw(node, svg) {
  node.innerHTML = svg;
  const files = new Set([...node.querySelectorAll("image")].map((image) => image.getAttribute("href")));
  if (files.size < 2 || [...files].every((file) => loaded.get(file)?.complete)) return;
  const appear = node.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: "backwards" });
  appear.pause();
  ready(...files).then(() => appear.play());
}

/** The style sheet's phone, for the few things that it can't do by itself. */
export const phone = matchMedia("(max-width: 640px)");

export const fullScreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" })).catch(() => {});

export const $ = (selector, root = document) => root.querySelector(selector);

/** Typed apostrophes are straight. Printed ones aren't. */
function print(text) {
  return text.replaceAll("'", "’");
}

/**
 * Story text → DOM. `*word*` becomes <em>, and every word gets its own span so
 * that the player can fade them in one after another. Never parsed as HTML.
 */
export function prose(text) {
  const fragment = document.createDocumentFragment();
  let index = 0;
  print(text).split(/(\*[^*]+\*)/).forEach((part) => {
    if (!part) return;
    const emphasised = part.length > 2 && part.startsWith("*") && part.endsWith("*");
    const target = emphasised ? document.createElement("em") : fragment;
    for (const word of (emphasised ? part.slice(1, -1) : part).split(/(\s+)/)) {
      if (!word) continue;
      if (/^\s+$/.test(word)) {
        target.append(" ");
        continue;
      }
      const span = document.createElement("span");
      span.className = "w";
      span.style.setProperty("--i", index++);
      span.textContent = word;
      target.append(span);
    }
    if (emphasised) fragment.append(target);
  });
  return fragment;
}

/** The same markup, without the wrappers. For the log and for titles. */
export const plain = (text) => print(text).replace(/\*([^*]+)\*/g, "$1");

export function rich(text) {
  const fragment = document.createDocumentFragment();
  for (const part of print(text).split(/(\*[^*]+\*)/)) {
    if (/^\*[^*]+\*$/.test(part)) fragment.append(h("em", part.slice(1, -1)));
    else if (part) fragment.append(part);
  }
  return fragment;
}
