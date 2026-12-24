# Garam is put together from layers, all in the space of garam.png, 1024 x 1536.
#
#   python3 tools/art/garam.py guides <folder>    makes the pictures to attach, from garam.png and bare.png
#   python3 tools/art/garam.py <folder> [part ...]  makes assets/art/garam/ from all of the paintings, and
#                                                 assets/js/art/layers.js, which says where everything goes.
#                                                 A part is looks, tops, overs, hair, pieces or
#                                                 things, or just a few of them: tops:linen,roll
#
# The layers, from the back: a head, which has a neck; a face; a body in one outfit,
# with a hole where the neck goes; something round the neck; a coat, worn open; hair; anything else.
# Needs numpy, scipy, Pillow and opencv-python-headless.
import json
import re
import sys
from multiprocessing import Pool
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, label
import people

ROOT = Path(__file__).parents[2]
OUT = ROOT / "assets/art/garam"

GREEN = (0, 255, 0)
LOOKS = ["low", "even", "t", "e", "both", "beard"]  # as they are in bare.png, three to a row
MIDDLE = 509.5  # between the eyes

# From a 512 x 512 cell of bare.png to garam.png: scale, across, down.
BARE = (1.11, MIDDLE - 263.5 * 1.11, 18)
# From garam.png to one cell of a sheet: the size of the cell, scale, across, down.
CELLS = {
    "faces": (384, 512, 1, 192 - MIDDLE, 0),
    "wigs_1": (512, 512, .8, 256 - MIDDLE * .8, 12),
    "wigs_2": (512, 1024, .8, 256 - MIDDLE * .8, 12),
    "tops": (768, 1024, .75, 0, 0),
    "pieces_1": (512, 512, .8, 256 - MIDDLE * .8, 70),
    "pieces_2": (384, 512, .95, 192 - MIDDLE * .95, 20),
    "pieces_3": (512, 512, .75, 256 - MIDDLE * .75, -255),
}
CELLS.update(pieces_4=CELLS["pieces_1"], pieces_5=CELLS["pieces_2"], pieces_6=CELLS["pieces_3"])


def cell(image, name):
    """One cell of a sheet, from a picture in the space of garam.png."""
    wide, tall, scale, x, y = CELLS[name]
    return cv2.warpAffine(image, np.float32([[scale, 0, x], [0, scale, y]]), (wide, tall), flags=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC, borderValue=GREEN)


