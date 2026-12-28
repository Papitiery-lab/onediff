import type { Catalog } from "../catalog-lite";
import type { GalleryBuild } from "../gallery";
import type { Build } from "../model";
import { usable, type Hero } from "./duel";
import { sheetOf } from "./sheet";
import { spellsOf, weaponOf } from "./spells";

export type AnyBuild = Build | GalleryBuild;
/** A player of the training: a class and the gear it wears, by its id ("" for none). */
export type Fighter = { cls: string; buildId: string; sex?: "m" | "f" };
/** What a Kolizeum training is made of. `arena`: null for the plain field. `skill`: how well the computer plays, see `think`. */
export type Setup = { me: Fighter; foe: Fighter; arena: number | null; skill: number };

/** What a fighter brings into the fight. */
export function heroOf({ cls, buildId }: Fighter, builds: ReadonlyMap<string, AnyBuild>, cat: Catalog): Hero {
  const build = builds.get(buildId) ?? null;
  const weapon = build?.slots.weapon != null ? weaponOf(cat.itemById.get(build.slots.weapon), build.forged) : null;
  const sheet = sheetOf(build && { ...build, cls }, cat);
  const known = spellsOf(cat.classBySlug.get(cls)?.i ?? 0).filter((s) => usable(s) && s.level <= (sheet.atk.level ?? 200));
  return { cls, sheet, spells: [...known, ...(weapon && usable(weapon) ? [weapon] : [])] };
}

/** An opponent at random: another class than last time, with a gear of the closest level. */
export function randomFoe(builds: AnyBuild[], classes: string[], level: number, not: string, roll: () => number): Fighter {
  const one = <T,>(l: T[]) => l[Math.min(l.length - 1, Math.floor(roll() * l.length))];
  const cls = one(classes.filter((c) => c !== not));
  const fit = builds.filter((b) => !b.cls || b.cls === cls);
  const gap = Math.min(...fit.map((b) => Math.abs(b.level - level)));
  return { cls, buildId: one(fit.filter((b) => Math.abs(b.level - level) === gap))?.id ?? "", sex: roll() < 0.5 ? "m" : "f" };
}
