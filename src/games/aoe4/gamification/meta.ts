import { bracketsFor, tierOf, MIN_GAMES as TIER_MIN_GAMES, type Tier } from "@/games/aoe4/aoe4world/stats";
import type { CivStat } from "@/games/aoe4/aoe4world/types";

/**
 * Meta badges for AoE IV (ideas of Martin, 05/12/2026), always read against the tier list of the
 * player's own level in each queue (aoe4world civ stats by Elo bracket):
 * - Metaslave Killer: more wins than losses against S-tier civs;
 * - Metaslave: almost only S-tier civs in a queue;
 * - Exotique: a favourite civ that few players pick;
 * - Out Meta: a favourite civ at the bottom of the tier list.
 * Texts live in messages/*.json (Aoe4Gamification.meta); this file returns keys and numbers.
 */

/** One recent game: the stats mode it belongs to (rm_solo, rm_2v2, qm_3v3…), my civ, the result, the enemy civs. */
export type MetaGame = { mode: string; civ: string; won: boolean | null; enemies: string[] };

/** What the tier list of one mode at the player's level says about each civ. */
export type CivMeta = { tier: Tier; pickRate: number };
export type MetaByMode = Map<string, Map<string, CivMeta>>;

export type MetaDetailId = "versusS" | "sShare" | "rarePick" | "noRarePick" | "lowTier" | "noLowTier";

export type MetaBadge = {
  key: "killer" | "slave" | "exotic" | "out_meta";
  earned: boolean;
  progress: number;
  /** Message id under Aoe4Gamification.meta.detail, with its values. */
  detail: { id: MetaDetailId; values: Record<string, string | number> };
};

export const KILLER_MIN_GAMES = 5;
export const SLAVE_MIN_GAMES = 10;
export const SLAVE_SHARE = 0.8;
/** Under 3 % of the picks at the player's level (Martin, 22/12: 2 % left almost no civ). */
export const EXOTIC_PICK_RATE = 3;
export const FAVOURITES = 3;
export const FAVOURITE_MIN_GAMES = 5;

/** Kind of game (rm_1v1, rm_2v2, qm_3v3…) to the civ stats mode of aoe4world. */
export const statsModeOf = (kind: string) => (kind === "rm_1v1" ? "rm_solo" : kind);

/** The Elo bracket of a rating in a mode ("1000-1199", ">1400"), the most precise one. */
export function bracketOf(mode: string, rating: number | undefined): string | undefined {
  if (rating === undefined) return undefined;
  let best: string | undefined;
  for (const b of bracketsFor(mode)) {
    const m = b.match(/^(<|>)?(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const [, sign, a, z] = m;
    const lo = sign === "<" ? -Infinity : Number(a);
    const hi = sign === ">" ? Infinity : sign === "<" ? Number(a) : Number(z);
    if (rating >= lo && rating <= hi && (!best || lo > -Infinity)) best = b;
  }
  return best;
}

/** Tier and pick rate of each civ from one stats response (civs with too few games are left out). */
export function civMeta(stats: CivStat[]): Map<string, CivMeta> {
  return new Map(
    stats
      .filter((s) => s.games_count >= TIER_MIN_GAMES)
      .map((s) => [s.civilization, { tier: tierOf(s.win_rate), pickRate: s.pick_rate ?? 100 }] as [string, CivMeta]),
  );
}

const tierIn = (meta: MetaByMode, mode: string, civ: string) => meta.get(mode)?.get(civ);

export function metaBadges(games: MetaGame[], meta: MetaByMode): MetaBadge[] {
  // Metaslave Killer: games against at least one S-tier enemy civ.
  const vsS = games.filter((g) => g.won !== null && g.enemies.some((e) => tierIn(meta, g.mode, e)?.tier === "S"));
  const wins = vsS.filter((g) => g.won).length;
  const killer: MetaBadge = {
    key: "killer",
    earned: vsS.length >= KILLER_MIN_GAMES && wins > vsS.length - wins,
    progress: vsS.length === 0 ? 0 : Math.min(1, (wins / Math.max(1, vsS.length - wins + 1)) * Math.min(1, vsS.length / KILLER_MIN_GAMES)),
    detail: { id: "versusS", values: { wins, games: vsS.length } },
  };

  // Metaslave: in one queue, at least 80 % of the games with a civ that is S-tier at the player's level.
  const byMode = new Map<string, MetaGame[]>();
  for (const g of games) byMode.set(g.mode, [...(byMode.get(g.mode) ?? []), g]);
  let bestShare = 0;
  let bestMode = "";
  let bestCount = 0;
  for (const [mode, list] of byMode) {
    if (list.length < SLAVE_MIN_GAMES) continue;
    const s = list.filter((g) => tierIn(meta, mode, g.civ)?.tier === "S").length;
    if (s / list.length > bestShare) [bestShare, bestMode, bestCount] = [s / list.length, mode, list.length];
  }
  const slave: MetaBadge = {
    key: "slave",
    earned: bestShare >= SLAVE_SHARE,
    progress: Math.min(1, bestShare / SLAVE_SHARE),
    detail: { id: "sShare", values: { share: Math.round(bestShare * 100), mode: bestMode, games: bestCount } },
  };

  // Favourite civs, each read in the queue where the player plays it most.
  const favs = favourites(games);
  const exoticCiv = favs.find((f) => (tierIn(meta, f.mode, f.civ)?.pickRate ?? 100) < EXOTIC_PICK_RATE);
  const exotic: MetaBadge = {
    key: "exotic",
    earned: !!exoticCiv,
    progress: exoticCiv ? 1 : 0,
    detail: exoticCiv
      ? { id: "rarePick", values: { civ: exoticCiv.civ, pick: Math.round((tierIn(meta, exoticCiv.mode, exoticCiv.civ)?.pickRate ?? 0) * 10) / 10 } }
      : { id: "noRarePick", values: {} },
  };
  const outCiv = favs.find((f) => tierIn(meta, f.mode, f.civ)?.tier === "D");
  const outMeta: MetaBadge = {
    key: "out_meta",
    earned: !!outCiv,
    progress: outCiv ? 1 : 0,
    detail: outCiv ? { id: "lowTier", values: { civ: outCiv.civ } } : { id: "noLowTier", values: {} },
  };
  return [killer, slave, exotic, outMeta];
}

/** The player's most played civs (at least a few games each), with the queue where each is played most. */
export function favourites(games: MetaGame[]): { civ: string; mode: string; games: number }[] {
  const by = new Map<string, Map<string, number>>();
  for (const g of games) {
    const m = by.get(g.civ) ?? new Map<string, number>();
    m.set(g.mode, (m.get(g.mode) ?? 0) + 1);
    by.set(g.civ, m);
  }
  return [...by]
    .map(([civ, modes]) => {
      const total = [...modes.values()].reduce((a, b) => a + b, 0);
      const [mode] = [...modes].sort((a, b) => b[1] - a[1])[0];
      return { civ, mode, games: total };
    })
    .filter((f) => f.games >= FAVOURITE_MIN_GAMES)
    .sort((a, b) => b.games - a.games)
    .slice(0, FAVOURITES);
}
