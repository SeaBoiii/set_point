"""Make the game's files from paintings of places, and letter the signs.

    python3 tools/art/places.py <folder of <id>.png>

Writes assets/art/places/<id>.webp (1536 x 1024) and small/<id>.webp (720 x 480).
Paintings come with blank signs, because image tools get Korean wrong. The words
go on here, brushed into the paint, so give it the painting as it was made.
Needs Pillow, numpy, opencv-python-headless, fonttools and brotli. Remember CACHE
in sw.js.
"""
import io
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/art/places"
CREAM, BROWN, GREEN, WINE = (255, 246, 224), (74, 32, 22), (30, 70, 50), (72, 14, 34)


def box(x1, y1, x2, y2):
    return [(x1, y1), (x2, y1), (x2, y2), (x1, y2)]


# The words, the four corners of the sign, the colour, and how much of the
# sign's height the letters take. "|" puts each letter under the last.
SIGNS = {
    "platform": [("을지로3가", box(640, 160, 894, 236), GREEN, 0.86), ("Euljiro 3-ga", box(680, 240, 854, 272), (90, 110, 100), 0.86),
                 ("을지로4가", box(300, 157, 500, 197), (80, 92, 88), 0.72), ("을지로입구", box(1040, 157, 1240, 197), (80, 92, 88), 0.72)],
    "stall": [("수선 24시", box(567, 64, 914, 157), BROWN, 0.66)],
    "studio": [("녹음 중", box(772, 178, 1028, 258), WINE, 0.7)],
    "train": [("이번 역은", box(603, 58, 763, 116), (124, 226, 176), 0.6), ("을지로3가", box(776, 58, 933, 116), (124, 226, 176), 0.6)],
    "nineteen": [("열아홉", box(542, 74, 994, 168), WINE, 0.84)],
    "bath": [("소금방", box(63, 170, 214, 218), BROWN, 0.72), ("숯방", box(370, 170, 525, 218), BROWN, 0.72),
             ("황토방", box(1013, 170, 1162, 218), BROWN, 0.72), ("얼음방", box(1323, 170, 1471, 218), BROWN, 0.72)],
    "stairs": [("해|방|촌", box(187, 420, 261, 690), WINE, 0.76), ("커피 0시", box(1297, 515, 1483, 577), GREEN, 0.68)],
    "seongsu": [("커피공장", box(115, 499, 365, 543), BROWN, 0.78), ("다홍", box(1180, 424, 1360, 500), CREAM, 0.84)],
    "market": [("반찬 40", [(90, 155), (396, 182), (394, 270), (88, 244)], CREAM, 0.72), ("전 튀김", [(1145, 191), (1452, 161), (1454, 248), (1144, 272)], CREAM, 0.72)],
    "pier": [("아홉호", box(600, 742, 800, 798), CREAM, 0.92)],
    "park": [("한강마트", box(1200, 581, 1440, 619), CREAM, 0.8)],
    "euljiro": [("만물정밀", [(100, 195), (307, 277), (307, 345), (100, 262)], BROWN, 0.74), ("무쇠", box(992, 400, 1185, 448), BROWN, 0.8),
                ("을|지|로", box(1447, 305, 1517, 515), WINE, 0.76)],
    "hongdae": [("노래방", [(52, 145), (278, 260), (278, 337), (52, 250)], WINE, 0.74), ("떡볶이 24", box(1240, 247, 1446, 318), BROWN, 0.66),
                ("옷|가|게", box(1089, 400, 1131, 520), WINE, 0.8), ("타로", [(1164, 430), (1259, 365), (1259, 425), (1164, 493)], WINE, 0.74)],
}
# The same place at another time, from the same spot.
SIGNS.update(train_dusk=SIGNS["train"], stairs_snow=SIGNS["stairs"], park_night=SIGNS["park"])

woff = TTFont(ROOT / "assets/fonts/do-hyeon.woff2")
LETTERS = set(woff.getBestCmap())
woff.flavor = None
plain = io.BytesIO()
woff.save(plain)


def brush(words, corners, share, grain):
    """How much paint is where, from 0 to 1, over the whole picture."""
    lost = {c for c in words if ord(c) not in LETTERS} - {"|"}
    if lost:
        sys.exit(f"{words}: the font hasn't got {lost}. Run tools/fonts.py")
    corners = np.float32(corners)
    wide = int(4 * max(np.linalg.norm(corners[1] - corners[0]), np.linalg.norm(corners[2] - corners[3])))
    high = int(4 * max(np.linalg.norm(corners[3] - corners[0]), np.linalg.norm(corners[2] - corners[1])))
    sign = Image.new("L", (wide, high))
    draw = ImageDraw.Draw(sign)
    rows = words.split("|")
    size = int(share * (min(wide, high / len(rows)) if len(rows) > 1 else high))
    font = ImageFont.truetype(io.BytesIO(plain.getvalue()), size)
    while len(rows) == 1 and draw.textlength(words, font=font) > wide * 0.94:
        size -= 2
        font = ImageFont.truetype(io.BytesIO(plain.getvalue()), size)
    for i, row in enumerate(rows):
        left, top, right, bottom = draw.textbbox((0, 0), row, font=font)
        draw.text(((wide - left - right) / 2, high * (i + 0.5) / len(rows) - (top + bottom) / 2), row, font=font, fill=255)
    turn = cv2.getPerspectiveTransform(np.float32([(0, 0), (wide, 0), (wide, high), (0, high)]), corners)
    paint = cv2.warpPerspective(cv2.GaussianBlur(np.array(sign), (0, 0), 2), turn, (1536, 1024), flags=cv2.INTER_AREA).astype(np.float32) / 255
    # A hand isn't quite steady, and the paper shows through.
    x, y = np.meshgrid(np.arange(1536, dtype=np.float32), np.arange(1024, dtype=np.float32))
    paint = cv2.remap(paint, x + grain[0], y + grain[1], cv2.INTER_LINEAR)
    return np.clip(paint * (0.84 + grain[2]), 0, 1)[..., None]


def letter(art, signs):
    rng = np.random.default_rng(9)
    noise = lambda soft, size: (lambda n: n / np.abs(n).max() * size)(cv2.GaussianBlur(rng.standard_normal((1024, 1536)).astype(np.float32), (0, 0), soft))
    grain = noise(5, 1.6), noise(5, 1.6), noise(0.9, 0.16) + noise(9, 0.12)
    out = np.asarray(art, np.float32)
    for words, corners, colour, share in signs:
        paint = brush(words, corners, share, grain)
        tint = np.float32(colour)
        light = sum(colour) > 380
        under = out / 255
        mixed = tint * (0.8 + 0.2 * under) if light else tint * (0.55 + 0.6 * under)
        out = out * (1 - paint) + np.clip(mixed, 0, 255) * paint
    return Image.fromarray(out.astype(np.uint8))


def prepare(source):
    art = Image.open(source).convert("RGB")
    if art.size != (1536, 1024):
        art = art.resize((1536, 1024), Image.LANCZOS)
    if source.stem in SIGNS:
        art = letter(art, SIGNS[source.stem])
    art.save(OUT / f"{source.stem}.webp", quality=80, method=6)
    art.resize((720, 480), Image.LANCZOS).save(OUT / "small" / f"{source.stem}.webp", quality=74, method=6)
    return f"{source.stem} {(OUT / f'{source.stem}.webp').stat().st_size // 1024} KB"


if __name__ == "__main__":
    (OUT / "small").mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as pool:
        for line in pool.map(prepare, sorted(Path(sys.argv[1]).glob("*.png"))):
            print(line)
