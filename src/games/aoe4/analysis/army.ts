import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";

/** Military units over time, from the training and death times of the aoe4world summary. */

/** Units that are not army: villagers, scouts, traders, fishing and transport boats, religious units. */
export const ECO_UNITS = /^(mounted_|gilded_)?villager$|^scout$|fishing_boat|trade_ship|^trader$|transport|imperial_official|^monk|^prelate|^imam|^shaman|^scholar|^khan$/;

export const isMilitary = (key: string) => !ECO_UNITS.test(key);

export type Life = { born: number; died: number | null };

/** Each military unit's life: training time, and death time if it died. */
export function militaryLives(p: SummaryPlayer): Life[] {
  const out: Life[] = [];
  for (const b of p.buildOrder) {
    if (b.type !== "Unit") continue;
    const key = itemKey(b.icon);
    if (!isMilitary(key)) continue;
    const born = [...b.finished].sort((a, c) => a - c);
    const died = [...b.destroyed].sort((a, c) => a - c);
    // The summary does not pair deaths with units: the first trained die first, which is close enough for counts.
    born.forEach((t, i) => out.push({ born: t, died: died[i] ?? null }));
  }
  return out;
}

/** Military units trained by a game time (seconds), whether they are still alive or not. */
export const trainedBy = (lives: Life[], t: number) => lives.filter((l) => l.born <= t).length;

/**
 * "Sets up, then strikes" (Martin, 22/12): a light military presence while the civ's engine goes up, then a real
 * army. Measured on the audit of 9 166 games: 6 military units or fewer trained by 7:00, then 15 or more by 10:00.
 */
export const SETUP_MAX_AT_7 = 6;
export const STRIKE_MIN_AT_10 = 15;
export function setupThenStrike(p: SummaryPlayer): boolean {
  const lives = militaryLives(p);
  return trainedBy(lives, 7 * 60) <= SETUP_MAX_AT_7 && trainedBy(lives, 10 * 60) >= STRIKE_MIN_AT_10;
}

export const aliveAt = (lives: Life[], t: number) => lives.filter((l) => l.born <= t && (l.died === null || l.died > t)).length;
