import type { ItemBonus } from "./sim";
import type { BuilderChampion } from "./team";

/**
 * A rough profile of a champion, read from its ability text and stats: which kind of items suit it.
 * Not a meta pick (no source gives item picks for free): items are sorted by how well their stats fit.
 */
export type Profile = "ap" | "ad" | "tank";

export function championProfile(c: Pick<BuilderChampion, "abilityEn" | "stats" | "traits">): Profile {
  const text = c.abilityEn ?? "";
  const ap = (text.match(/\bAP\b|scaleAP|magic damage|ability power/gi) ?? []).length;
  const ad = (text.match(/\bAD\b|scaleAD|physical damage|attack damage/gi) ?? []).length;
  const tankish = /shield|taunt|damage reduction|durab|heal/i.test(text) && ap + ad === 0;
  const hp = c.stats?.hp ?? 0;
  const dmg = c.stats?.damage ?? 0;
  if (tankish || (hp >= 800 && dmg <= 55 && ap + ad === 0)) return "tank";
  if (ap > ad) return "ap";
  if (ad > ap) return "ad";
  // No hint in the text: low mana cost abilities with a big attack are attackers.
  return dmg >= 60 ? "ad" : "ap";
}

const WEIGHTS: Record<Profile, Partial<Record<keyof ItemBonus, number>>> = {
  ap: { AP: 1, AS: 0.2, Health: 0.1 },
  ad: { AD: 100, AS: 0.8, Health: 0.1 },
  tank: { Armor: 1, MagicResist: 1, Health: 0.1 },
};

/** How well an item's numbers fit a profile (higher is better). */
export function itemFit(profile: Profile, bonus: ItemBonus): number {
  const w = WEIGHTS[profile];
  return Object.entries(bonus).reduce((sum, [k, v]) => sum + (w[k as keyof ItemBonus] ?? 0) * (v as number), 0);
}
