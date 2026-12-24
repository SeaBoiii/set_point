# Set Point

A visual novel: static site, vanilla ES modules, no build step, no dependencies. README.md has the rules of the game, the story format, the controls and the file map.

## Working on it

- `python3 server.py` serves the game at :8000 and the editor at :8000/editor.html.
- Run `node tools/check.mjs` and `node --test` before committing. Both also gate the deploy.
- `data/story.json` is the only source of the story, the city, the romance, the clothes, the shops and the jobs. Edit it with the editor, or directly.
- Pushing to `main` publishes to GitHub Pages. Work on a branch.
- `engine.js`, `conditions.js`, `check.js`, `body.js`, `city.js`, `romance.js`, `wardrobe.js` and `art/` must stay free of the DOM: Node runs them too.
- Add any new file the player loads to `FILES` in `sw.js`, or offline play breaks. Bump `CACHE` there when you change one.
- New Korean text needs `python3 tools/fonts.py`.

## Choices already made

- The owner chose the implant, the three starts (male, female, androgynous), future Korea, and clothes that work like equipment: buffs, money from work, and shops and clothes that turn you away for being too far one way.
- The owner asked for a game: a city to walk round with random encounters (mall, park, club, sex shop), a computer at home to look things up, watch and buy, and a gym where the exercise decides which level goes up.
- The owner asked for a handsome him and a beautiful her. Garam's face comes from both levels, so the change is gradual: `lookOf()` in `portraits.js` goes through e, soft, even, firm, t and beard, with both and low to the sides. Keep it that way.
- The owner asked for romance that depends on the levels: people who lead, follow or take turns; hearts to earn; one night, more than one, official, marriage. Many partners, one spouse. Everyone's told or can work it out, and nobody's punished for it.
- The owner asked for haircuts the reader can pick: nine cuts and eight colours, offered in the prologue, free the first time.
- The owner chose painted art in a realistic watercolour style, to replace the drawings made in code. They approved 95 pictures, with as many as possible combined on one sheet, and it took 94. Later they asked for 25 more (13 endings, 6 dates and 6 people in their wedding clothes) and for more clothes, which took 11 sheets. A twelfth, with a silver puffer and a chalk-stripe jacket, was blocked twice by the image generator's own safety review, so it was left out. Then one each for the six newer endings, which took seven.
- The owner found the old map unprofessional, and couldn't tell the places apart. So going out is a page of pictures, each with its name, what it's for (`for`), who's there and whether it's open. Don't go back to pins on a map.
- The owner didn't want tabs in the wardrobe on a phone, and wanted the menu to stay at the bottom, as it does in the story. So the wardrobe is Garam with a button for each part of the body down both sides, and the menu is a bar along the bottom on every size.
- The owner plays on an Android phone, in Chrome, where the browser's bars leave the game about 360 × 596. They found it awkward when it had only been tried on taller screens. So try every page at 360 × 596 first, then at 320 × 500, and then at the rest. On a phone (`max-width: 640px`):
  - The wardrobe is two steps: Garam with the ten buttons, then the pictures for one part (`picking` in `closet.js`), with the colours beside Garam. The phone's back button goes back a step.
  - What's picked is described at the bottom, by the thumb, and nothing moves when it's tapped. A price or an effect is on the picture.
  - Out and about, the band's kept small, and a place that's been picked has one big button. In a place, *Leave* is always in sight.
  - When there's a choice, the band gives up its heading, so that whoever's asking can be seen.
  - `:hover` goes inside `@media (hover: hover)`, or it sticks after a tap.
