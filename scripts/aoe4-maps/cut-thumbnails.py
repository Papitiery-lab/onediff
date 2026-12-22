"""
Cuts AoE IV map thumbnails out of captures of the game's map list (7 columns x 2 rows per capture, maps in alphabetical
order of their French name, as in the game) into public/aoe4/maps/<slug>.webp (220 px, WebP).

Usage: python3 scripts/aoe4-maps/cut-thumbnails.py capture.png "Altaï" [only-slug ...]
  - capture.png: one capture of the map list;
  - "Altaï": French name of the first map of the capture (top left), as listed in src/games/aoe4/maps/all-maps.ts;
  - only-slug: optional, writes only these maps (to replace the thumbnails that were hidden by the cursor).
A capture of a filtered list (not in the game's full order): give the French names of the capture in order, separated by
"|", with "-" for a tile to skip: cut-thumbnails.py naval.png "Canal|Côté lac|-|..." danube-river.
A capture of a single map works too: python3 scripts/aoe4-maps/cut-thumbnails.py ascension.png "Ascension".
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
    single = im.width < 600
    if single:
        # One map: its tile is the block that differs from the page background (the name below is thin text).
        px = np.asarray(im).astype(int)
        off = np.abs(px - px[2, 2]).sum(axis=2) > 12
        (x, x1), (y, y1) = runs(off.mean(axis=0), 0.5, 150)[0], runs(off.mean(axis=1), 0.5, 150)[0]
        side = min(x1 - x, y1 - y)
        tile = im.crop((x + 5, y + 5, x + side - 5, y + side - 5)).resize((220, 220), Image.LANCZOS)
        slug = next(m[0] for m in ORDER if m[1] == first)
        tile.save(ROOT / "public/aoe4/maps" / f"{slug}.webp", "WEBP", quality=80, method=6)
        print(f"{first} -> {slug}.webp")
        return
    rows = runs(dark.mean(axis=1), 0.25)[:2]
    cols = runs(dark.mean(axis=0), 0.25, 150)
    # Tiles are about 229 px wide, 287.4 px apart: start from the first clean column.
    x0, size, pitch = cols[0][0], 229, 287.4
    if "|" in first:
        by_fr = {m[1]: m for m in ORDER}
        seq = [by_fr.get(n.strip(), ("-", "-")) for n in first.split("|")]
    else:
        start = next(i for i, m in enumerate(ORDER) if m[1] == first)
        seq = ORDER[start:]
    out = ROOT / "public/aoe4/maps"
    for r, (y, _) in enumerate(rows):
        for c in range(7):
            i = r * 7 + c
            if i >= len(seq):
                return
            slug = seq[i][0]
            if slug == "-" or (only and slug not in only):
                continue
            x = round(x0 + c * pitch)
            tile = im.crop((x + 3, y + 3, x + size - 3, y + size - 3)).resize((220, 220), Image.LANCZOS)
            tile.save(out / f"{slug}.webp", "WEBP", quality=80, method=6)
            print(f"{seq[i][1]} -> {slug}.webp")


if __name__ == "__main__":
    main()
