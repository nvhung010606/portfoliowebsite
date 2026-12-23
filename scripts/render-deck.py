"""Turn a deck PDF into the slide images the page shows.

    python3 scripts/render-deck.py otis _source/decks/Otis_Pitch_Deck.pdf

Writes assets/decks/<id>/01.webp … (2880 px wide, sharp full screen on a Retina display)
and assets/decks/<id>/small/01.webp … (1440 px, for phones). Then add or update the deck's
block in index.html (data-deck, data-slides, data-ratio).
Needs poppler (`brew install poppler`) and Pillow (`pip3 install pillow`).
"""
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

LARGE, SMALL = 2880, 1440

deck, pdf = sys.argv[1], sys.argv[2]
out = Path(__file__).resolve().parent.parent / "assets/decks" / deck
(out / "small").mkdir(parents=True, exist_ok=True)
for old in out.rglob("*.webp"):
    old.unlink()
total = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True, check=True).stdout)[1])


def render(number):
    with tempfile.TemporaryDirectory() as tmp:
        # drawn at 1.5x and scaled down, so thin lines and small type stay crisp
        subprocess.run(["pdftoppm", "-f", str(number), "-l", str(number), "-singlefile", "-scale-to-x", str(LARGE * 3 // 2),
                        "-scale-to-y", "-1", pdf, f"{tmp}/page"], check=True)
        image = Image.open(f"{tmp}/page.ppm").convert("RGB")
    for width, folder, quality in ((LARGE, out, 88), (SMALL, out / "small", 86)):
        copy = image.resize((width, round(width * image.height / image.width)), Image.LANCZOS)
        copy.save(folder / f"{number:02d}.webp", quality=quality, method=4, use_sharp_yuv=True)


with ThreadPoolExecutor(3) as pool:
    list(pool.map(render, range(1, total + 1)))
for folder in (out, out / "small"):
    print(f"{deck}: {total} slides in {folder.name}, {sum(f.stat().st_size for f in folder.glob('*.webp')) / 1e6:.1f} MB")
