#!/usr/bin/env python3
"""Make assets/fonts again, with only the letters that the game uses.

    pip install fonttools brotli
    python3 tools/fonts.py

Run it after adding Korean to the story, a sign or a drawing: a syllable that
isn't in the font is shown in whatever Korean font the reader has. The fonts
come from npm, in the Fontsource packages.
"""
import glob
import io
import os
import re
import tarfile
import tempfile
import urllib.request

from fontTools import merge, subset
from fontTools.ttLib import TTFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "fonts")
VERSION = "5.3.1"
PUNCTUATION = set(map(ord, "©·×é–—‘’“”…−₩←↑→↓\u00a0"))
LATIN = set(range(0x20, 0x7F)) | PUNCTUATION


def package(name, folder):
    """Fetch a font, and return the start of its files' names."""
    with urllib.request.urlopen(f"https://registry.npmjs.org/@fontsource/{name}/-/{name}-{VERSION}.tgz") as reply:
        tarfile.open(fileobj=io.BytesIO(reply.read())).extractall(os.path.join(folder, name), filter="data")
    return os.path.join(folder, name, "package", "files", name)


def cut(source, letters, out, flavor=None):
    options = subset.Options()
    options.flavor = flavor
    options.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk"]
    options.notdef_outline = True
    font = subset.load_font(source, options)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=letters)
    cutter.subset(font)
    subset.save_font(font, out, options)


def main():
    files = glob.glob(os.path.join(ROOT, "assets/js/**/*.js"), recursive=True)
    files += [os.path.join(ROOT, name) for name in ("data/story.json", "index.html", "tools/art/places.py")]
    korean = set()
    for name in files:
        with open(name, encoding="utf-8") as file:
            korean |= set(map(ord, re.findall("[\uac00-\ud7a3]", file.read())))

    with tempfile.TemporaryDirectory() as folder:
        # Do Hyeon's Korean comes in a hundred pieces. Take what's needed from each, and join them.
        start = package("do-hyeon", folder)
        pieces = [os.path.join(folder, "latin.ttf")]
        cut(f"{start}-latin-400-normal.woff2", LATIN, pieces[0])
        needed = (korean | PUNCTUATION) - set(TTFont(pieces[0]).getBestCmap())
        for source in sorted(glob.glob(f"{start}-[0-9]*-400-normal.woff2")):
            here = needed & set(TTFont(source).getBestCmap())
            if here:
                pieces.append(os.path.join(folder, f"{len(pieces)}.ttf"))
                cut(source, here, pieces[-1])
                needed -= here
        font = merge.Merger(options=merge.Options(drop_tables=["GSUB", "GPOS", "vhea", "vmtx", "VORG", "GDEF", "BASE"])).merge(pieces)
        font.flavor = "woff2"
        font.save(os.path.join(OUT, "do-hyeon.woff2"))
        print(f"{len(korean)} syllables. Do Hyeon doesn't have: {' '.join(map(chr, sorted(needed))) or 'nothing'}")

        start = package("hahmlet", folder)
        for weight in (400, 600):
            cut(f"{start}-latin-{weight}-normal.woff2", LATIN, os.path.join(OUT, f"hahmlet-{weight}.woff2"), "woff2")
        cut(f"{package('diphylleia', folder)}-latin-400-normal.woff2", LATIN, os.path.join(OUT, "diphylleia.woff2"), "woff2")


if __name__ == "__main__":
    main()
