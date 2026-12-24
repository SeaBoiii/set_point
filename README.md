# Set Point

A visual novel for the browser, with a city to get lost in. Seoul, 2058. Your body has stopped making hormones, so a trial has put an implant under your collarbone that listens to how you live, and makes what it thinks you mean. You've got twelve weeks before it closes and holds you wherever you've got to.

Your choices raise and lower your testosterone and your estrogen. So do your clothes, what you lift, what you watch, and who you're with. The levels change your face, your voice, who calls you what, which shops will let you in, and who can't stop looking at you.

- **3 starts, 19 endings.** Begin as a man, a woman, or neither. Each ending is a printout, and a blank one gives you a hint. The last page says what became of everybody.
- **Choices that don't all wait.** Some are gone in a few seconds. Some only come to you if you say nothing for a while. The risky ones have a needle to stop.
- **A city.** Ten days off, 14 places, and 70 things that might happen when you get there, five of them for two days only. People you've met come back, and remember what you did: the mall, the park, the baths, the gym, a club, a shop for over-nineteens, and home, with the computer.
- **Six people to fall for.** Go out, stay the night, make it official. See as many of them as you like, and marry one.
- **9 shops, 12 jobs, 117 things to buy, win or wear**, many of them in several colours, with 9 haircuts and 8 hair colours.

It runs on phones, tablets and computers, needs no build step and has no dependencies. Everything's painted in watercolour. Garam is put together from layers, so the face, the hair and the clothes all change on their own.

It's for adults. People go to bed together, and the page turns before anything is shown or described.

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
| Your body, clothes, hair | <kbd>B</kbd>, <kbd>W</kbd>, <kbd>I</kbd> | Menu, then the bar at the bottom |
| Bag, people, the list on the fridge | <kbd>G</kbd>, <kbd>P</kbd>, <kbd>T</kbd> | Menu |
| Log | <kbd>L</kbd> | Swipe up on the picture |
| Hide the words | <kbd>H</kbd> | Swipe down on the words |
| Auto, skip what you've read | <kbd>A</kbd>, <kbd>F</kbd> | Buttons |
| Saves, printouts | <kbd>S</kbd>, <kbd>C</kbd> | Menu |
| Sound, help, menu | <kbd>M</kbd>, <kbd>?</kbd>, <kbd>Esc</kbd> | Menu |

The first few times, a tip under the words says what to do next. Each one goes for good once you've done it.

On a phone, the back button goes back a step in the menus, and closes them. *Full screen*, on the title screen and in the settings, puts the browser's own bars away.

Settings has text size, text speed, reduced motion, whether choices are timed, and whether they show their effects before or after you pick them.

## The rules

**The levels.** Both run from 0 to 100, and both start low. Testosterone is *quick*: it moves when you act before you've thought. Estrogen is *long*: it moves when you stay with something. They aren't opposites. Eating, sleeping, telling the truth and letting people in raise both. Hiding lowers both. Neither is the good one, and neither decides what you are. Your brother asks you that, and you tell him. The higher a level already is, the less a choice adds to it. Coming down is always the whole of it.

**Quick and long.** A choice with a line running out along the bottom won't wait: it's something you'd only do without thinking. An empty one that says *Wait…* fills in if you do. Nothing's lost if you'd rather not hurry: turn *Timing* off in the settings, and everything's there from the start.

**Clothes.** Each thing lifts or lowers the levels for as long as it's on, and not a minute longer. You can change whenever you like. In the wardrobe, tap a part of the body to see what you've got for it: head, face, lips, ears, a coat, clothes, neck and underneath. On a phone, that opens a page of its own, with an arrow back to all of Garam. Colours are free once a thing's yours, and don't move the levels.

**Doors and zips.** Shops read your levels before they open, clothes and all. Musoe won't have you above E 44. Dahong won't have you above T 44. Zero wants the two within 12 of each other. The Printer and Ssok, the underwear shop, don't care. Some clothes only do up between certain levels. So getting dressed can be how you get in.

**What stops fitting** comes off at the start of the next chapter. Once you've met Nari, she can let anything out for ₩12,000, and then it always fits.

**Hair.** Nine cuts and eight colours. The first cut and the first colour are free, any time, on the Hair page. After that it's ₩15,000 at the Mall. Hair doesn't move the levels.