- The owner asked for a shop with lingerie in it. It's Ssok, on the third floor of the Mall. It has no door, so it lets in anybody. Its stock is painted folded, in tissue or in a box, and never on anybody.
- T is *quick* and E is *long*: that's how a choice is scored. Acting before thinking raises T. Staying with something raises E. Eating, sleeping, telling the truth and letting people in raise both. Hiding, avoiding and numbing lower both. Never score a choice by whether it's manly or girly. Only the shops think like that, and the joke's on them.
- No level is the good one, and no ending is the bad one. The levels never decide what Garam is: the word that they give Haneul does. Narration never calls Garam *he* or *she*.
- Nights together happen off the page. The scene moves to a room with nobody on the stage, and one line says how it was. Nothing sexual is painted or described. What Nineteen sells is only ever a box, a bag or a bottle. `under` things are never shown on anybody: they're a picture in a frame, folded.
- Everyone who can be loved is over 25. They're each written to want it, and to say so.
- Changes to the body are honest and plain, and never sexual. Everyone's an adult. The body page tells readers to ask a doctor.
- Clothes count only while they're on. `state.base` is the body, `state.meters.level` is the body and the clothes, and everything that asks about a level gets the second.
- Clothes come off by themselves only when the chapter changes, and the reader is told.
- Back rereads. It undoes shopping and dressing only when it leaves the scene that they were done in.
- The owner asked for better gameplay, a stronger story with better endings, and more fun. So:
  - A choice can have a `pace`. A quick one goes in a few seconds, and only ever raises T. A long one comes to somebody who waits, and raises E. Never put a time on every way out of a scene, and never make a timed one the only way to something. *Timing* in the settings turns it off.
  - A level goes up less, the higher it is: `answer()` in `engine.js`. Without it, anybody who went out was at 100 by week four, and nothing that they picked after that counted.
  - Saem asks for three things each time there are days off (`city.wants`), and writes down what it got.
  - Something's on in every pair of days off (`event`). Strangers come back (`back`), never on the same days off, and what they say depends on what the reader did.
  - The trial's other people are a thread through the whole story: Two, Four, Five with his boy Siwoo, and Eleven. Helping one sets `ally_…`, and two of them open *Mid-River*.
  - Each of the six can be rung in week eight and be waiting at the end, and so can all of them.
  - Everything that the story sets up is paid off on the last page (`after`). A new flag that matters should have a line there.
- Saves are replayed from their list of choices. So never reorder or take away choices in a scene: add new ones at the end. `lineUp()` decides the order that they're shown in.
- Hair is hair. It doesn't move the levels. Nor does the colour of anything.
- An outing is one of six in two days off. Each visit has one big thing and any number of small ones. A place says something when nothing happens.
- Bada, Dori and Minseo are written without pronouns, on purpose.
- Every character, shop and company is fictional. The places in Seoul are real.

## The writing

Second person, present tense, dry and warm. Short lines: each is one tap. British spelling, but *estrogen*. A joke, then the thing itself. The calendar is real for 2058: the implant goes in on Monday 26 August, Chuseok is Wednesday 2 October, and it closes at noon on Monday 18 November.

## The painted art

