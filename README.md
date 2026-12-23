# Set Point

A visual novel for the browser. Seoul, 2058. Your body has stopped making hormones, so a trial has put an implant in your arm that listens to how you live, and makes what it thinks you mean. You've got twelve weeks before it closes and holds you wherever you've got to.

Your choices raise and lower your testosterone and your estrogen. So do your clothes. The levels change your face, your voice, who calls you what, and which shops will let you in.

- **3 starts, 65 scenes, 13 endings, about half an hour a playthrough.** Begin as a man, a woman, or neither. Each ending is a printout, and a blank one gives you a hint.
- **34 things to wear, 4 shops, 9 jobs.** Every ending can be reached in any of them.

It runs on phones, tablets and computers, needs no build step and has no dependencies. Every picture is drawn in code.

The implant and its timetable are made up. If you want to know what hormones would do to you, ask a doctor.

## Run it

You need Python 3.8 or newer.

```bash
python3 server.py          # http://localhost:8000
python3 server.py --lan    # also playable from a phone on the same Wi-Fi
```

The editor is at <http://localhost:8000/editor.html>.

## Controls

| | Keyboard | Touch |
|---|---|---|
| Go on | <kbd>Space</kbd>, <kbd>Enter</kbd> or <kbd>→</kbd> | Tap, or swipe left |
| Go back, even past a choice | <kbd>←</kbd> or <kbd>Backspace</kbd> | Swipe right |
| Choose | <kbd>1</kbd>–<kbd>9</kbd>, or <kbd>↑</kbd> <kbd>↓</kbd> then <kbd>Enter</kbd> | Tap |
| Your body, clothes | <kbd>B</kbd>, <kbd>W</kbd> | Menu |
| Log | <kbd>L</kbd> | Swipe up on the picture |
| Hide the words | <kbd>H</kbd> | Swipe down on the words |
| Auto, skip what you've read | <kbd>A</kbd>, <kbd>F</kbd> | Buttons |
| Saves, people, printouts | <kbd>S</kbd>, <kbd>P</kbd>, <kbd>C</kbd> | Menu |
| Sound, help, menu | <kbd>M</kbd>, <kbd>?</kbd>, <kbd>Esc</kbd> | Menu |

Settings has text size, text speed, reduced motion, and whether choices show their effects before or after you pick them.

## The rules

**The levels.** Both run from 0 to 100, and both start low. Testosterone is *quick*: it moves when you act before you've thought. Estrogen is *long*: it moves when you stay with something. They aren't opposites. Eating, sleeping, telling the truth and letting people in raise both. Hiding lowers both. Neither is the good one, and neither decides what you are. Your brother asks you that, and you tell him.

**Clothes.** Each thing lifts or lowers the levels for as long as it's on, and not a minute longer. You can change whenever you like.

**Doors and zips.** Shops read your levels before they open, clothes and all. Musoe won't have you above E 44. Dahong won't have you above T 44. Zero wants the two within 12 of each other. The Printer doesn't care. Some clothes only do up between certain levels. So getting dressed can be how you get in.

**What stops fitting** comes off at the start of the next chapter. Once you've met Nari, she can let anything out for ₩12,000, and then it always fits.

**Money.** There are two days off between chapters. Each is worth one shift. Stop the pin on the chalk mark three times for a tip, or skip that and take the plain wage. The best-paid jobs want you above a certain level.

## Edit the story

Open the editor and click a scene on the map. The form on the right has everything about it. The Preview tab plays the real game, from that scene, as you type. Clothes, shops and jobs are under **More → People, clothes, chapters**.

Your changes are kept in the browser until you press **Save**, which writes `data/story.json`. On a copy with no `server.py` behind it, such as GitHub Pages, the button downloads the file instead.

| | |
|---|---|
| Save | <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| Undo, redo | <kbd>Ctrl</kbd>+<kbd>Z</kbd>, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> |
| Play the scene in the preview | <kbd>Ctrl</kbd>+<kbd>Enter</kbd> |
| Find a scene or a line | <kbd>/</kbd> |
| Walk the map | Arrow keys |

### Writing a scene

One line is one moment. The reader taps to see the next.

```text
The lift doors open on nine.
@stage you baek:serious
Baek (serious): “Sit down.”
Baek (tired): She looks at the clock.
You (soft): “All right.”
Nine [text]: Hello, Seven
@bg roof
[if start_f] Baek (soft): “You did tell me.”
[if worn.beret] She looks at your hat.
Say it, then. No *or*.
```

| Markup | Meaning |
|---|---|
| `Name (expression): “…”` | Someone speaks. Without quotation marks, it's something they do. |
| `You (expression): “…”` | The reader speaks, and is seen |
| `Name [text]:` and `Name [voice]:` | A message, or a voice note |
| `@stage you:soft nari:amused` | Who's there: `person:expression`. On its own, it clears the stage. `you.gown` puts the reader in a gown for that scene. |
| `@bg place` | Move somewhere else, mid-scene |
| `[if condition]` | Show the line only if the condition holds |
| `*words*` | Emphasis |