**Days off.** Five times, there are two days off. Each has a daytime, an evening and a night, and going anywhere uses one up. Something might happen when you arrive. After that you can do one big thing (a shift, a workout, a long video) and as many small ones as you like. Some choices might not come off: they say how likely it is, and which level helps. A needle goes across, and it's yours if you stop it in the coloured part.

**What's on, and who's back.** Each pair of days off has something on that won't be there next time. A place says so, and it says when there's somebody there whom you've met before.

**Saem asks.** The implant would like three things from you each time, and never two of the same sort. Each pays ₩8,000, and all three pay ₩20,000 more. Tap one to see where. It writes down everything that you do for it, and Dr Baek reads it.

**The gym.** Weights and the punchbag are quick, so they raise T. Yoga and stretching are long, so they raise E. Rowing raises both. Walking on the machine while you look at your phone lowers both.

**The computer** is at home. Looking things up is free. Watching something takes the rest of the evening, and moves the levels. What you order comes overnight.

**The bag.** Food, drink and most of what Nineteen sells lift the levels until bedtime. Many things can be given away instead, to somebody who'd like them.

**Money** comes from shifts, and from the list on the fridge. Stop the pin on the chalk mark three times for a tip, or skip that and take the plain wage. The best-paid jobs want you above a certain level.

**Romance.** Talking, going out and presents earn hearts, up to 100. It takes 8 to ask somebody out, 25 for a night, 60 to make it official and 85 to marry, with rings. Two things make it go faster:

| | Likes | Way round |
|---|---|---|
| Nari | T of 55 or more | Leads. Let her. |
| Yul | E of 55 or more | Leads. Let him. |
| Taeo | E of 55 or more | Follows. Go first. |
| Dori | T of 55 or more | Follows. Go first. |
| Bada | T and E within 12 | Takes turns. So swap. |
| Minseo | Both at 45 or more | Takes turns. So swap. |

You have to be somebody's type for the first night, and to make it official. After that they've stopped looking.

**The end.** At noon on the last day it closes, unless you'd rather that it didn't. If there's somebody you'd like to have waiting downstairs, say so. If there are several, so be it. Your clothes can come along to the next story, if you like.

## Edit the story

Open the editor and click a scene on the map. The form on the right has everything about it. The Preview tab plays the real game, from that scene, as you type. The people, the clothes, the shops, the city and the romance are under **More → People, clothes, the city**.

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
| `@stage you:soft nari:amused` | Who's there: `person:expression`. On its own, it clears the stage. `you.gown` puts the reader in a gown for that scene, and `nari.best` puts her in her wedding clothes. |
| `@bg place` | Move somewhere else, mid-scene. A painting that already has people in it, such as `@bg date_nari` or `@bg end_haneul`, is shown with nobody in front of it. |
| `[if condition]` | Show the line only if the condition holds |
| `@log 5` | The last five things that Saem wrote down |
| `*words*` | Emphasis |

A condition is made of these, joined with `&`, `|`, `!` and brackets:

- `start_m`: a flag that a choice has set
- `seen.w10_pier`: the reader has been through that scene
- `level.t >= 46`, `level.t > level.e`, `bond.nari >= 20`: a number, from 0 to 100. Use `sum`, `max` or `min` in place of a name for all of them together.
- `relief >= 3`, `count.ally >= 2`: how much of what Saem asks for has been done, and how many flags begin with `ally_`
- `corner.t`, `corner.e`, `corner.both`, `corner.low`, `corner.even`: where the two levels are, taken together. Exactly one of them holds.
- `worn.beret`, `owned.candle`, `purse >= 50000`: what the reader has on, in the bag, and in the bank
- `lead.t >= 15`: how far one level is above the other
- `been.park`, `did.dance >= 2`, `from.musoe`, `met >= 10`, `ticks >= 5`, `part.n`: where they've been, what they've done, where they've shopped, strangers met, the list, and the time of day
- `heart.nari >= 25`, `with.nari >= 4`, `partners >= 2`, `married`: how it's going. `with` is 1 for been out, 2 for a night, 3 for more, 4 for official, 5 for married.

### `data/story.json`

