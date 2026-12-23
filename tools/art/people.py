# Turns the paintings of the people into the files the game loads.
#
#   python3 tools/art/people.py grid <folder> [id ...]    <id>-grid.png: her head, eight times,
#                                                         to attach when asking for expressions
#   python3 tools/art/people.py grid <folder> more        the same, for the eight extra faces
#   python3 tools/art/people.py <folder> [id ...]         assets/art/people/<id>.webp, cut out,
#                                                         and <id>-faces.webp, to lay over it
#   python3 tools/art/people.py best <folder> [id ...]    <id>-best.webp, from best_<id>.png: the
#                                                         best clothes, moved until the head lies
#                                                         on <id>.png, so that the faces still fit
#
# The folder holds <id>.png and <id>-faces.png, 1024 x 1536 and 1536 x 1024, and
# more-faces.png. Prints where everything goes, for CAST in assets/js/art/portraits.js.
# Needs numpy, scipy, Pillow and opencv-python-headless.
#
# An expression sheet holds eight copies of the 384 x 512 box round the head, at HEAD. Each one is matched to the painting in place and colour, then
# only what changes from face to face is kept, with a soft edge.
import sys
from functools import partial
from multiprocessing import Pool
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label

OUT = Path(__file__).parents[2] / "assets/art/people"
WIDE, TALL, SHOWN = 384, 512, 1280  # below SHOWN, nobody is ever seen
NAMES = ["warm", "laugh", "amused", "guarded", "surprised", "serious", "soft", "blink"]
MORE = [("taeo", "away"), ("taeo", "tired"), ("nari", "away"), ("haneul", "away"), ("haneul", "hurt"), ("mum", "away"), ("baek", "hurt"), ("baek", "tired")]
MAGENTA = {"dori", "baek"}

