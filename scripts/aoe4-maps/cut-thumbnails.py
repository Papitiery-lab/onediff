"""
Cuts AoE IV map thumbnails out of captures of the game's map list (7 columns x 2 rows per capture, maps in alphabetical
order of their French name, as in the game) into public/aoe4/maps/<slug>.webp (220 px, WebP).

Usage: python3 scripts/aoe4-maps/cut-thumbnails.py capture.png "Altaï" [only-slug ...]
  - capture.png: one capture of the map list;
  - "Altaï": French name of the first map of the capture (top left), as listed in src/games/aoe4/maps/all-maps.ts;
  - only-slug: optional, writes only these maps (to replace the thumbnails that were hidden by the cursor).
Then set `thumb: true` for those maps in all-maps.ts.
The grid is found from the dark tiles on the lighter background, so captures may differ slightly in size and offset.
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TS = (ROOT / "src/games/aoe4/maps/all-maps.ts").read_text(encoding="utf-8")
# Maps in the game's order (all-maps.ts lists them as the game does: accented names such as "À flanc de falaise" last).
ORDER = re.findall(r'slug: "([^"]+)", en: "[^"]+", fr: "([^"]+)"', TS)


def runs(v, th, min_len=150):
    out, s = [], None
    for i, x in enumerate(list(v) + [0]):
        if x > th and s is None:
            s = i
        elif x <= th and s is not None:
            if i - s >= min_len:
                out.append((s, i))
            s = None
    return out


def main():
    capture, first, *only = sys.argv[1:]
    im = Image.open(capture).convert("RGB")
    dark = np.asarray(im).astype(int).sum(axis=2) < 120
    rows = runs(dark.mean(axis=1), 0.25)[:2]
    cols = runs(dark.mean(axis=0), 0.25, 200)
    # Tiles are about 229 px wide, 287.4 px apart: start from the first clean column.
    x0, size, pitch = cols[0][0], 229, 287.4
    start = next(i for i, m in enumerate(ORDER) if m[1] == first)
    out = ROOT / "public/aoe4/maps"
    for r, (y, _) in enumerate(rows):
        for c in range(7):
            i = start + r * 7 + c
            if i >= len(ORDER):
                return
            slug = ORDER[i][0]
            if only and slug not in only:
                continue
            x = round(x0 + c * pitch)
            tile = im.crop((x + 3, y + 3, x + size - 3, y + size - 3)).resize((220, 220), Image.LANCZOS)
            tile.save(out / f"{slug}.webp", "WEBP", quality=80, method=6)
            print(f"{ORDER[i][1]} -> {slug}.webp")


if __name__ == "__main__":
    main()
