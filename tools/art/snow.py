# Mid-River in the first snow. It's the painting of Mid-River in the spring
# (end_low), with the warmth taken out and the blossom turned to snow.
#
#   python3 tools/art/snow.py    makes assets/art/places/river.webp, and the small one
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

PLACES = Path(__file__).parents[2] / "assets/art/places"


def snowed(picture):
    lab = cv2.cvtColor(picture.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    light, a, b = cv2.split(lab)
    blossom = np.clip((a - 6) / 16, 0, 1) * np.clip((light - 45) / 25, 0, 1)
    # The train and the trees keep their green.
    green = cv2.GaussianBlur(np.clip((-a - 3) / 9, 0, 1), (0, 0), 7)
    keep = 0.17 + 0.75 * green
    dark = np.clip((75 - light) / 45, 0, 1)
    light = light + blossom * (97 - light) * 0.72
    light = np.where(light > 40, light + (100 - light) * 0.1, light)
    a = a * keep * (1 - blossom * 0.9) + 0.4
    b = b * keep * (1 - blossom * 0.9) - 3 - 7 * dark * (1 - green)
    out = cv2.cvtColor(cv2.merge([np.clip(light, 0, 100), a, b]).astype(np.float32), cv2.COLOR_LAB2RGB)
    return np.clip(out * 255, 0, 255).astype(np.uint8)


if __name__ == "__main__":
    for folder, quality in ((PLACES, 84), (PLACES / "small", 70)):
        Image.fromarray(snowed(np.array(Image.open(folder / "end_low.webp").convert("RGB")))).save(folder / "river.webp", quality=quality, method=6)
