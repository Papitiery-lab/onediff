import { parseTime } from "@/games/aoe4/aoe4guides/timer-core";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";

/** Villagers on each resource at one moment of a build. */
export type EcoPoint = { t: number; food: number; wood: number; gold: number; stone: number };

const n = (v?: string) => {
  const m = v?.trim().match(/^\d{1,3}/);
  return m ? Number(m[0]) : 0;
};

/**
 * The economy a build describes, read from its steps (Martin, 23/12, after aoe4guides' chart): one point per step that
 * has a time and a count on a resource, in time order. Empty when fewer than three steps say it: no curve to draw.
 */
export function economyPoints(b: Pick<BuildOrder, "steps">): EcoPoint[] {
  const out: EcoPoint[] = [];
  for (const sec of b.steps) {
    for (const s of sec.steps) {
      const t = parseTime(s.time);
      const p = { food: n(s.food), wood: n(s.wood), gold: n(s.gold), stone: n(s.stone) };
      if (t === null || p.food + p.wood + p.gold + p.stone === 0) continue;
      out.push({ t, ...p });
    }
  }
  out.sort((a, b2) => a.t - b2.t);
  return out.length >= 3 ? out : [];
}
