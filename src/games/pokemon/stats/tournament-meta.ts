import { speciesLoose } from "../dex";
import type { Standing, Tournament } from "../limitless/client";
import type { Meta, MonMeta, Share } from "./smogon";

/**
 * The metagame read from the team lists of recent tournaments (Limitless): how many teams bring each Pokémon, how
 * often its players win, and what they run. It does not need Smogon and carries a win rate that the ladder
 * statistics do not have. It is a tournament sample, so it leans towards competitive online play.
 */
export type TournamentSample = { tour: Pick<Tournament, "id" | "name" | "date">; standings: Standing[] };

type Tally = { teams: number; wins: number; losses: number; abilities: Map<string, number>; items: Map<string, number>; moves: Map<string, number>; mates: Map<string, number> };

const top = (m: Map<string, number>, of: number, n: number): Share[] =>
  [...m.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([k, v]) => [k, Math.round((v / of) * 1000) / 10]);

const bump = (m: Map<string, number>, k: string) => k && m.set(k, (m.get(k) ?? 0) + 1);

/** Only complete teams of six distinct Champions Pokémon count; the same player in the same tournament counts once. */
export function buildTournamentMeta(samples: TournamentSample[]): Meta | null {
  const tally = new Map<string, { name: string; t: Tally }>();
  let teams = 0;
  let tournaments = 0;
  let latest = "";
  for (const { tour, standings } of samples) {
    let used = 0;
    const seen = new Set<string>();
    for (const s of standings) {
      const list = s.decklist;
      if (!list || list.length !== 6 || seen.has(s.player)) continue;
      const sps = list.map((m) => speciesLoose(m.name));
      if (sps.some((x) => !x) || new Set(sps.map((x) => x!.id)).size !== 6) continue;
      seen.add(s.player);
      used++;
      teams++;
      list.forEach((m, i) => {
        const sp = sps[i]!;
        const e = tally.get(sp.id) ?? { name: sp.name, t: { teams: 0, wins: 0, losses: 0, abilities: new Map(), items: new Map(), moves: new Map(), mates: new Map() } };
        e.t.teams++;
        e.t.wins += s.record.wins;
        e.t.losses += s.record.losses;
        bump(e.t.abilities, m.ability ?? "");
        bump(e.t.items, m.item ?? "");
        for (const a of new Set(m.attacks)) bump(e.t.moves, a);
        sps.forEach((o) => o!.id !== sp.id && bump(e.t.mates, o!.name));
        tally.set(sp.id, e);
      });
    }
    if (used > 0) {
      tournaments++;
      if (tour.date > latest) latest = tour.date;
    }
  }
  if (teams === 0) return null;
  const mons: MonMeta[] = [...tally.values()]
    .map(({ name, t }) => ({
      name,
      rank: 0,
      usage: Math.round((t.teams / teams) * 1000) / 10,
      win: t.wins + t.losses >= 10 ? Math.round((t.wins / (t.wins + t.losses)) * 1000) / 10 : undefined,
      abilities: top(t.abilities, t.teams, 3),
      items: top(t.items, t.teams, 5),
      spreads: [],
      moves: top(t.moves, t.teams, 10),
      teammates: top(t.mates, t.teams, 12),
    }))
    .sort((a, b) => b.usage - a.usage || a.name.localeCompare(b.name))
    .map((m, i) => ({ ...m, rank: i + 1 }));
  return { month: latest.slice(0, 7), format: "limitless", cutoff: 0, battles: teams, mons, source: "limitless", sample: { teams, tournaments } };
}

