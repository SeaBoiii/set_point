# The colours that plain clothes can be turned to, and the lipsticks: painted once,
# and recoloured here. Run it after garam.py, which it takes the layers from.
#
#   python3 tools/art/hues.py [names]    makes assets/art/garam/<thing>-<hue>.webp and <look>-lips-<shade>.webp,
#                                        and lists the hues in assets/js/art/layers.js
#
# Which things come in which colours is in data/story.json, under `hues`. The colours
# themselves are in assets/js/art/clothes.js. Only the cloth changes: anything that's
# another colour in the painting (a button, a strawberry, a neck) stays as it is.
import json
import re
import sys
from multiprocessing import Pool
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).parents[2]
OUT = ROOT / "assets/art/garam"

# Where the cloth is, to find out what colour it was painted (left, top, right, bottom, in
# the layer's own picture), and how far from that colour still counts: [all of it, none of it].
# `skip` is somewhere that never changes. `warm` leaves alone anything as pink as that,
# `skin` anything that many times yellower than it's pink, and `pale` anything lighter
# than its first number that isn't as green as its second, and `grey` anything with less
# colour in it than that.
CLOTH = {
    "tee": {"at": (300, 250, 450, 420), "near": [10, 16], "warm": 3, "skip": [(0, 452, 118, 863), (632, 452, 749, 863)]},
    "hide": {"at": (300, 330, 450, 420), "near": [11, 17], "skip": [(296, 0, 440, 92)]},
    "stripes": {"dark": 55, "near": [14, 24]},
    "rugby": {"at": (300, 610, 430, 680), "near": [24, 36], "skip": [(200, 0, 530, 170)]},
    "knit": {"at": (90, 300, 180, 420), "near": [22, 34], "skin": 1.15},
    "bow": {"at": (280, 450, 450, 600), "near": [18, 26], "skip": [(300, 0, 432, 30)]},
    "collar": {"at": (250, 350, 330, 600), "near": [14, 24], "pale": (58, -7), "range": .8},
    "party": {"at": (280, 300, 400, 420), "near": [50, 62], "skin": 1.25},
    "shell": {"at": (200, 420, 300, 600), "near": [8, 13]},
    "cap": {"at": (60, 60, 110, 130), "near": [90, 110], "grey": 24},
    "beanie": {"at": (100, 60, 240, 160), "near": [18, 28]},
    "beret": {"at": (100, 70, 240, 140), "near": [34, 46]},
    "ribbon": {"at": (15, 15, 45, 45), "near": [34, 46]},
    "scarf": {"at": (150, 200, 230, 400), "near": [28, 40]},
}


def table(name):
    source = (ROOT / "assets/js/art/clothes.js").read_text()
    source = source[source.index(f"export const {name}"):]
    return source[:source.index("};")]


def lab(rgb):
    return cv2.cvtColor((np.float32(rgb) / 255).reshape(-1, 1, 3) if np.ndim(rgb) == 1 else np.float32(rgb) / 255, cv2.COLOR_RGB2LAB)


def rgb(image):
    return (cv2.cvtColor(image, cv2.COLOR_LAB2RGB) * 255).clip(0, 255)


def smooth(low, high, x):
    x = np.clip((x - low) / (high - low), 0, 1)
    return x * x * (3 - 2 * x)


