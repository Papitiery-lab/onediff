/**
 * The ONE place that names the current Pokémon Champions regulation. When the game moves to the next one
 * (Reg M-D ends 3 March 2027), change `REGULATION` here, then run `node scripts/pokemon-data.mjs` and follow
 * the checklist in docs or the PR that introduced this file.
 */
export const REGULATION = {
  /** Short name, as tournaments write it in their title. */
  code: "M-D",
  /** Showdown format suffix. */
  suffix: "regmd",
  /** First and last day (UTC) of the regulation. */
  from: "2026-12-02",
  to: "2027-03-03",
} as const;

/** Showdown format ids derived from the regulation. */
export const FORMATS = {
  double: `gen9championsvgc2026${REGULATION.suffix}`,
  solo: `gen9championsbss${REGULATION.suffix}`,
} as const;

/** True when a tournament name mentions the current regulation ("… Reg M-D", "MD Open"). */
export function isCurrentRegulationName(name: string): boolean {
  const letters = REGULATION.code.replace("-", "-?");
  return new RegExp(`\\b${letters}\\b`, "i").test(name);
}

/** Days left before the regulation ends (negative once over), from a given date. */
export function daysLeft(now: Date = new Date()): number {
  return Math.ceil((Date.parse(`${REGULATION.to}T23:59:59Z`) - now.getTime()) / 86_400_000);
}
