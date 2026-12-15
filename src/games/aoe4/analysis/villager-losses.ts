import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";
import { isVillagerKey } from "./unit-kinds";

/**
 * Villagers deleted on purpose are not losses (Martin, 14/12). Past ~100 villagers, players
 * delete a batch at once to free population for the army: on 1 900 games of patch 17.1, a
 * median of 18 villagers dying within the same 3 seconds, with 104 alive, at 32:40 (a third
 * of them before 30:00). A raid or a volley rarely kills that many at once, so a death counts
 * unless it falls in such a batch: DELETE_BURST or more villagers within DELETE_WINDOW seconds
 * while the player had DELETE_ALIVE or more alive. Villagers sent to fight still count.
 */
export const DELETE_BURST = 10;
export const DELETE_WINDOW = 3;
export const DELETE_ALIVE = 90;

const villagerItems = (p: SummaryPlayer) => p.buildOrder.filter((b) => b.type === "Unit" && isVillagerKey(itemKey(b.icon)));

/** Time spans of villagers deleted on purpose. */
export function villagerDeletions(p: SummaryPlayer): { from: number; to: number }[] {
  const items = villagerItems(p);
  const born = items.flatMap((b) => (b.constructed.length ? b.constructed : b.finished)).sort((a, b) => a - b);
  const dead = items.flatMap((b) => b.destroyed).filter((t) => t > 0).sort((a, b) => a - b);
  const out: { from: number; to: number }[] = [];
  let i = 0;
  while (i < dead.length) {
    let j = i;
    while (j < dead.length && dead[j] - dead[i] <= DELETE_WINDOW) j++;
    const alive = born.filter((t) => t <= dead[i]).length - i;
    if (j - i >= DELETE_BURST && alive >= DELETE_ALIVE) {
      out.push({ from: dead[i], to: dead[j - 1] });
      i = j;
    } else i++;
  }
  return out;
}

/** True for a villager death of this player that counts as a loss (in the game, not deleted). */
export function villagerLossFilter(p: SummaryPlayer): (t: number) => boolean {
  const spans = villagerDeletions(p);
  return (t) => t > 0 && !spans.some((s) => t >= s.from && t <= s.to);
}

/** Villager death times of this player that count as losses. */
export function countedVillagerDeaths(p: SummaryPlayer): number[] {
  const keep = villagerLossFilter(p);
  return villagerItems(p).flatMap((b) => b.destroyed).filter(keep).sort((a, b) => a - b);
}