def head(bare, at):
    """One head of bare.png, in the space of garam.png."""
    scale, x, y = BARE
    part = bare[at // 3 * 512:][:512, at % 3 * 512:][:, :512]
    return cv2.warpAffine(part, np.float32([[scale, 0, x], [0, scale, y]]), (1024, 1536), flags=cv2.INTER_CUBIC, borderValue=GREEN)


def grid(cells, across):
    return np.vstack([np.hstack(cells[at:at + across]) for at in range(0, len(cells), across)])


def guides(folder):
    garam, bare = cv2.imread(f"{folder}/garam.png"), cv2.imread(f"{folder}/bare.png")
    heads = {look: cell(head(bare, at), "faces") for at, look in enumerate(LOOKS)}
    for look, picture in heads.items():
        cv2.imwrite(f"{folder}/{look}-grid.png", grid([picture] * 8, 4))
    cv2.imwrite(f"{folder}/more-grid.png", grid([heads[look] for look in ("even", "t", "e", "both")] * 2, 4))
    for name, (wide, tall, *_) in list(CELLS.items())[1:-3]:
        across = 1536 // wide
        cv2.imwrite(f"{folder}/{name}-grid.png", grid([cell(garam, name)] * (across * 1024 // tall), across))


# ------------------------------------------------------------------ building

# Half way between two of the painted looks, so that the face changes by degrees.
BETWEEN = {"soft": ("e", "even"), "firm": ("even", "t")}
MORE = [(look, mood) for mood in ("tired", "away") for look in ("even", "t", "e", "both")]
SEAM = (416, 452)  # the neck passes from the head to the body between these
SHOWN = 1280
OUTFITS = ["gown", "sharp", "drape", "split", "hide", "stripes", "rugby", "knit", "welder", "black", "bow", "collar", "party", "shell", "vest", "biker",
           "durumagi", "slip", "dungarees", "track", "linen", "meadow", "roll", "evening", "smith", "cable"]
COATS = ["camel", "denim", "oatmeal", "fluff"]
CUTS = {"wigs_1": ["short", "crop", "block", "curls", "bob", "mid"], "wigs_2": ["tail", "long", "straight"]}
PIECES = {
    "pieces_1": [["cap"], ["beanie"], ["beret"], ["froghat"], ["sheep"], ["crown"]],
    "pieces_2": [["ribbon"], ["flower"], ["headband"], ["frames"], ["shades"], ["gems", "cuff"], ["plaster", "drops"], ["tassels"]],
    "pieces_3": [["scarf"], ["chain"], ["tie"], ["pearls"], ["phones"], []],
    "pieces_4": [["bucket"], ["gat"], ["bandana"], ["cat"], ["muffs"], ["straw"]],
    "pieces_5": [["round"], ["hearts"], ["catseye"], ["mask"], ["hoops"], ["bolts"], ["clips"], ["moth"]],
    "pieces_6": [["choker"], ["bowtie"], ["foulard"], ["beads"], ["locket"], ["jabot"]],
}
THINGS = {
    "things_1": ["silk", "harness", "matching", "reds", "banana", "coffee", "tea", "kimbap", "shake", "umbrellas", "thunder", "candle", "feather", "cuffs", "dice", "chocolate"],
    "things_2": ["book", "frog", "ring", "cabbage", "cup", "blanket", "horn", "puzzle", "rings"],
    "things_3": ["lace", "vests", "ducks", "trunks", "ivory", "corset", "stockings", "squash", "bralette", "sports", "pyjamas", "garters", "duet", "velvet", "lavender", "parcel"],
}
folder = Path(sys.argv[1] if sys.argv[1] != "guides" else sys.argv[2])


def read(name):
    return cv2.imread(str(folder / f"{name}.png"))


def shift(image, move, size=(1024, 1536), fill=GREEN):
    return cv2.warpAffine(image, np.float32(move), size, flags=cv2.INTER_CUBIC, borderValue=fill)


def back(image, name, at):
    """One cell of a sheet, back in the space of garam.png."""
    wide, tall, scale, x, y = CELLS[name]
    image = cv2.resize(image, (1536, 1024), interpolation=cv2.INTER_AREA)
    across = 1536 // wide
    part = image[at // across * tall:][:tall, at % across * wide:][:, :wide]
    return shift(part, [[1 / scale, 0, -x / scale], [0, 1 / scale, -y / scale]])


def save(picture, name, quality=84):
    """Trim a cut-out to what's there, save it, and say where it goes."""
    rows, columns = np.where(picture[:SHOWN, :, 3] > 6)
    x, y, r, b = int(columns.min()), int(rows.min()), int(columns.max()) + 1, int(rows.max()) + 1
    Image.fromarray(picture[y:b, x:r], "RGBA").save(OUT / f"{name}.webp", quality=quality, method=6)
    return [x, y, r - x, b - y]


def skin_like(picture):
    """Skin, by colour, in an RGBA picture."""
    lab = cv2.cvtColor(cv2.GaussianBlur(picture[..., :3], (0, 0), 1.5), cv2.COLOR_RGB2LAB).astype(int)
    return (lab[..., 0] > 95) & (lab[..., 1] > 134) & (lab[..., 1] < 160) & (lab[..., 2] > 136) & (lab[..., 2] < 172)


SHADOW = np.float32([74, 34, 40])


def shaded(picture, on, down=(4, 13), soft=9, strong=.66):
    """The shadow that something throws, painted in underneath it, on whatever `on` covers.
    The light comes from the upper left."""
    alpha = picture[..., 3].astype(np.float32) / 255
    far = people.blur(shift(alpha, [[1, 0, down[0]], [0, 1, down[1]]], alpha.shape[::-1], 0), soft)
    near = people.blur(shift(alpha, [[1, 0, 1], [0, 1, down[1] / 4]], alpha.shape[::-1], 0), 2.5)
    under = (strong * (1 - (1 - .85 * far) * (1 - .5 * near)) * on * (1 - alpha))[..., None]
    done = alpha[..., None] + under
    colour = (picture[..., :3] * alpha[..., None] + SHADOW * under) / np.maximum(done, .004)
    return np.dstack([colour, done * 255]).clip(0, 255).round().astype(np.uint8)


def skin_mask():
    """Where every one of the heads is, neck and all."""
    bare = cv2.resize(read("bare"), (1536, 1024))
    every = np.min([people.cut(head(bare, at), False)[..., 3] for at in range(len(LOOKS))], axis=0)
    every[SEAM[1]:] = 0
    return people.blur(cv2.erode(every, np.ones((5, 5))).astype(np.float32) / 255, 1.5)


def body_mask():
    body = people.cut(read("garam"), False)[..., 3]
    body[:SEAM[0]] = 0
    return people.blur(cv2.erode(body, np.ones((25, 25))).astype(np.float32) / 255, 4)


def clean_edge(picture, deep=6):
    """Give the last few pixels before the edge the colour of the ones inside them."""
    inside = cv2.erode((picture[..., 3] > 200).astype(np.uint8), np.ones((3, 3)), iterations=deep // 2)
    where = distance_transform_edt(inside == 0, return_distances=False, return_indices=True)
    near = cv2.GaussianBlur(picture[..., :3][where[0], where[1]], (0, 0), 1.5)
    # Not the earring, which is all edge.
    thick = cv2.morphologyEx((picture[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    mix = people.blur((1 - inside.astype(np.float32)) * thick, 1.2)[..., None]
    picture[..., :3] = picture[..., :3] * (1 - mix) + near * mix * np.float32([.94, .9, .92])
    return picture


def lined_up(sheet, at, name):
    """One half of a sheet of clothes, moved until the head lies on the one in garam.png."""
    picture, head_only = back(sheet, "tops", at), read("garam")[:400]
    sift = cv2.SIFT_create(4000)
    (ka, da), (kb, db) = (sift.detectAndCompute(people.grey(each), None) for each in (picture[:400], head_only))
    good = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < .8 * n.distance]
    a, b = np.float32([ka[m.queryIdx].pt for m in good]), np.float32([kb[m.trainIdx].pt for m in good])
    move, used = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=3)
    print(f"  {name}: {int(used.sum())}/{len(good)}, scale {np.hypot(*move[:, 0]):.3f}, {move[0, 2]:.0f} {move[1, 2]:.0f}")
    return people.cut(shift(picture, move), False)


def cloth_of(picture, down=500):
    """What's cloth: not the head, nor any skin joined to the neck."""
    rows, columns = np.mgrid[:1536, :1024]
    skin = skin_like(picture) & (np.abs(columns - MIDDLE) < 130) & (rows < down)
    neck, _ = label(cv2.erode(skin.astype(np.uint8), np.ones((3, 3))))
    neck = cv2.dilate((neck == neck[410, int(MIDDLE)]).astype(np.uint8) if neck[410, int(MIDDLE)] else skin.astype(np.uint8), np.ones((7, 7)))
    cloth = ((picture[..., 3] > 128) & (neck == 0) & (rows > 372)).astype(np.uint8)
    # No slivers of the edge of the neck: they're too thin to be a collar.
    thick = cv2.morphologyEx(cloth, cv2.MORPH_OPEN, np.ones((5, 17)))
    cloth &= cv2.dilate(thick, np.ones((3, 7)))
    parts, labels, stats, _ = cv2.connectedComponentsWithStats(cloth)
    return np.isin(labels, [i for i in range(1, parts) if stats[i][4] > 1500]).astype(np.uint8)


def coat_of(picture):
    """What's coat, and not neck. Some coats are nearly the colour of skin, so go by where the
    neck is in garam.png, and then by whether each pixel is more like the neck or the lapels."""
    known = people.cut(read("garam"), False)
    rows, columns = np.mgrid[:1536, :1024]
    neck = (skin_like(known) & (known[..., 3] > 128) & (np.abs(columns - MIDDLE) < 130) & (rows < 520)).astype(np.uint8)
    neck = cv2.dilate(neck, np.ones((15, 15))) > 0
    seen = cv2.cvtColor(cv2.GaussianBlur(picture[..., :3], (0, 0), 1.5), cv2.COLOR_RGB2LAB).astype(np.float32)
    there = picture[..., 3] > 200
    # Light and dark don't count for much, because there's a shadow under the chin.
    like = lambda where: np.linalg.norm((seen - np.median(seen[where & there], axis=0)) * [.35, 1, 1], axis=2)
    skin = like(neck & (np.abs(columns - MIDDLE) < 45) & (rows > 400) & (rows < 480))
    wool = like((np.abs(columns - MIDDLE) > 90) & (np.abs(columns - MIDDLE) < 150) & (rows > 500) & (rows < 640))
    cloth = ((picture[..., 3] > 128) & (rows > 372) & ~(neck & (skin < wool)) & ~((np.abs(columns - MIDDLE) < 72) & (rows < 530))).astype(np.uint8)
    cloth = cv2.morphologyEx(cloth, cv2.MORPH_OPEN, np.ones((5, 9)))
    # Fill in any small holes.
    parts, labels, stats, _ = cv2.connectedComponentsWithStats(1 - cloth)
    cloth[np.isin(labels, [i for i in range(1, parts) if stats[i][4] < 300])] = 1
    parts, labels, stats, _ = cv2.connectedComponentsWithStats(cloth)
    return np.isin(labels, [i for i in range(1, parts) if stats[i][4] > 4000]).astype(np.uint8)


def tops(name):
    """One outfit: the body, without the head, and with a hole where the neck goes."""
    if name == "tee":
        picture = people.cut(read("garam"), False)
    else:
        number = OUTFITS.index(name)
        sheet = read(f"tops_{number // 2 + 1}")
        if sheet is None:
            return name, None
        picture = lined_up(sheet, number % 2, name)
    cloth = people.blur(cv2.dilate(cloth_of(picture), np.ones((3, 3))).astype(np.float32), 1)
    ramp = np.clip((np.mgrid[:1536, :1024][0] - SEAM[0]) / (SEAM[1] - SEAM[0]), 0, 1)
    picture[..., 3] = (picture[..., 3] * np.maximum(cloth, ramp)).round()
    return name, save(picture, f"top-{name}")


FURRY = ["fluff"]


def overs(name):
    """One coat, open at the front, and the outline that whatever's under it has to stay in."""
    number = COATS.index(name)
    sheet = read(f"overs_{number // 2 + 1}")
    if sheet is None:
        return name, None
    picture = lined_up(sheet, number % 2, name)
    if name in FURRY:  # every hair has some of the green round it
        picture = clean_edge(picture, 10)
    cloth = coat_of(picture)
    picture[..., 3] = (picture[..., 3] * people.blur(cv2.dilate(cloth, np.ones((3, 3))).astype(np.float32), 1)).round()
    solid = (picture[..., 3] > 128).astype(np.uint8)
    # From one side of the coat to the other, but not the gaps between the arms and the body.
    across = np.maximum.accumulate(solid, 1) & np.maximum.accumulate(solid[:, ::-1], 1)[:, ::-1]
    gaps = cv2.connectedComponents(across & (1 - solid))[1]
    middle = gaps[500:1200, int(MIDDLE) - 40:int(MIDDLE) + 40].ravel()
    front = gaps == np.bincount(middle, weights=middle > 0).argmax()
    inside = cv2.morphologyEx((solid | front).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
    top = np.where(solid.any(1))[0].min()
    inside[top - 60:top + 40, int(MIDDLE) - 80:int(MIDDLE) + 80] = 1
    inside = cv2.erode(inside, np.ones((7, 7)))[:SHOWN + 20]
    outline = max(cv2.findContours(inside, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    points = cv2.approxPolyDP(outline, 2, True)[:, 0]
    return name, [*save(picture, f"over-{name}"), "M" + "L".join(f"{x} {y}" for x, y in points) + "Z"]


def neck_wide(picture, y):
    row = np.where(picture[y, :, 3] > 128)[0]
    return row.min(), row.max()


def looks(_=None):
    """The heads, with every expression, and the lips once more in red."""
    bare, garam = cv2.resize(read("bare"), (1536, 1024)), people.cut(read("garam"), False)
    x0, y0 = round(MIDDLE - 192), 0
    crop = lambda image: image[y0:y0 + 512, x0:x0 + 384].astype(np.float32)
    level = 189 * BARE[0] + BARE[2]
    eyes = (222 * BARE[0] + BARE[1] - x0, 305 * BARE[0] + BARE[1] - x0, level)
    whole, faces, solid = {}, {}, {}
    more = cv2.resize(read("more-faces"), (1536, 1024), interpolation=cv2.INTER_AREA)
    for at, look in enumerate(LOOKS):
        whole[look] = head(bare, at).astype(np.float32)
        solid[look] = people.solid_part(crop(whole[look]), False)
        grid = cv2.resize(read(f"{look}-faces"), (1536, 1024), interpolation=cv2.INTER_AREA)
        cells = [(name, people.cell(grid, i)) for i, name in enumerate(people.NAMES)]
        cells += [(mood, people.cell(more, i)) for i, (one, mood) in enumerate(MORE) if one == look]
        found, notes = people.matched(crop(whole[look]), cells, solid[look])
        faces[look] = dict(found)
        print(f"  {look}: {notes}")
    for look, (a, b) in BETWEEN.items():
        whole[look] = between(whole[a], whole[b])
        solid[look] = solid[a] & solid[b]
        faces[look] = {name: between(faces[a][name], faces[b][name]) for name in faces[a]}
    spots = {}
    tone = np.median(garam[425:445, 470:550, :3].reshape(-1, 3), axis=0)
    for look, picture in whole.items():
        names = list(faces[look])
        strip, (l, t, wide, high) = people.strip_of(crop(picture), list(faces[look].items()), eyes, solid[look])
        Image.fromarray(strip[..., [2, 1, 0, 3]], "RGBA").save(OUT / f"{look}-faces.webp", quality=86, method=6)
        red = [red_lips(face, eyes) for face in [crop(picture), *faces[look].values()]]
        lips_box = lip_box(eyes)
        lips = np.zeros((3 * lips_box[3], 4 * lips_box[2], 4), np.uint8)
        for i, one in enumerate(red):
            lips[i // 4 * lips_box[3]:][:lips_box[3], i % 4 * lips_box[2]:][:, :lips_box[2]] = one
        Image.fromarray(lips, "RGBA").save(OUT / f"{look}-lips.webp", quality=80, method=6)
        done = clean_edge(people.cut(picture, False).astype(np.float32))
        # The neck takes on the width and the colour of the body's as it goes down.
        rows = np.clip((np.arange(1536) - 372) / (SEAM[0] + 12 - 372), 0, 1)
        (la, ra), (lb, rb) = neck_wide(done, SEAM[0] + 14), neck_wide(garam, SEAM[0] + 14)
        lean = 1 + (((ra - la) / ((rb - lb) * LEAN[look])) - 1) * rows
        centre = MIDDLE + ((la + ra) / 2 - MIDDLE) * rows
        x = np.arange(1024)[None, :].astype(np.float32)
        done = cv2.remap(done, ((x - MIDDLE) * lean[:, None] + centre[:, None]).astype(np.float32), np.repeat(np.arange(1536, dtype=np.float32)[:, None], 1024, 1), cv2.INTER_LINEAR)
        own = np.median(done[425:445, 470:550, :3].reshape(-1, 3), axis=0)
        done[..., :3] += (tone - own) * (np.clip((np.arange(1536) - 385) / 45, 0, 1) * 1)[:, None, None]
        done[..., 3] *= 1 - np.clip((np.arange(1536) - SEAM[1]) / 12, 0, 1)[:, None]
        done[:, np.abs(np.arange(1024) - MIDDLE) > 190] = 0
        done[:32] = 0
        spots[look] = {"head": save(done.clip(0, 255).round().astype(np.uint8), look), "face": [x0 + l, y0 + t, wide, high], "lips": [x0 + lips_box[0], y0 + lips_box[1], *lips_box[2:]], "moods": names}
    return "looks", spots


# How much wider than it was painted the body is, for each look.
LEAN = {"low": .98, "e": .93, "soft": .96, "even": 1, "firm": 1.04, "t": 1.08, "both": 1.05, "beard": 1.1}


def between(a, b):
    """Half way from one picture to another, features and all."""
    small = [people.blur(image, 1).clip(0, 255) for image in (a, b)]
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    there, again = (flow.calc(people.grey(x), people.grey(y), None) for x, y in (small, small[::-1]))
    high, wide = a.shape[:2]
    x, y = np.meshgrid(np.arange(wide, dtype=np.float32), np.arange(high, dtype=np.float32))
    pull = lambda image, by: cv2.remap(image, x - by[..., 0] / 2, y - by[..., 1] / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return (pull(a, people.blur(there, 2)) + pull(b, people.blur(again, 2))) / 2


def lip_box(eyes):
    left, right, y = eyes
    apart = right - left
    return [int((left + right) / 2 - apart * .75), int(y + apart * .62), int(apart * 1.5), int(apart * 1.1)]


def red_lips(face, eyes):
    """Only the lips, in lipstick red."""
    x, y, wide, high = lip_box(eyes)
    part = face[y:y + high, x:x + wide].clip(0, 255).astype(np.uint8)
    lab = cv2.cvtColor(cv2.GaussianBlur(part, (0, 0), 1), cv2.COLOR_BGR2LAB).astype(np.float32)
    pinker = lab[..., 1] - .55 * (lab[..., 2] - 128) - np.median(lab[..., 1] - .55 * (lab[..., 2] - 128))
    lips = ((pinker > 7) & (lab[..., 0] > 60)).astype(np.uint8)
    lips = cv2.morphologyEx(cv2.morphologyEx(lips, cv2.MORPH_OPEN, np.ones((3, 3))), cv2.MORPH_CLOSE, np.ones((7, 7)))
    parts, labels, stats, middles = cv2.connectedComponentsWithStats(lips)
    keep = [i for i in range(1, parts) if stats[i][4] > 60 and abs(middles[i][0] - wide / 2) < wide * .2]
    lips = people.blur(np.isin(labels, keep).astype(np.float32), 1.4)
    light = cv2.cvtColor(part, cv2.COLOR_BGR2GRAY).astype(np.float32)[..., None] / 255
    red = np.float32([214, 36, 58]) * (.45 + .85 * light) + 40 * np.clip(light - .72, 0, 1) * 4
    return np.dstack([red.clip(0, 255), lips * 205]).round().astype(np.uint8)


# The haircuts came out a little big and low. How wide each one should be, next to how
# it was painted, and where three heights go: its top, its fringe or parting, and its end.
FIT = {
    "short": (.86, [23, 180, 327], [20, 160, 290]), "crop": (.86, [41, 155, 323], [31, 134, 276]),
    "block": (.86, [25, 149, 328], [20, 130, 282]), "curls": (.88, [23, 194, 355], [16, 166, 306]),
    "bob": (.9, [35, 226, 424], [25, 187, 398]), "mid": (.92, [29, 142, 437], [22, 128, 424]),
    "tail": (.97, [2, 134, 933], [0, 120, 920]), "long": (.95, [25, 130, 937], [20, 117, 926]),
    "straight": (.95, [31, 251, 937], [22, 193, 890]),
}


def wig_of(sheet, at, name):
    """One haircut, cut out strand by strand and fitted to the head."""
    source = back(read(sheet), sheet, at)
    wig = people.cut(source, False).astype(np.float32)
    # Hair is never green, so any green is background that shows through it.
    key = people.keyed(source, False) / 255
    wig[..., 3] = np.minimum(wig[..., 3], 255 * (1 - np.clip((key - .02) / .5, 0, 1)))
    wig[..., 1] = np.minimum(wig[..., 1], .5 * (wig[..., 0] + wig[..., 2]))
    wide, was, now = FIT[name]
    x, y = np.meshgrid(np.arange(1024, dtype=np.float32), np.arange(1536, dtype=np.float32))
    heights = np.interp(y, [0, *now, 1536], [was[0] - now[0], *was, 1536 + was[2] - now[2]])
    wig[..., :3] *= wig[..., 3:] / 255
    wig = cv2.remap(wig, ((x - MIDDLE) / wide + MIDDLE).astype(np.float32), heights.astype(np.float32), cv2.INTER_AREA, borderValue=0)
    wig[..., :3] /= np.maximum(wig[..., 3:] / 255, .004)
    return wig.clip(0, 255)


def dyes():
    source = (ROOT / "assets/js/art/clothes.js").read_text()
    source = source[source.index("export const DYES"):]
    return {m[1]: [np.float32([int(c[i:i + 2], 16) for i in (1, 3, 5)]) for c in re.findall(r"#\w{6}", m[2])] for m in re.finditer(r"(\w+): \[([^\]]+)\]", source)}


def hair(job):
    """One haircut, in every colour, on top of the hair that's combed back."""
    sheet, at, name = job
    bare = people.cut(head(cv2.resize(read("bare"), (1536, 1024)), 1), False)
    light = cv2.cvtColor(bare[..., :3], cv2.COLOR_RGB2GRAY)
    dark = ((cv2.GaussianBlur(light, (0, 0), 1.5) < 112) & (bare[..., 3] > 60)).astype(np.uint8)
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((3, 3)))
    dark = cv2.connectedComponents(dark)[1] == cv2.connectedComponents(dark)[1][60, int(MIDDLE)]
    under = bare.astype(np.float32)
    under[..., 3] *= people.blur(cv2.dilate(dark.astype(np.uint8), np.ones((3, 3))).astype(np.float32), 1.2)
    wig = wig_of(sheet, at, name)
    cover = wig[..., 3:] / 255
    alpha = cover + under[..., 3:] / 255 * (1 - cover)
    colour = (wig[..., :3] * cover + under[..., :3] * under[..., 3:] / 255 * (1 - cover)) / np.maximum(alpha, .01)
    grey = cv2.cvtColor(colour.clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    on = np.maximum(skin_mask(), body_mask())
    shade, middle, shine = np.percentile(grey[alpha[..., 0] > .8], [8, 50, 97])
    spot = None
    for dye, (base, deep, bright) in dyes().items():
        if dye == "own":
            done = colour * 70 / middle
        else:
            stops = np.float32([deep * .55, deep, base, bright, np.minimum(bright * 1.12, 255)])
            done = np.dstack([np.interp(grey, [0, shade, middle, shine, 255], stops[:, c]) for c in range(3)])
            done += (colour - grey[..., None]) * .12
        spot = save(shaded(np.dstack([done.clip(0, 255), alpha * 255]), on), f"hair-{name}-{dye}", 80)
    # How wide the hair is, for whatever goes round it: at the height of a crown, a headband and an ear.
    sides = [np.where(alpha[y, :, 0] > .5)[0] for y in (100, 140, 200)]
    return name, spot + [int(edge) for side in sides for edge in (side.min(), side.max())]


# Where things are worn: across and down to the middle, and how wide. A hat goes by its
# bottom edge instead. A pair has a place for each of the two.
WORN = {
    "cap": (509, 214, 338), "beanie": (509, 208, 344), "beret": (518, 200, 352), "froghat": (509, 206, 350), "sheep": (509, 206, 408), "crown": (509, 136, 300),
    "ribbon": (600, 100, 112), "flower": (384, 200, 86), "headband": (509, 134, 270), "frames": (509, 240, 252), "shades": (509, 242, 248),
    "gems": [(443, 266, 46), (575, 264, 46)], "cuff": (633, 244, 46), "plaster": (510, 270, 74),
    "drops": [(391, 306, 22), (631, 302, 22)], "tassels": [(391, 340, 30), (631, 336, 30)],
    "bucket": (509, 224, 388), "gat": (509, 164, 500), "bandana": (509, 218, 330), "cat": (509, 128, 300), "muffs": (509, 176, 400), "straw": (509, 176, 560),
    "round": (509, 238, 218), "hearts": (509, 244, 246), "catseye": (509, 236, 252), "mask": (509, 330, 236),
    "hoops": [(389, 326, 68), (624, 322, 68)], "bolts": [(394, 294, 21), (627, 290, 21)], "clips": (600, 130, 76), "moth": (390, 190, 72),
}
HATS = ["cap", "beanie", "beret", "froghat", "sheep", "bucket", "gat", "bandana", "straw"]
SNUG = {"tie": .8, "chain": .92}  # drawn in towards the neck
# These were painted for a thicker neck: how much smaller to make them, and where to put what was at some height.
NECK = {"choker": (.63, 415, 408), "bowtie": (.56, 484, 452), "foulard": (.62, 400, 410), "beads": (.6, 362, 400), "locket": (.49, 362, 404), "jabot": (.68, 362, 396)}
THIN = ["gat", "jabot"]  # the green shows through all over
LOW = ["bucket", "bandana"]  # hats that come down at the sides
# Which part of its cell each thing is in, where a cell has more than one: left, top, right, bottom.
PART = {"gems": [(50, 240, 125, 275), (145, 240, 215, 275)], "cuff": (228, 195, 352, 305), "plaster": (120, 222, 252, 275), "drops": [(68, 275, 120, 350), (252, 275, 300, 350)], "tassels": [(66, 258, 145, 450), (238, 258, 317, 450)],
        "hoops": [(30, 230, 160, 480), (224, 230, 354, 480)], "bolts": [(30, 230, 160, 420), (224, 230, 354, 420)]}
SMALL = ["frames", "shades", "gems", "plaster", "cuff", "drops", "tassels", "round", "hearts", "catseye", "mask", "hoops", "bolts", "clips", "moth"]
ABOVE = 200  # room over the head


def round_the_head(picture):
    """How the light falls off towards the ends of something that goes round the head."""
    columns = np.where(picture[..., 3].max(0) > 60)[0]
    across = np.clip((np.arange(1024) - columns.min()) / (columns.max() - columns.min()), 0, 1)
    return (1 - .32 * np.clip(1 - across / .2, 0, 1) ** 1.6 - .42 * np.clip(1 - (1 - across) / .28, 0, 1) ** 1.6).astype(np.float32)


def put(part, spot, by_edge):
    """A cut-out, at the size and in the place that it's worn."""
    x, y, wide = spot
    rows, columns = np.where(part[..., 3] > 60)
    l, r, t, b = columns.min(), columns.max() + 1, rows.min(), rows.max() + 1
    scale = wide / (r - l)
    middle = ((l + r) / 2, b if by_edge else (t + b) / 2)
    part = part.astype(np.float32)
    part[..., :3] *= part[..., 3:] / 255
    part = cv2.GaussianBlur(part, (0, 0), max(.01, .32 / scale))
    done = cv2.warpAffine(part, np.float32([[scale, 0, x - middle[0] * scale], [0, scale, y + ABOVE - middle[1] * scale]]), (1024, 1536), flags=cv2.INTER_LINEAR)
    done[..., :3] /= np.maximum(done[..., 3:] / 255, .004)
    return done.clip(0, 255)


def see_through(image):
    """Cut out something that the green shows through all over: take out as much of it as there is."""
    b, g, r = (image[..., i].astype(np.float32) for i in range(3))
    solid = 1 - np.clip((g - np.maximum(r, b)) / 235, 0, 1)
    left = lambda channel, green: ((channel - (1 - solid) * green) / np.maximum(solid, .05)).clip(0, 255)
    r, g, b = left(r, 0), left(g, 250), left(b, 0)
    return np.dstack([r, np.minimum(g, (r + b) / 2 + 6), b, np.where(solid > .06, solid, 0) * 255]).round().astype(np.uint8)


def pieces(sheet):
    spots, picture = {}, read(sheet)
    if picture is None:
        return "", {}
    wide, tall = CELLS[sheet][:2]
    skin = skin_mask()
    # A hat's shadow falls on the face, and on the hair that's nearly always beside it.
    crop = people.blur(cv2.erode(wig_of("wigs_1", 1, "crop")[..., 3], np.ones((9, 9))) / 255, 2)
    lift = lambda mask: shift(mask, [[1, 0, 0], [0, 1, ABOVE]], fill=0)
    above, body = lift(np.maximum(skin, crop)), np.maximum(skin, body_mask())
    small = cv2.resize(picture, (1536, 1024), interpolation=cv2.INTER_AREA)
    whole, thin = people.cut(small, False), see_through(small)
    for at, names in enumerate(PIECES[sheet]):
        x, y = at % (1536 // wide) * wide, at // (1536 // wide) * tall
        for name in names:
            if name not in WORN:  # round the neck, these are already in place
                done = back(picture, sheet, at)
                done = see_through(done) if name in THIN else people.cut(done, False)
                if name in NECK:
                    scale, was, now = NECK[name]
                    done = shift(cv2.GaussianBlur(done, (0, 0), .5), [[scale, 0, MIDDLE * (1 - scale)], [0, scale, now - was * scale]], fill=0)
                if name == "bowtie":  # it needs something to hold it on: the choker, made thin
                    band = np.array(Image.open(OUT / "choker.webp").convert("RGBA"))[:34]
                    band = cv2.resize(band, None, fx=1, fy=.42, interpolation=cv2.INTER_AREA)
                    left, top = spots["choker"][0], 428
                    under = np.zeros_like(done)
                    under[top:top + band.shape[0], left:left + band.shape[1]] = band
                    done = np.where(done[..., 3:] > 100, done, under)
                if name in SNUG:
                    done = shift(done, [[SNUG[name], 0, MIDDLE * (1 - SNUG[name])], [0, 1, 0]], fill=0)
                spots[name] = save(shaded(done, body, (4, 10), 7, .38), name)
                continue
            where, boxes = WORN[name], PART.get(name, (0, 0, wide, tall))
            pairs = zip(boxes, where) if isinstance(where, list) else [(boxes, where)]
            done = np.zeros((1536, 1024, 4), np.float32)
            for (l, t, r, b), spot in pairs:
                one = put((thin if name in THIN else whole)[y + t:y + b, x + l:x + r], spot, name in HATS or name == "crown")
                done = np.where(one[..., 3:] > 0, one, done)
            if name in ("headband", "crown"):
                done[..., :3] *= round_the_head(done)[None, :, None]
            if name == "cat":  # the ends of the band go under the hair
                rows = np.where(done[..., 3].max(1) > 60)[0]
                done[..., 3] *= 1 - np.clip((np.arange(1536) - rows.min() - .5 * np.ptp(rows)) / (.28 * np.ptp(rows)), 0, 1)[:, None]
            low = (3, 6) if name in SMALL else (4, 13)
            done = shaded(done, above, low, low[1] * .7, .4 if low[1] == 6 else .49)
            left, top, *size = save(done, name)
            spots[name] = [left, top - ABOVE, *size]
            if name in HATS:  # hair shows below here only
                spots[name].append(int(np.where(done[:, int(MIDDLE), 3] > 128)[0].max()) - ABOVE - 14)
            if name in LOW:  # and further down than that on either side of the hat
                ends = [np.where((done[:, columns, 3] > 190).any(1))[0].max() for columns in (slice(left, left + 60), slice(left + size[0] - 60, left + size[0]))]
                spots[name].append(int(min(ends)) - ABOVE - 10)
                # The gap between its two ends, where the hair under it can show higher up.
                gap = np.where(done[int(min(ends)) - 12, left:left + size[0], 3] < 128)[0] + left
                gap = gap[np.abs(gap - MIDDLE) < size[0] * .42]
                hat = np.where(done[spots[name][4] + ABOVE, :, 3] > 200)[0]
                spots[name] += [int(gap.min()), int(gap.max()), int(hat.min()) + 6, int(hat.max()) - 6]
    return "", spots


def things(sheet):
    """Small pictures of what's in the bag: each one centred on its cream paper."""
    picture = read(sheet)
    if picture is None:
        return "", {}
    picture = cv2.resize(picture, (1536, 1024), interpolation=cv2.INTER_AREA).astype(np.float32)
    for at, name in enumerate(THINGS[sheet]):
        part = picture[at // 4 * 256:][:256, at % 4 * 384:][:, :384]
        paper = np.median(np.concatenate([part[8:24].reshape(-1, 3), part[-24:-8].reshape(-1, 3)]), axis=0)
        found = cv2.morphologyEx((np.abs(part - paper).max(2) > 38).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
        parts, labels, stats, middles = cv2.connectedComponentsWithStats(found)
        keep = [i for i in range(1, parts) if stats[i][4] > 250 and abs(middles[i][1] - 128) < 96 and abs(middles[i][0] - 192) < 150]
        rows, columns = np.where(np.isin(labels, keep))
        l, r, t, b = columns.min(), columns.max(), rows.min(), rows.max()
        side = max(r - l, b - t) * 1.12
        edge = np.ones((256, 384), np.float32)
        off = 16 if name == "cuffs" else 8
        edge[:off] = edge[-off:] = edge[:, :off] = edge[:, -off:] = 0
        edge = people.blur(edge, 2)
        scale = 192 / side
        move = np.float32([[scale, 0, 96 - (l + r) / 2 * scale], [0, scale, 96 - (t + b) / 2 * scale]])
        edge = cv2.warpAffine(edge, move, (192, 192))[..., None]
        part = cv2.warpAffine(part, move, (192, 192), flags=cv2.INTER_AREA) * edge + paper * (1 - edge)
        cv2.imwrite(str(OUT / f"thing-{name}.webp"), part.clip(0, 255), [cv2.IMWRITE_WEBP_QUALITY, 82])
    return "", {}


def run(job):
    return job[0](job[1])


if __name__ == "__main__":
    if sys.argv[1] == "guides":
        guides(sys.argv[2])
        sys.exit()
    OUT.mkdir(parents=True, exist_ok=True)
    # "tops" is all of them, and "tops:linen,roll" is two.
    wanted = {part: names.split(",") if names else [] for part, _, names in (each.partition(":") for each in sys.argv[2:])}
    jobs = [(looks, None)] + [(tops, name) for name in ["tee", *OUTFITS]] + [(overs, name) for name in COATS]
    jobs += [(hair, (sheet, at, name)) for sheet, names in CUTS.items() for at, name in enumerate(names)]
    jobs += [(pieces, sheet) for sheet in PIECES] + [(things, sheet) for sheet in THINGS]
    called = lambda detail: detail[-1] if isinstance(detail, tuple) else detail
    jobs = [(make, detail) for make, detail in jobs if not wanted or make.__name__ in wanted and (not wanted[make.__name__] or called(detail) in wanted[make.__name__])]
    where = ROOT / "assets/js/art/layers.js"
    layers = {"looks": {}, "tops": {}, "overs": {}, "hair": {}, "pieces": {}, "hues": {}}  # hues.py does the last of those
    if where.exists():
        for line in where.read_text().split("\n"):
            if part := re.match(r"  (\w+): \{$", line):
                at = part[1]
            elif (spot := re.match(r"    (\w+): (.*),$", line)) and (wanted or at == "hues"):
                layers[at][spot[1]] = json.loads(spot[2])
    with Pool(4) as pool:
        for (make, _), (name, spots) in zip(jobs, pool.imap(run, jobs)):
            if make in (tops, overs, hair) and spots:
                layers[make.__name__][name] = spots
            elif make is looks:
                layers["looks"] = spots
            elif make is pieces:
                layers["pieces"].update(spots)
    table = ",\n".join(f"  {part}: {{\n" + "".join(f"    {name}: {json.dumps(spot)},\n" for name, spot in spots.items()) + "  }" for part, spots in layers.items())
    where.write_text(f"""// Where each of Garam's painted layers goes in a 1024 x 1280 picture: left, top,
// width, height. Made by tools/art/garam.py, so don't edit it here.

export const LAYERS = {{
{table},
}};
""")