# Where the eyes are in each painting: left, right, and how far down.
EYES = {
    "taeo": (467, 562, 292), "nari": (462, 564, 287), "haneul": (459, 562, 294), "bada": (460, 562, 280),
    "ok": (472, 564, 331), "dori": (462, 562, 257), "minseo": (450, 550, 335),
    "mum": (470, 563, 288), "baek": (460, 566, 304), "nine": (457, 558, 236), "cha": (466, 567, 265),
    "gu": (453, 562, 324), "yul": (466, 563, 291),
}
HEAD = {who: ((left + right - WIDE) // 2, max(0, level - 270)) for who, (left, right, level) in EYES.items()}

blur = lambda image, by: cv2.GaussianBlur(image, (0, 0), by)
grey = lambda image: cv2.cvtColor(image.clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
box = lambda image, who: image[HEAD[who][1]:HEAD[who][1] + TALL, HEAD[who][0]:HEAD[who][0] + WIDE]
cell = lambda grid, at: grid[at // 4 * TALL:][:TALL, at % 4 * WIDE:][:, :WIDE]


def keyed(image, magenta):
    """How strongly each pixel is background."""
    image = image.astype(np.float32)
    b, g, r = image[..., 0], image[..., 1], image[..., 2]
    return np.minimum(r, b) - g if magenta else g - np.maximum(r, b)


def place(image, target):
    """Move, turn and scale an image a little so that it lies on the target."""
    sift = cv2.SIFT_create(3000)
    (ka, da), (kb, db) = (sift.detectAndCompute(grey(each), None) for each in (image, target))
    good = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < 0.75 * n.distance]
    a, b = np.float32([ka[m.queryIdx].pt for m in good]), np.float32([kb[m.trainIdx].pt for m in good])
    move, used = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=2.5)
    corners = np.float32([[[0, 0], [WIDE, TALL]]])
    off = np.abs(cv2.transform(corners, move) - corners).max()
    note = f"{int(used.sum())}/{len(good)} moved {off:.1f}"
    return cv2.warpAffine(image, move, target.shape[1::-1], flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), note


def recolour(image, target, where):
    """Fit the image's colours to the target's, learning from the pixels in `where`."""
    a, b = blur(image, 2)[where], blur(target, 2)[where]
    fit, *_ = np.linalg.lstsq(np.c_[a, np.ones(len(a))], b, rcond=None)
    return (image.reshape(-1, 3) @ fit[:3] + fit[3]).reshape(image.shape).clip(0, 255)


def cut(image, magenta):
    """Take the flat background away. Gives RGBA."""
    a = image[..., ::-1].astype(float) / 255
    k = keyed(image, magenta).astype(float) / 255
    edge = np.concatenate([k[:20].ravel(), k[:, :12].ravel(), k[:, -12:].ravel()])
    full = np.median(edge[edge > .3])
    alpha = 1 - np.clip((k - .06 * full) / (.74 * full), 0, 1)
    # The background is any patch of strong colour, down to the gaps between
    # strands of hair. Only the pixels beside it can be tinted.
    parts, _ = label(k > .32 * full)
    sizes = np.bincount(parts.ravel())
    sizes[0] = 0
    background = (sizes > 3)[parts]
    beside = distance_transform_edt(~background) < 7
    alpha = np.where(beside, alpha, 1)
    where = distance_transform_edt(beside, return_distances=False, return_indices=True)
    near = gaussian_filter(a[where[0], where[1]], (1.5, 1.5, 0))
    # Take the background's share out of each tinted pixel, then lean on the clean
    # colour next to it wherever too little of the pixel is left to trust.
    flat = np.median(a[background & (k > .9 * full)], axis=0)
    share = alpha[..., None]
    own = ((a - (1 - share) * flat) / np.maximum(share, .05)).clip(0, 1)
    c = np.where(beside[..., None], own * share ** 2 + near * (1 - share ** 2), a)
    tint = lambda x: np.minimum(x[..., 0], x[..., 2]) - x[..., 1] if magenta else x[..., 1] - np.maximum(x[..., 0], x[..., 2])
    extra = np.where(beside, np.clip(tint(c) - np.clip(tint(near), 0, .06), 0, 1), 0)
    for channel in (0, 2) if magenta else (1,):
        c[..., channel] -= extra
    if not magenta:  # green mixed into a warm edge turns it yellow-green
        warm = beside & (c[..., 0] > c[..., 2])
        c[..., 1] = np.where(warm, np.minimum(c[..., 1], .88 * c[..., 0] + .12 * c[..., 2]), c[..., 1])
    return (np.dstack([c.clip(0, 1), alpha]) * 255).round().astype("uint8")


def solid_part(head, magenta):
    return cv2.erode((keyed(head, magenta) <= 30).astype(np.uint8), np.ones((9, 9))) > 0


def matched(head, cells, solid):
    """Expressions, as [(name, picture)], in the place and colours of the painting they go on."""
    faces, notes = [], []
    for name, face in cells:
        face, note = place(face.astype(np.float32), head)
        alike = solid & (np.abs(blur(face, 3) - blur(head, 3)).max(2) < 30)
        faces.append((name, recolour(face, head, alike)))
        notes.append(f"{name} {note}")
    return faces, "; ".join(notes)


def strip_of(head, faces, eyes, solid):
    """The faces, four to a row, with only what changes; and where they go in the box."""
    # An oval round the face, from the eyes: from the middle of the forehead to under the chin.
    left, right, y = eyes
    x, apart = (left + right) / 2, right - left
    oval = np.zeros((TALL, WIDE), np.uint8)
    cv2.ellipse(oval, (round(x), round(y + apart * .55)), (round(apart * 1.12), round(apart * 1.62)), 0, 0, 360, 255, -1)
    # In it, whatever changes from face to face, as one smooth shape.
    change = np.max([np.abs(blur(face, 2.5) - blur(head, 2.5)).max(2) for _, face in faces], axis=0)
    marks = cv2.morphologyEx(((change > 24) & (oval > 0) & solid).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5)))
    points = np.argwhere(marks)[:, ::-1].astype(np.int32)
    shape = np.zeros((TALL, WIDE), np.uint8)
    cv2.fillConvexPoly(shape, cv2.convexHull(points), 255)
    shape = cv2.dilate(shape, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    shape = np.minimum(shape, cv2.dilate(oval, np.ones((9, 9))))
    soft = blur((np.clip((blur(shape.astype(np.float32), 6) / 255 - .1) / .8, 0, 1) * solid).astype(np.float32), 1)
    soft *= np.clip(np.minimum(np.arange(TALL), np.arange(TALL)[::-1]) / 16, 0, 1)[:, None]

    # A blink may land on any expression, so it only covers the eyes.
    lids = np.zeros((TALL, WIDE), np.uint8)
    for eye in (left, right):
        cv2.ellipse(lids, (round(eye), round(y)), (round(apart * .36), round(apart * .24)), 0, 0, 360, 255, -1)
    lids = blur(lids.astype(np.float32), 3) / 255

    rows, columns = np.where(soft > .01)
    l, r, t, b = max(0, columns.min() - 2), min(WIDE, columns.max() + 3), max(0, rows.min() - 2), min(TALL, rows.max() + 3)
    wide, high = r - l, b - t
    strip = np.zeros(((len(faces) + 3) // 4 * high, 4 * wide, 4), np.float32)
    for at, (name, face) in enumerate(faces):
        cover = lids * soft if name == "blink" else soft
        strip[at // 4 * high:][:high, at % 4 * wide:][:, :wide] = np.dstack([face, cover * 255])[t:b, l:r]
    return strip.round().clip(0, 255).astype(np.uint8), [int(v) for v in (l, t, wide, high)]


def lay(who, folder):
    """Every face of one person: a strip to lay over the painting, and where it goes."""
    sheet = cv2.imread(f"{folder}/{who}.png").astype(np.float32)
    head = box(sheet, who)
    solid = solid_part(head, who in MAGENTA)
    grid = cv2.resize(cv2.imread(f"{folder}/{who}-faces.png"), (4 * WIDE, 2 * TALL), interpolation=cv2.INTER_AREA)
    found = [(name, cell(grid, at)) for at, name in enumerate(NAMES)]
    if any(one == who for one, _ in MORE) and Path(f"{folder}/more-faces.png").exists():
        grid = cv2.resize(cv2.imread(f"{folder}/more-faces.png"), (4 * WIDE, 2 * TALL), interpolation=cv2.INTER_AREA)
        found += [(name, cell(grid, at)) for at, (one, name) in enumerate(MORE) if one == who]
    faces, notes = matched(head, found, solid)
    left, right, level = EYES[who]
    x, y = HEAD[who]
    strip, (l, t, wide, high) = strip_of(head, faces, (left - x, right - x, level - y), solid)
    cv2.imwrite(str(OUT / f"{who}-faces.webp"), strip, [cv2.IMWRITE_WEBP_QUALITY, 86])
    return [x + l, y + t, wide, high], notes


def make(who, folder):
    picture = cv2.imread(f"{folder}/{who}.png")
    Image.fromarray(cut(picture, who in MAGENTA)[:SHOWN], "RGBA").save(OUT / f"{who}.webp", quality=84, method=6)
    if not Path(f"{folder}/{who}-faces.png").exists():
        return f"{who}: no faces yet"
    face, notes = lay(who, folder)
    return f"{who}: eyes: {list(EYES[who])}, face: {face}  {notes}"


def make_best(who, folder):
    """Somebody in their best clothes. The head is matched, and the rest goes where it takes it."""
    plain, best = (cv2.imread(f"{folder}/{name}.png").astype(np.float32) for name in (who, f"best_{who}"))
    if best.shape != plain.shape:
        best = cv2.resize(best, plain.shape[1::-1], interpolation=cv2.INTER_AREA)
    left, right, level = EYES[who]
    apart = right - left
    face = np.zeros(plain.shape[:2], np.uint8)
    cv2.ellipse(face, (round((left + right) / 2), round(level + apart * .5)), (round(apart * 1.15), round(apart * 1.5)), 0, 0, 360, 255, -1)
    sift = cv2.SIFT_create(6000, contrastThreshold=.02)
    ka, da = sift.detectAndCompute(grey(best), cv2.dilate(face, np.ones((121, 121))))
    kb, db = sift.detectAndCompute(grey(plain), face)
    good = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < 0.8 * n.distance]
    a, b = np.float32([ka[m.queryIdx].pt for m in good]), np.float32([kb[m.trainIdx].pt for m in good])
    move, used = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=3)
    moved = cv2.warpAffine(best, move, plain.shape[1::-1], flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    off = np.abs(blur(moved, 3) - blur(plain, 3)).max(2)[face > 0].mean()
    Image.fromarray(cut(moved, who in MAGENTA)[:SHOWN], "RGBA").save(OUT / f"{who}-best.webp", quality=84, method=6)
    return f"{who}: {int(used.sum())}/{len(good)}, size {np.hypot(*move[0, :2]):.3f}, moved {move[0, 2]:.0f} {move[1, 2]:.0f}, face differs by {off:.1f}"


if __name__ == "__main__":
    if sys.argv[1] == "grid":
        folder, wanted = sys.argv[2], sys.argv[3:]
        for who in wanted:
            heads = [one for one, _ in MORE] if who == "more" else [who] * 8
            heads = [box(cv2.imread(f"{folder}/{one}.png"), one) for one in heads]
            cv2.imwrite(f"{folder}/{who}-grid.png", np.vstack([np.hstack(heads[:4]), np.hstack(heads[4:])]))
        sys.exit()
    OUT.mkdir(parents=True, exist_ok=True)
    if sys.argv[1] == "best":
        folder = sys.argv[2]
        with Pool(4) as pool:
            print(*pool.imap(partial(make_best, folder=folder), sys.argv[3:] or [each.stem[5:] for each in sorted(Path(folder).glob("best_*.png"))]), sep="\n")
        sys.exit()
    with Pool(4) as pool:
        for line in pool.imap(partial(make, folder=sys.argv[1]), sys.argv[2:] or list(EYES)):
            print(line)
