# The painted edge where a picture runs out into the page: assets/art/wash.webp.
#
#   python3 tools/art/wash.py
#
# Only its transparency counts. The style sheet uses it as a mask, and fills it with
# whatever colour the page is, so the same edge does for day and night. It repeats
# from side to side without a join.
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

WIDE, TALL = 1200, 72
rng = np.random.default_rng(58)


def ripple(waves, roll):
    """A line that wanders, and comes back to where it started."""
    x = np.arange(WIDE) / WIDE * 2 * np.pi
    return sum(rng.normal() * np.cos(k * x + rng.uniform(0, 2 * np.pi)) / k ** roll for k in waves)


def grain(size):
    """Paper, that repeats from side to side."""
    noise = rng.normal(size=(TALL, WIDE)).astype(np.float32)
    noise = cv2.GaussianBlur(np.hstack([noise] * 3), (0, 0), size)[:, WIDE:2 * WIDE]
    return noise / noise.std()


edge = ripple(range(2, 9), .55)
edge = edge / np.abs(edge).max() * 11
edge += ripple(range(12, 40), .8) * 1.6
depth = np.arange(TALL)[:, None] - (TALL * .5 + edge)  # how far into the page
paper = grain(1.2) * .5 + grain(5) * 1.3
body = np.clip((depth + paper) / 3.2 + .5, 0, 1)
# A thin wash above it, where the water ran further than the paint.
rise = ripple(range(2, 12), .5)
rise = 13 + rise / np.abs(rise).max() * 7
wash = np.clip((depth + grain(4) * 1.2 + rise) / 3.5, 0, 1) * .42
alpha = np.maximum(body, wash)
alpha[-10:] = np.maximum(alpha[-10:], np.linspace(.2, 1, 10)[:, None])
alpha[-3:] = 1
alpha[:4] *= np.linspace(0, 1, 4)[:, None]
out = np.dstack([np.zeros((TALL, WIDE, 3)), alpha * 255]).round().astype(np.uint8)
Image.fromarray(out, "RGBA").save(Path(__file__).parents[2] / "assets/art/wash.webp", quality=1, alpha_quality=60, method=6)
