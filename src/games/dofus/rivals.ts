/**
 * The gears the computer wears in Kolizeum (data/rivals.json, made by scripts/dofus-rivals.mjs): what creators play in their videos, with the same exotic AP and MP for everybody.
 * Unlike the page of the builds seen in videos, what a video leaves out is filled by our own search: the name then says "+ 1DIFF".
 * Two are ours from end to end ("1DIFF"): Cra and Pandawa, whose gears seen in videos lost most of their fights in the hands of the computer.
 */
import type { GalleryBuild } from "./gallery";
import type { Build, Exo, Points, SlotId } from "./model";
import raw from "./data/rivals.json";

type Raw = { id: string; cls: string; el: ("str" | "int" | "cha" | "agi")[]; /** Nobody: ours from end to end. */ by?: string; yt?: string; at: string; t: [fr: string, en: string]; slots: Build["slots"]; points: Points; exo?: Partial<Record<SlotId, Exo>>; draco?: Build["draco"]; /** Places we filled. */ filled?: SlotId[]; /** We completed it. */ ours?: 1 };

/** The first of a class is the one the computer wears unless told otherwise: the one that wins most, else the latest. */
export const RIVALS: GalleryBuild[] = (raw as unknown as Raw[]).map((r) => {
  const by = !r.by ? "1DIFF" : r.ours ? `${r.by} + 1DIFF` : r.by;
  return {
    id: `r-${r.id}`, name: `${r.t[0]} (${by})`, en: `${r.t[1]} (${by})`, cls: r.cls, level: 200, roll: "max", scrolls: true,
    slots: r.slots, points: r.points, exo: r.exo, draco: r.draco, mode: { el: r.el },
    author: by, official: false, at: r.at, ...(r.by && { source: { creator: r.by, url: `https://www.youtube.com/watch?v=${r.yt}` } }),
  };
});
export const rivalsOf = (cls: string) => RIVALS.filter((b) => b.cls === cls);
