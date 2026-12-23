# Garam is put together from layers, all in the space of garam.png, 1024 x 1536.
#
#   python3 tools/art/garam.py guides <folder>    makes the pictures to attach, from garam.png and bare.png
#
# Needs numpy, scipy, Pillow and opencv-python-headless.
import sys
from pathlib import Path
import cv2
import numpy as np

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
    for name, (wide, tall, *_) in list(CELLS.items())[1:]:
        across = 1536 // wide
        cv2.imwrite(f"{folder}/{name}-grid.png", grid([cell(garam, name)] * (across * 1024 // tall), across))


if __name__ == "__main__":
    guides(sys.argv[2])