- `assets/art/places/<id>.webp` is 1536 x 1024, with a small copy in `small/`. `scenery.js` lists the places, their inks, and the point to keep in frame. `node tools/check.mjs` fails if one is missing or isn't in `sw.js`.
- Paintings come with blank signs. `tools/art/places.py` letters them in Korean, so it needs the painting as it was made.
- `MOMENTS` in `scenery.js` are pictures with people already in them: a date with each of the six, and the endings. Nobody's put in front of those (`peopled`), and they come back by themselves at the next `@bg` of a place. Garam is seen from behind, under a hood or as a pair of hands, so that each one suits any body, hair and clothes. Keep that if there are more.
- The painted map's only shown in small pieces, with a pin in the middle, to say where a place is (`pin`). Keep its geography if it's painted again.
- `tools/art/sheets/` has the approved cast, in two halves, and Garam's looks. Attach them, so that everything comes from one hand. The drawings that came before are in git at `f3ef84f`.
- The owner has pictures made with Codex CLI, on their ChatGPT plan. Ask before starting. `npm i @openai/codex` in a temporary folder, then `codex login --device-auth`: the owner enters the code, which lasts 15 minutes. Never commit `~/.codex/auth.json`, and run `codex logout` at the end.
- `tools/art/make.sh <prompt> <out.png> <pictures to attach>` paints one, with the prompts in `tools/art/prompts.md`. It takes about a minute, and four can run at once. Commit as you go.
- `assets/art/people/<id>.webp` is somebody cut out, and `<id>-faces.webp` holds their expressions, to lay over it. `tools/art/people.py` makes both from the paintings in `tools/art/sheets/people/`, and prints the numbers for `PAINTED` in `portraits.js`. `people.py best` makes `<id>-best.webp`, the clothes that they get married in, from `tools/art/sheets/best/`. All the portraits have heads of the same size: keep that framing.
- Garam comes in layers, in `assets/art/garam/`: a head with a neck, a face, lips for the lipstick, a body in one outfit, something round the neck, a coat, hair, and the rest. `tools/art/garam.py` makes them all from `tools/art/sheets/garam/`, and writes `assets/js/art/layers.js`, which says where each one goes. Don't edit that by hand. Copy the sheets to a folder as `.png` first. Then run `tools/art/hues.py`, which makes everything that's a different colour of the same painting.
- `river` is the picture of the ending `end_river`: the platform of `end_low`, from the same spot, in the first snow. The lights on the collars were recoloured by hand to persimmon and celadon, and taken off Dr Baek, who hasn't got an implant.
- `end_all` shows arms and no faces, because who's at that table depends on the reader.
- To add an outfit, attach `garam.png` and ask for the same person in the same pose. To add a haircut or a hat, attach a guide from `garam.py guides`. Then give it a place in `OUTFITS`, `COATS`, `CUTS`, `PIECES` or `THINGS`, and in `sw.js`. `garam.py <folder> tops:linen,roll` makes only those. A coat is painted open over plain green, so that what's under it shows, and has an outline that the clothes have to stay inside. If the image generator blocks a picture, `make.sh` prints what it said. Don't keep trying: paint something else. Haircuts come out big and low, so `FIT` pulls them in, and `WORN` says where hats, glasses and earrings go.
- Hair dyes are recoloured by the script, from `DYES` in `clothes.js`, and clothes and lipsticks from `HUES` and `LIPS`. An item's `hues` says which it comes in. Persimmon and celadon aren't among them. The number on the cap and the T-shirt, the writing on the crown and the labels on the cans are drawn over in `portraits.js`, because the paintings come blank.
- Keep the words true to the pictures: the wardrobe says what things look like.
- Everyone's fictional. Never ask an image model for a real person's likeness, or for anything sexual.

## The look

Realistic watercolour, on paper, for everything but the interface. Persimmon (`#ff7d45`) is always T, and celadon (`#6fd9ba`) is always E, everywhere: tubes, chart, chips, the title. Don't use either for anything else that could be read as a level. Hearts are rose, and money is gold. Do Hyeon for names and buttons, Hahmlet for reading, Diphylleia for emphasis.

The owner asked for a more polished interface, with better visuals, that's easy to use. So:

- A picture runs out into the page along a painted edge. It's `assets/art/wash.webp`, made by `tools/art/wash.py`. It's a mask, filled with the page's own colour, so one does for day and night. `--edge` is how tall it is.
- Anything that can be picked is a card. The colours are in `base.css`, and they're all worked out from the place's four inks: `--card`, `--soft` (quiet text on a card), `--tint` (a bit of the accent), `--lift` and `--high` (shadows), and `--round` (corners). Use those, and it works at night too.
- One filled button to a screen: the thing that most people want next. The rest are quiet. An icon always has a word with it.
- Somebody new gets a tip, one at a time, under what they're reading: `TIPS` in `player.js`. Each goes for good once they've done it a time or two. It never covers anything, and gives way to a long list of choices.
- When the words need more room, the people step back so that their faces stay in view: `cover()` in `stage.js`.
- Somebody's card on *People* says what comes next, and what it takes.
- A portrait appears once all its layers have loaded: `draw()` in `dom.js`.