def turned(picture, colour, at=None, near=(12, 20), dark=None, skip=(), warm=None, skin=None, pale=None, grey=None, range=1):
    """The same cloth in another colour, with its own light and folds."""
    seen = lab(picture[..., :3])
    solid = picture[..., 3] > 200
    if dark is not None:
        there = solid & (seen[..., 0] < dark)
    else:
        there = np.zeros_like(solid)
        l, t, r, b = at or (0, 0, solid.shape[1], solid.shape[0])
        there[t:b, l:r] = solid[t:b, l:r]
    was = np.median(seen[there], axis=0)
    now = lab(np.float32([int(colour[i:i + 2], 16) for i in (1, 3, 5)]))[0, 0]
    # Colour gets weaker in the shade, so measure it against the light.
    lit = np.clip(seen[..., 0] / max(was[0], 1), .35, 1.25)
    far = np.hypot(seen[..., 1] / lit - was[1], seen[..., 2] / lit - was[2])
    much = 1 - smooth(*near, far)
    if grey:
        much *= smooth(grey, grey + 12, np.hypot(seen[..., 1], seen[..., 2]))
    there = picture[..., 3:].astype(np.float32) / 255
    calm = cv2.GaussianBlur(seen * there, (0, 0), 2) / np.maximum(cv2.GaussianBlur(there, (0, 0), 2)[..., None], .01)
    if warm is not None:
        much *= 1 - smooth(warm, warm + 2, calm[..., 1])
    if skin is not None:
        much *= 1 - smooth(skin, skin * 1.15, calm[..., 2] / np.maximum(calm[..., 1], 1))
    if pale:
        much[(seen[..., 0] > pale[0]) & (seen[..., 1] > pale[1])] = 0
    if dark is not None:
        much *= 1 - smooth(dark, dark + 16, seen[..., 0])
    for l, t, r, b in skip:
        much[t:b, l:r] = 0
    much = cv2.GaussianBlur(much, (0, 0), .8)[..., None]
    # Dark cloth has less light and shade in it than pale cloth has.
    light = now[0] + (seen[..., 0] - was[0]) * np.clip((now[0] / max(was[0], 1)) ** .45, .55, 1.5) * range
    fade = np.clip(light / max(now[0], 1), .4, 1.3) ** .7
    new = np.dstack([light.clip(2, 99), now[1] * fade + (seen[..., 1] - was[1] * lit) * .4, now[2] * fade + (seen[..., 2] - was[2] * lit) * .4]).astype(np.float32)
    done = picture.astype(np.float32).copy()
    done[..., :3] = rgb(new) * much + done[..., :3] * (1 - much)
    return done.clip(0, 255).round().astype(np.uint8)


def one(job):
    source, out, colour, how = job
    picture = np.array(Image.open(OUT / f"{source}.webp").convert("RGBA"))
    Image.fromarray(turned(picture, colour, **how), "RGBA").save(OUT / f"{out}.webp", quality=82, method=6)
    return out


def lips(job):
    source, out, colour = job
    picture = np.array(Image.open(OUT / f"{source}.webp").convert("RGBA")).astype(np.float32)
    red = np.float32([int(colour[i:i + 2], 16) for i in (1, 3, 5)])
    light = picture[..., :3].max(axis=2, keepdims=True) / 214
    shine = np.clip(picture[..., 1:2] / np.maximum(picture[..., :1], 1) - .2, 0, 1)
    picture[..., :3] = red * light * 1.12 + 120 * shine * light
    Image.fromarray(picture.clip(0, 255).round().astype(np.uint8), "RGBA").save(OUT / f"{out}.webp", quality=80, method=6)
    return out


if __name__ == "__main__":
    wanted = sys.argv[1:]
    items = json.loads((ROOT / "data/story.json").read_text())["wardrobe"]["items"]
    hues = dict(re.findall(r"(\w+): \{ name: \"[^\"]+\", color: \"(#\w{6})\"", table("HUES")))
    shades = dict(re.findall(r"(\w+): \"(#\w{6})\"", table("LIPS")))
    kinds = {"top": "top-", "over": "over-"}
    jobs = [(kinds.get(i["slot"], "") + i["id"], f"{kinds.get(i['slot'], '')}{i['id']}-{hue}", hues[hue], CLOTH.get(i["id"], {})) for i in items for hue in i.get("hues", []) if not wanted or i["id"] in wanted]
    looks = [path.name.removesuffix("-faces.webp") for path in sorted(OUT.glob("*-faces.webp"))]
    paints = [(f"{look}-lips", f"{look}-lips-{shade}", colour) for look in looks for shade, colour in shades.items() if shade != "tint" and (not wanted or "lips" in wanted)]
    with Pool(4) as pool:
        for name in [*pool.imap(one, jobs), *pool.imap(lips, paints)]:
            print(" ", name)
    where = ROOT / "assets/js/art/layers.js"
    source = re.sub(r"  hues: \{\n(?:    .*\n)*  \},\n", "", where.read_text())
    rows = "".join(f"    {i['id']}: {json.dumps(i['hues'])},\n" for i in items if i.get("hues"))
    where.write_text(source.rstrip()[:-2] + f"  hues: {{\n{rows}  }},\n}};\n")
