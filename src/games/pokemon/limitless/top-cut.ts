import type { Pairing } from "./client";

export type CutMatch = { key: string; names: [string, string]; score: [number, number]; winner: 0 | 1 | 2 };
export type CutRound = { size: number; matches: CutMatch[] };

/**
 * The top cut as rounds, biggest first ("T16" = round of 16, "T2" = final). `names` turns a Limitless username into
 * the name to show. Matches without a result yet have winner 0.
 */
export function topCut(pairings: Pairing[], names: Map<string, string>): CutRound[] {
  const rounds = new Map<number, CutMatch[]>();
  for (const p of pairings) {
    if (p.phase < 2) continue;
    const size = Number(/^T(\d+)/i.exec(p.match)?.[1]);
    if (!Number.isFinite(size) || size < 2) continue;
    const list = rounds.get(size) ?? [];
    list.push({ key: `${p.match}-${p.player1}`, names: [names.get(p.player1) ?? p.player1, names.get(p.player2) ?? p.player2], score: p.score, winner: p.winner === p.player1 ? 1 : p.winner === p.player2 ? 2 : 0 });
    rounds.set(size, list);
  }
  return [...rounds.entries()].sort((a, b) => b[0] - a[0]).map(([size, matches]) => ({ size, matches: matches.sort((a, b) => a.key.localeCompare(b.key, "en", { numeric: true })) }));
}
