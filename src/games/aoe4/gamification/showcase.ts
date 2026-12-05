import type { TierProgress } from "@/core/gamification/tiers";

/**
 * The showcase at the top of the profile (Martin, 05/12): a few of the player's badges, the highest
 * tiers and the rarest first, so the best of the collection shows without scrolling.
 */

export type ShowcaseItem = {
  id: string;
  /** Emblem glyph, or null for a civ mastery (its ribbon medal). */
  glyph: string | null;
  tier: string | null;
  level: number;
  /** Badge name ("Cav Enjoyer", "Dynastie Jin") and the step reached ("Or"), if any. */
  name: string;
  step: string | null;
  score: number;
};

const TIER_RANK: Record<string, number> = { bronze: 1, silver: 2, gold: 3, platinum: 4, diamond: 5, conqueror: 6 };

/** Rarity of the badges without tiers, on the same scale as the tiers (Or = 30, Diamant = 50). */
export const RARITY: Record<string, number> = {
  killer: 45,
  pillar: 42,
  exotic: 38,
  out_meta: 35,
  no_life: 32,
  progress: 30,
  one_trick: 28,
  daddy: 25,
  night_owl: 24,
  weekend_warrior: 22,
  slave: 20,
  casual: 15,
};

export const SHOWCASE_SIZE = 6;
/** Civ masteries in the showcase at most, so it keeps a mix of badges. */
const MAX_MASTERIES = 2;

export function tierScore(p: Pick<TierProgress, "tier" | "level">): number {
  if (!p.tier) return 0;
  return 10 * (TIER_RANK[p.tier.key] ?? 0) + 10 * (p.level - 1);
}

/** The best items: highest score first; masteries one point under a style badge of the same tier. */
export function pickShowcase(items: ShowcaseItem[], size = SHOWCASE_SIZE): ShowcaseItem[] {
  const sorted = items.filter((i) => i.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const out: ShowcaseItem[] = [];
  let masteries = 0;
  for (const i of sorted) {
    if (out.length >= size) break;
    if (i.glyph === null) {
      if (masteries >= MAX_MASTERIES) continue;
      masteries++;
    }
    out.push(i);
  }
  return out;
}