```jsonc
{
  "title": "…", "tagline": "…", "start": "p_rain",
  "characters": [{ "id": "nari", "name": "Nari", "role": "…", "bio": "…" }],
  "extras": ["Aunt"],             // others who speak
  "chapters": [{ "label": "Week Two", "title": "Something Moves", "note": "September" }],
  "meters": { "level": { "t": 20, "e": 20 }, "bond": { "nari": 10 }, "heart": { "nari": 0 } },
  "wardrobe": {
    "purse": 30000,
    "tailor": { "fee": 12000, "if": "seen.w4_stall" },
    "hair": { "fee": 15000, "at": "mall", "cuts": { "short": "Short" }, "dyes": { "own": "Your own" } },
    "shops": [{ "id": "dahong", "at": "seongsu", "name": "Dahong", "sign": "다홍", "place": "…", "color": "#b52f45",
      "about": "…", "door": { "t": [0, 44] }, "shut": "What it says when it won't open" }],
    "items": [{ "id": "party", "slot": "top", "name": "The party dress", "about": "…",
      "shop": "dahong", "price": 96000,           // leave both out if the story gives it
      "lift": { "t": -2, "e": 5 },
      "color": "#c5503f", "hues": ["navy", "plum"], // its own colour, and the others it comes in
      "needs": { "e": [50, 100], "t": [0, 60] },  // or "apart": 12
      "loose": "Said when a level is too low", "tight": "Said when one's too high" },
      { "id": "candle", "slot": "bag", "…": "…",
        "use": { "lift": { "e": 3 }, "line": "What happens" },
        "gift": { "nari": { "bond": 2, "line": "What she does" } } }],
    "jobs": [{ "id": "night", "at": "clinic", "when": "n", "name": "…", "place": "…", "bg": "flat", "pay": 78000, "about": "…",
      "lines": ["How it goes, one for each time"], "effects": { "level": { "e": 1 } },
      "if": "seen.w4_stall", "needs": { "e": [46, 100] }, "no": "Said to those who won't do" }]
  },
  "scenes": {
    "w4_stall": {
      "label": "Week Four", "title": "Alterations", "place": "Gwangjang Market",
      "bg": "stall",              // a painted place, or use "image": "images/stall.jpg"
      "skip": [{ "if": "seen.w4_wall", "to": "w4_hair" }],
      "enter": [{ "if": "late", "effects": { "bond": { "nari": -4 } }, "set": ["was_late"], "pay": 20000, "gets": ["biker"] }],
      "text": "…",
      "choices": [{
        "text": "“Square ones.”", "next": "w4_hair", "who": "nari", "if": "…",
        "effects": { "level": { "t": 4 } }, "set": ["fit_sharp"],
        "gives": ["sharp"],       // theirs, and straight on. "gets" only puts it in the wardrobe.
        "reply": "…",
        "needs": { "t": [50, 100] }, "cost": 10000,   // or it's there, but out of reach
        "odds": "t", "miss": { "reply": "…" },        // it might not come off. T helps.
        "opens": "hair",                              // and then a page of the menu
        "pace": "quick",                              // it's gone in a few seconds. "long" only comes to somebody who waits.
        "last": true                                  // always at the bottom
      }],
      "ordered": true             // choices as they're written. Otherwise they're shuffled, the same way every time.
      // or "next": "w4_hair", or "next": [{ "if": "…", "to": "…" }, { "to": "…" }]
      // or "free": 2, "next": "w6_shop" for two days off first
      // or "ending": { "hint": "…", "line": "…", "bg": "pier", "cast": "nine" }
    },
    "hd_busk": { "at": "hongdae", "when": "en", "if": "…", "often": 2, "…": "…" },   // it might happen there
    "z_swan": { "at": "park", "back": { "after": ["p_swan"], "name": "A swan you know" }, "…": "…" },   // it will, on a later day off
    "ev_fire": { "at": "park", "event": { "on": ["d_nine"], "name": "The fireworks", "note": "…" }, "…": "…" }   // it's on, for these days only
  },
  "city": {
    "places": [{ "id": "mall", "name": "The Mall", "area": "…", "for": "Clothes and haircuts", "pin": [590, 120], "bg": "mall", "open": "den",
      "who": [{ "who": "nari", "when": "de" }], "about": "…", "quiet": ["When nothing happens"] }],
    "acts": [{ "id": "yoga", "at": "gym", "name": "…", "cost": 5000, "game": "beat",
      "grades": [{ "at": 0, "lines": ["…"], "effects": { "level": { "e": 1 } } }] }],
    "list": [{ "id": "claw", "text": "Beat the claw.", "if": "claw_won", "pay": 15000 }],
    // what Saem asks for: never two of a kind. "done" counts from the start of the days off.
    "wants": [{ "id": "run", "kind": "quick", "text": "Run till you can't.", "log": "Ran till it couldn't.", "done": "did.run", "at": "park" }]
  },
  "romance": {
    "needs": { "date": 8, "night": 25, "steady": 45, "official": 60, "marry": 85 },
    "people": [{ "who": "nari", "way": "leads", "type": "level.t >= 55", "talk": { "lead": ["…"], "follow": ["…"], "talk": ["…"] },
      "dates": [{ "id": "buttons", "at": "mall", "cost": 4000, "scene": "r_nari_date", "lines": ["…"] }],
      "nights": ["…"], "scenes": { "night": "…", "official": "…", "marry": "…" } }]
  },
  // the last page: the first line that's true of each. Somebody without a portrait has a "bg".
  "after": [{ "who": "mum", "name": "Mum", "if": "…", "lines": [{ "if": "mum_story", "text": "…" }, { "text": "…" }] }]
}
```

