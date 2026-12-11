import type { LiteLine, Tournament } from "./client";

/** A player's result in one tournament. */
export type PlayerResult = { id: string; name: string; date: string; players: number; placing: number | null; wins: number; losses: number; ties: number; mons: string[] };
export type PlayerSummary = { found: string; results: PlayerResult[]; wins: number; losses: number; ties: number; winRate: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Finds a player in tournaments already read, by their Limitless username or display name (spaces, case and
 * punctuation ignored). Newest first. Null when the name is empty or the player is in none of them.
 */
export function findPlayer(name: string, tours: { tour: Tournament; lines: LiteLine[] }[]): PlayerSummary | null {
  const key = norm(name);
  if (key.length < 2) return null;
  const results: PlayerResult[] = [];
  let found = "";
  for (const { tour, lines } of tours) {
    const l = lines.find((x) => norm(x.player) === key) ?? lines.find((x) => norm(x.name) === key);
    if (!l) continue;
    found ||= l.name || l.player;
    results.push({ id: tour.id, name: tour.name, date: tour.date.slice(0, 10), players: tour.players, placing: l.placing, wins: l.wins, losses: l.losses, ties: l.ties, mons: l.mons });
  }
  if (!results.length) return null;
  results.sort((a, b) => b.date.localeCompare(a.date));
  const wins = results.reduce((a, r) => a + r.wins, 0);
  const losses = results.reduce((a, r) => a + r.losses, 0);
  const ties = results.reduce((a, r) => a + r.ties, 0);
  return { found, results, wins, losses, ties, winRate: wins + losses ? (wins / (wins + losses)) * 100 : 0 };
}
