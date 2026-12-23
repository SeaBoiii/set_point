"""Make the game's files from paintings of places.

    python3 tools/art/places.py <folder of <id>.png>

Writes assets/art/places/<id>.webp (1536 x 1024) and small/<id>.webp (720 x 480).
Needs Pillow. Remember CACHE in sw.js.
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "assets/art/places"
(OUT / "small").mkdir(parents=True, exist_ok=True)

for source in sorted(Path(sys.argv[1]).glob("*.png")):
    art = Image.open(source).convert("RGB")
    if art.size != (1536, 1024):
        print(f"{source.name} is {art.size}, so it's resized")
        art = art.resize((1536, 1024), Image.LANCZOS)
    art.save(OUT / f"{source.stem}.webp", quality=80, method=6)
    art.resize((720, 480), Image.LANCZOS).save(OUT / "small" / f"{source.stem}.webp", quality=74, method=6)
    print(source.stem, (OUT / f"{source.stem}.webp").stat().st_size // 1024, "KB")