`d`, `e` and `n` are the day, the evening and the night. Slots are `top`, `over`, `head`, `face`, `lips`, `ear`, `neck`, `under` and `bag`. What's `under` or in the bag is only ever shown as a box, a bag or a bottle. New clothes need a painting with the same `id`: `tools/art/garam.py` cuts it out and says where it goes. Other colours are made by `tools/art/hues.py`.

## Check it

```bash
node tools/check.mjs    # broken links, conditions and names; 2,400 playthroughs, shared between the processor's cores; contrast; missing paintings; offline files
node --test             # the engine, the city, the romance, the clothes and the pictures
```

These need Node 20 or newer. Both run before every deploy, and a failure stops it. The check also fails if there's an ending that nobody reaches from one of the three starts, something that nobody can wear, a job that nobody can get, or somebody that nobody marries.

After adding Korean to a sign or a scene, run `python3 tools/fonts.py`: the font has only the syllables that are used.

## Where things are

| | |
|---|---|
| `data/story.json` | The story, the city, the people, the clothes, the shops and the jobs |
| `assets/js/engine.js` | The rules: script, conditions, choices, shopping, saves. No page needed. |
| `assets/js/wardrobe.js` | What clothes do, what fits, which doors open, what a shift pays |
| `assets/js/city.js`, `romance.js` | Where there is to go and what might happen; who likes what, and how far it's got |
| `assets/js/conditions.js` | The small language that conditions are written in |
| `assets/js/body.js` | What the two levels do to you: your shape, your voice, the words for it |
| `assets/js/player.js`, `stage.js`, `panel.js` | The game, its picture, and its menus |
| `assets/js/moment.js` | The choices that don't wait, the ones that take a while, and the needle |
| `assets/js/outing.js`, `closet.js`, `hearts.js`, `games.js` | The map and the places; clothes, hair, bag, shops and the computer; the people; the small games |
| `assets/js/art/` | The people, the clothes, the signs and the chart. `scenery.js` lists the places, and `layers.js` says where Garam's layers go. |
| `assets/art/people/`, `assets/art/garam/` | The people, and the layers that Garam is made of |
| `assets/art/places/` | The paintings of the places and the map, with a small copy of each in `small/` |
| `assets/art/wash.webp` | The painted edge between a picture and the page |
| `assets/css/` | `base.css` has the colours, shadows and type that everything shares. `player.css` is the story, the menus and the wardrobe. `city.css` is days off. |
| `tools/art/` | How the paintings were made: the prompts, and the scripts that prepare them |
| `assets/js/editor/` | The editor |
| `assets/js/check.js` | What the editor and `tools/check.mjs` warn about |
| `sw.js` | Keeps the game for playing offline |
| `server.py` | Serves the files and lets the editor save. Only this computer can save. |

Pushing to `main` publishes the site to GitHub Pages, once Pages is set to deploy from GitHub Actions.

## Credits

The typefaces are Do Hyeon, Hahmlet and Diphylleia, under the [SIL Open Font License](assets/fonts/OFL.txt).
