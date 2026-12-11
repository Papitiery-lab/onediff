// Approximate share of ranked solo players at or above a rank ("Top X %"). Riot gives no exact ladder position for
// normal ranks, so this is the published distribution rounded: always shown as an estimate ("≈").
const TOP: Record<string, number[]> = {
  // Division IV, III, II, I
  IRON: [100, 99, 97, 95],
  BRONZE: [92, 87, 82, 76],
  SILVER: [70, 63, 57, 51],
  GOLD: [45, 39, 34, 29],
  PLATINUM: [25, 21, 18, 15.5],
  EMERALD: [13.5, 11.5, 9.5, 7.5],
  DIAMOND: [6, 4.5, 3.2, 2],
};
const APEX: Record<string, number> = { MASTER: 0.6, GRANDMASTER: 0.15, CHALLENGER: 0.03 };
const DIV: Record<string, number> = { IV: 0, III: 1, II: 2, I: 3 };

export function topPercent(tier: string, division: string): number | null {
  const t = tier.toUpperCase();
  if (t in APEX) return APEX[t];
  const row = TOP[t];
  return row ? (row[DIV[division] ?? 0] ?? null) : null;
}
