import type { Draft } from "./aoe2cm/draft";
import { LP_CIVS, type TournamentPage } from "./liquipedia/tournament";

/**
 * Pro tier list: civilizations of recent tournaments, scored on how often pros play them,
 * how often they ban them (or snipe them) in drafts, and how often they win with them.
 */

export type ProCivRow = {
  civ: string;
  played: number;
  wins: number;
  banned: number;
  picked: number;
  /** Win rate pulled towards 50 % when a civ has few games (5 wins and 5 losses added). */
  adjustedWinRate: number;
  score: number;
  tier: "S" | "A" | "B" | "C" | "D";
};

export type ProMeta = { rows: ProCivRow[]; games: number; drafts: number };

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Share of the ranking each tier takes, from the top. */
const TIER_CUTS: [ProCivRow["tier"], number][] = [
  ["S", 0.12],
  ["A", 0.32],
  ["B", 0.62],
  ["C", 0.85],
  ["D", 1],
];

/** Same name whatever the case or the spaces ("Dry Arabia" = "dry arabia"). */
export const mapKey = (name: string | null) => (name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * `maps` keeps only the games played on those maps (land, hybrid or water maps). Drafts do not say which map
 * they were for, so with `maps` the list rests on games alone.
 */
export function proMeta(tournaments: TournamentPage[], drafts: Draft[], maps?: (name: string | null) => boolean): ProMeta {
  if (maps) drafts = [];
  const rows = new Map<string, { played: number; wins: number; banned: number; picked: number }>();
  const row = (civ: string) => {
    let r = rows.get(civ);
    if (!r) rows.set(civ, (r = { played: 0, wins: 0, banned: 0, picked: 0 }));
    return r;
  };
  let games = 0;
  for (const t of tournaments)
    for (const s of t.stages)
      for (const g of s.groups)
        for (const m of g.matches)
          for (const game of m.games) {
            if (!game.winner) continue;
            if (maps && !maps(game.map)) continue;
            games++;
            game.civs.forEach((code, i) => {
              const civ = code ? LP_CIVS[code] : undefined;
              if (!civ) return;
              const r = row(civ);
              r.played++;
              if (game.winner === i + 1) r.wins++;
            });
          }
  for (const d of drafts) {
    for (const c of new Set([...d.bans[0], ...d.bans[1]])) row(c).banned++;
    for (const c of new Set([...d.picks[0], ...d.picks[1]])) row(c).picked++;
  }

  const maxPlayed = Math.max(1, ...[...rows.values()].map((r) => r.played));
  // Presence in the draft: a civ sniped after being picked is picked AND banned (never played), so it is
  // the draft that shows how much pros want it. Picks and bans both count, over the best civ's total.
  const maxPresence = Math.max(1, ...[...rows.values()].map((r) => r.picked + r.banned));
  const hasDrafts = drafts.length > 0;
  const scored = [...rows].map(([civ, r]) => {
    const adjustedWinRate = (r.wins + 5) / (r.played + 10);
    // 40 % → 0, 60 % → 1: pro win rates rarely leave that band.
    const win = clamp((adjustedWinRate - 0.4) / 0.2);
    const play = r.played / maxPlayed;
    const presence = (r.picked + r.banned) / maxPresence;
    const score = hasDrafts ? 0.2 * play + 0.45 * presence + 0.35 * win : 0.5 * play + 0.5 * win;
    return { civ, ...r, adjustedWinRate, score };
  });
  scored.sort((a, b) => b.score - a.score || b.played - a.played);
  const n = scored.length;
  const out: ProCivRow[] = scored.map((r, i) => ({ ...r, tier: TIER_CUTS.find(([, cut]) => (i + 1) / n <= cut + 1e-9)![0] }));
  return { rows: out, games, drafts: drafts.length };
}

export type PlayerCivRow = { civ: string; games: number; wins: number };

/** What one pro played in these tournaments: per civilization, games and wins (names compared without case or spaces). */
export function playerCivStats(tournaments: TournamentPage[], name: string): PlayerCivRow[] {
  const key = mapKey(name);
  const rows = new Map<string, PlayerCivRow>();
  for (const t of tournaments)
    for (const s of t.stages)
      for (const g of s.groups)
        for (const m of g.matches)
          for (const game of m.games) {
            if (!game.winner) continue;
            for (const side of [0, 1] as const) {
              if (mapKey(m.opponents[side]) !== key) continue;
              const code = game.civs[side];
              const civ = code ? LP_CIVS[code] : undefined;
              if (!civ) continue;
              const r = rows.get(civ) ?? { civ, games: 0, wins: 0 };
              r.games++;
              if (game.winner === side + 1) r.wins++;
              rows.set(civ, r);
            }
          }
  return [...rows.values()].sort((a, b) => b.games - a.games || b.wins - a.wins);
}
