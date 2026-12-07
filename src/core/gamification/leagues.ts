/**
 * Leagues of every game on one scale (Martin, 07/12/2026: "quelle que soit ma file, quel que soit le jeu,
 * je gagne des points à chaque montée de ligue"). A game maps its own leagues to the six tiers of the badge
 * engine (bronze → conqueror) and a division count inside the tier; the tiers pay the same 1Coins as any
 * badge tier, once, and each new division a little more. A league reached is kept: going back down takes
 * nothing away, and climbing again pays nothing twice.
 */
export const LEAGUE_TIERS = ["bronze", "silver", "gold", "platinum", "diamond", "conqueror"] as const;
export type LeagueTier = (typeof LEAGUE_TIERS)[number];

/** Badges whose step only ever goes up (the best league or habit level reached). */
export const MONOTONE_BADGE = /^(league|habit):/;

/** A step "platinum-2": the tier and the division count inside it (1 when none). */
export function parseStep(step: string): { tier: LeagueTier; n: number } | null {
  const m = step.match(/^(bronze|silver|gold|platinum|diamond|conqueror)(?:-(\d+))?$/);
  return m ? { tier: m[1] as LeagueTier, n: Number(m[2] ?? 1) } : null;
}

/** Position of a step on the ladder, to tell which one is higher. */
export function stepRank(step: string): number {
  const p = parseStep(step);
  return p ? LEAGUE_TIERS.indexOf(p.tier) * 100 + p.n : -1;
}

/** The highest of several steps, or null when there is none. */
export function bestStep(steps: (string | null | undefined)[]): string | null {
  let best: string | null = null;
  for (const s of steps) if (s && stepRank(s) > (best ? stepRank(best) : -1)) best = s;
  return best;
}
