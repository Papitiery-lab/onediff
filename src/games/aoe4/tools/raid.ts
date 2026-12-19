/**
 * « Ce raid vaut-il le coup ? » (Martin, 18/12, idea from Academix's raid cost calculator). A simple, explained
 * estimate: what the raid took from the other side against what it cost you.
 *  - A villager killed: its 50 food, plus what it would have gathered until a new one works (20 s of training and
 *    about 15 s to walk to the resource).
 *  - Villagers that stopped working (fled, garrisoned): what they did not gather meanwhile.
 *  - The raid's cost: the resources of the units you lost.
 */
export const VILLAGER_COST = 50;
/** Seconds before a replacement works: 20 s of training, about 15 s of walking. */
export const REPLACE_SECONDS = 35;
/** Resources a villager gathers per minute, walks included (base rates, no upgrades: tools/eco.ts). */
export const GATHER_PER_MINUTE = 40;

export type RaidInput = { killed: number; idleVillagers: number; idleSeconds: number; lostValue: number };
export type RaidValue = { killedValue: number; idleValue: number; damage: number; cost: number; verdict: "worth" | "even" | "costly" };

export function raidValue({ killed, idleVillagers, idleSeconds, lostValue }: RaidInput): RaidValue {
  const perSecond = GATHER_PER_MINUTE / 60;
  const killedValue = Math.round(killed * (VILLAGER_COST + REPLACE_SECONDS * perSecond));
  const idleValue = Math.round(idleVillagers * idleSeconds * perSecond);
  const damage = killedValue + idleValue;
  const cost = Math.round(lostValue);
  const verdict = damage > cost * 1.2 ? "worth" : cost > damage * 1.2 ? "costly" : "even";
  return { killedValue, idleValue, damage, cost, verdict };
}
