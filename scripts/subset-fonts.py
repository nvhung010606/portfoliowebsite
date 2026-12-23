"""Rebuild assets/fonts/*.woff2 from the full Google Fonts files.

Only needed if you change the fonts or their character set:

    uv run --with fonttools --with brotli python scripts/subset-fonts.py
"""
import io
import re
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = Path(__file__).resolve().parent.parent / "assets/fonts"
LATIN = "".join(map(chr, [*range(0x20, 0x7F), *range(0xA0, 0x100)])) + "–—‘’“”•…−→↗€™"
AGENT = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36"}


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=30).read()


def source(family, script):
    css = fetch(f"https://fonts.googleapis.com/css2?family={family}").decode()
    url = re.search(rf"/\* {script} \*/.*?url\((.*?)\)", css, re.S)[1]
    return TTFont(io.BytesIO(fetch(url)))


def make(name, family, script="latin", text=LATIN, weights=None):
    font = source(family, script)
    options = subset.Options(hinting=False, notdef_outline=True)
    options.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "tnum", "cv11", "ss03", "case"]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=list(font.getBestCmap()) if text is None else map(ord, text))
    subsetter.subset(font)
    if weights:
        buffer = io.BytesIO()
        font.save(buffer)
        font = instancer.instantiateVariableFont(TTFont(buffer), {"wght": weights})
    font.flavor = "woff2"
    font.save(OUT / f"{name}.woff2")
    print(f"{name}: {(OUT / f'{name}.woff2').stat().st_size:,} bytes")


if __name__ == "__main__":
    make("inter", "Inter:wght@400..700", weights=(400, 700))
    make("inter-vi", "Inter:wght@400..700", "vietnamese", None, (400, 700))
