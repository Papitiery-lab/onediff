import heads from "./heads.json";
import marks from "./marks.json";
import type { Head, Mark } from "./read";

/** The heads of the 20 classes, men and women, 16 × 16 pixels each: what the tiles are compared with. Made by scripts/dofus-capture-data.mjs. */
export const HEADS: Head[] = heads.map((h) => ({ cls: h.c, px: Uint8Array.from(atob(h.p), (x) => x.charCodeAt(0)) }));
/** The shapes of the ten figures, as the game writes them. */
export const MARKS: Mark[] = marks.map((m) => ({ c: m.c, ratio: m.r, px: [...m.p].map((x) => (x.charCodeAt(0) - 35) / 91) }));