A condition is made of these, joined with `&`, `|`, `!` and brackets:

- `start_m`: a flag that a choice has set
- `seen.w10_pier`: the reader has been through that scene
- `level.t >= 46`, `level.t > level.e`, `bond.nari >= 20`: a number, from 0 to 100. Use `sum`, `max` or `min` in place of a name for all of them together.
- `corner.t`, `corner.e`, `corner.both`, `corner.low`, `corner.even`: where the two levels are, taken together. Exactly one of them holds.
- `worn.beret`, `purse >= 50000`: what the reader has on, and what's in the bank

### `data/story.json`

```jsonc
{
  "title": "…", "tagline": "…", "start": "p_rain",
  "characters": [{ "id": "nari", "name": "Nari", "role": "…", "bio": "…" }],
  "extras": ["Aunt"],             // others who speak
  "chapters": [{ "label": "Week Two", "title": "Something Moves", "note": "September" }],
  "meters": { "level": { "t": 20, "e": 20 }, "bond": { "nari": 10 } },
  "wardrobe": {
    "purse": 30000,
    "tailor": { "fee": 12000, "if": "seen.w4_stall" },
    "hair": { "fee": 15000, "if": "seen.w4_hair", "cuts": { "short": "Short" } },
    "shops": [{ "id": "dahong", "name": "Dahong", "sign": "다홍", "place": "…", "color": "#b52f45",
      "about": "…", "door": { "t": [0, 44] }, "shut": "What it says when it won't open" }],
    "items": [{ "id": "party", "slot": "top", "name": "The party dress", "about": "…",
      "shop": "dahong", "price": 96000,           // leave both out if the story gives it
      "lift": { "t": -2, "e": 5 },
      "needs": { "e": [50, 100], "t": [0, 60] },  // or "apart": 12
      "loose": "Said when a level is too low", "tight": "Said when one's too high" }],
    "jobs": [{ "id": "night", "name": "…", "place": "…", "bg": "flat", "pay": 78000, "about": "…",
      "lines": ["How it goes, one for each time"], "effects": { "level": { "e": 1 } },
      "if": "seen.w4_stall", "needs": { "e": [46, 100] }, "no": "Said to those who won't do" }]
  },
  "scenes": {
    "w4_stall": {
      "label": "Week Four", "title": "Alterations", "place": "Gwangjang Market",
      "bg": "stall",              // a drawn place, or use "image": "images/stall.jpg"
      "skip": [{ "if": "seen.w4_wall", "to": "w4_hair" }],
      "enter": [{ "if": "late", "effects": { "bond": { "nari": -4 } }, "set": ["was_late"], "pay": 20000, "gets": ["biker"] }],
      "text": "…",
      "choices": [{
        "text": "“Square ones.”", "next": "w4_hair", "who": "nari", "if": "…",
        "effects": { "level": { "t": 4 } }, "set": ["fit_sharp"],
        "gives": ["sharp"],       // theirs, and straight on. "gets" only puts it in the wardrobe.
        "reply": "…"
      }]
      // or "next": "w4_hair", or "next": [{ "if": "…", "to": "…" }, { "to": "…" }]
      // or "free": 2, "next": "w6_shop" for two days off first
      // or "ending": { "hint": "…", "line": "…", "bg": "pier", "cast": "nine" }
    }
  }
}
```

Slots are `top`, `head`, `face`, `ear` and `neck`. New clothes need a drawing with the same `id`, in `assets/js/art/clothes.js`.

## Check it

```bash
node tools/check.mjs    # broken links, conditions and names; 2,400 playthroughs; contrast; offline files
node --test             # the engine, the clothes and the drawings
```

These need Node 20 or newer. Both run before every deploy, and a failure stops it. The check also fails if there's an ending that nobody reaches from one of the three starts, something that nobody can wear, or a job that nobody can get.

After adding Korean to a sign or a scene, run `python3 tools/fonts.py`: the font has only the syllables that are used.

## Where things are

| | |
|---|---|
| `data/story.json` | The story, the clothes, the shops and the jobs |
| `assets/js/engine.js` | The rules: script, conditions, choices, shopping, saves. No page needed. |
| `assets/js/wardrobe.js` | What clothes do, what fits, which doors open, what a shift pays |
| `assets/js/body.js` | What the two levels do to you: your shape, your voice, the words for it |
| `assets/js/player.js`, `stage.js`, `panel.js`, `closet.js` | The game, its picture, its menus, and the clothes, shops and work pages |
| `assets/js/art/` | The drawings: people, clothes, places, the chart |
| `assets/js/editor/` | The editor |
| `assets/js/check.js` | What the editor and `tools/check.mjs` warn about |
| `sw.js` | Keeps the game for playing offline |
| `server.py` | Serves the files and lets the editor save. Only this computer can save. |

Pushing to `main` publishes the site to GitHub Pages, once Pages is set to deploy from GitHub Actions.

## Credits

The typefaces are Do Hyeon, Hahmlet and Diphylleia, under the [SIL Open Font License](assets/fonts/OFL.txt).
