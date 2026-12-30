import type { GalleryBuild } from "./gallery";
import type { CapKey } from "./model";

/** The builds of 1DIFF, the same for every visitor (data/starters.json): what they are for, read in their id. */
export const KINDS = ["damage", "crit", "mobile", "ap12", "distance", "retrait", "tank"] as const;
export type Kind = (typeof KINDS)[number];
/** Levels to choose from. A build made for a class at 199 stands with those of 200. */
export const LEVELS = [200, 150, 100] as const;

const READ = new RegExp(`-(${KINDS.join("|")})-(str|int|cha|agi)-\\d+$`);
const step = (level: number) => LEVELS.find((l) => level >= l - 1) ?? 100;

/** The example of a kind, an element and a level, the one made for the class before the one for all. */
export function exampleOf(builds: readonly GalleryBuild[], cls: string, kind: Kind, cap: CapKey, level: number): GalleryBuild | undefined {
  const fit = builds.filter((b) => { const m = READ.exec(b.id); return m?.[1] === kind && m[2] === cap && step(b.level) === level && (!b.cls || b.cls === cls); });
  return fit.find((b) => b.cls) ?? fit[0];
}

/** Among our builds, the one that shows an element best: made for the class first, then the highest level, then the hardest hitting. */
export function sampleFor(builds: readonly GalleryBuild[], cls: string, cap: CapKey): GalleryBuild | undefined {
  const kinds = ["-damage-", "-mobile-", "-crit-"];
  const rank = (b: GalleryBuild) => (b.cls === cls ? 1e6 : 0) + b.level * 10 - kinds.findIndex((k) => b.id.includes(k));
  return builds
    .filter((b) => (!b.cls || b.cls === cls) && b.mode?.el?.length === 1 && b.mode.el[0] === cap && kinds.some((k) => b.id.includes(k)))
    .sort((a, b) => rank(b) - rank(a))[0];
}
