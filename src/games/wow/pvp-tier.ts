/**
 * The PvP rating tiers of the game, from the rating: Combatant, Challenger, Rival, Duelist, Elite (from 2100, the top of the ladder).
 * Gladiator is a top-percentage title, not a rating, so it is not guessed here. Pure.
 */
export const PVP_TIERS = [
  { min: 0, color: "#a8a29e" },
  { min: 1400, color: "#cd7f32" },
  { min: 1600, color: "#c0c0c8" },
  { min: 1800, color: "#f6b52a" },
  { min: 2100, color: "#14c4b4" },
  { min: 2400, color: "#ff2f7d" },
] as const;

/** Index of the tier of a rating (0 Combatant … 5 Elite, 2400 and over). */
export const pvpTier = (rating: number): number => {
  let t = 0;
  for (let i = 0; i < PVP_TIERS.length; i++) if (rating >= PVP_TIERS[i].min) t = i;
  return t;
};
