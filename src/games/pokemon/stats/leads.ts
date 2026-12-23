import { parseLog } from "../arena/import-log";
import { speciesLoose } from "../dex";

/**
 * The leads (the two Pokémon sent first) read from public Pokémon Showdown replays of the current regulation: how
 * often each pair opens a battle and how often that side wins. Both players of a replay count. It complements the
 * tournament teams, which do not tell who leads.
 */
export type LeadStat = { mons: [string, string]; count: number; wins: number; share: number };
/** How a Pokémon fares in the replays: brought to the battle (not only listed), sent first, and won when brought. */
export type MonStat = { name: string; brought: number; lead: number; wins: number; broughtShare: number; winRate: number };
export type Leads = { games: number; leads: LeadStat[]; mons: MonStat[] };

/** Per side: the species that actually entered the battle, whether each led, and whether the side won. */
function broughtOf(text: string): { brought: string[]; lead: string[]; won: boolean }[] | null {
  const log = parseLog(text);
  if (!log || !log.doubles) return null;
  const turn = log.lines.findIndex((l) => l.startsWith("|turn|"));
  const sides = [0, 1].map(() => ({ brought: new Set<string>(), lead: new Set<string>() }));
  log.lines.forEach((line, i) => {
    const [, cmd, ...a] = line.split("|");
    if (cmd !== "switch" && cmd !== "drag") return;
    const s = a[0]?.startsWith("p1") ? 0 : a[0]?.startsWith("p2") ? 1 : -1;
    const sp = speciesLoose((a[1] ?? "").split(",")[0].trim());
    if (s < 0 || !sp) return;
    sides[s].brought.add(sp.name);
    if (turn < 0 || i < turn) sides[s].lead.add(sp.name);
  });
  if (sides.some((x) => x.brought.size === 0)) return null;
  return sides.map((x, i) => ({ brought: [...x.brought], lead: [...x.lead], won: !!log.winner && log.winner === log.players[i] }));
}

export function buildMons(texts: string[], top = 15): MonStat[] {
  const tally = new Map<string, { brought: number; lead: number; wins: number }>();
  let sides = 0;
  for (const t of texts) {
    const r = broughtOf(t);
    if (!r) continue;
    for (const s of r) {
      sides++;
      for (const n of s.brought) {
        const c = tally.get(n) ?? { brought: 0, lead: 0, wins: 0 };
        c.brought++;
        if (s.lead.includes(n)) c.lead++;
        if (s.won) c.wins++;
        tally.set(n, c);
      }
    }
  }
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
  return [...tally.entries()]
    .map(([name, c]) => ({ name, ...c, broughtShare: pct(c.brought, sides), winRate: pct(c.wins, c.brought) }))
    .sort((a, b) => b.brought - a.brought || a.name.localeCompare(b.name))
    .slice(0, top);
}

/** The lead pair of each side of one replay log, with whether that side won. */
function leadsOf(text: string): { mons: [string, string]; won: boolean }[] | null {
  const log = parseLog(text);
  if (!log || !log.doubles) return null;
  const turn = log.lines.findIndex((l) => l.startsWith("|turn|"));
  const early = turn < 0 ? log.lines : log.lines.slice(0, turn);
  const sides: string[][] = [[], []];
  for (const line of early) {
    const [, cmd, ...a] = line.split("|");
    if (cmd !== "switch") continue;
    const s = a[0]?.startsWith("p1") ? 0 : a[0]?.startsWith("p2") ? 1 : -1;
    const sp = speciesLoose((a[1] ?? "").split(",")[0].trim());
    if (s >= 0 && sp && !sides[s].includes(sp.name)) sides[s].push(sp.name);
  }
  if (sides.some((x) => x.length !== 2)) return null;
  return sides.map((x, i) => ({
    mons: [...x].sort() as [string, string],
    won: !!log.winner && log.winner === log.players[i],
  }));
}

export function buildLeads(texts: string[], top = 12): Leads {
  const tally = new Map<string, LeadStat>();
  let games = 0;
  for (const t of texts) {
    const sides = leadsOf(t);
    if (!sides) continue;
    games++;
    for (const s of sides) {
      const key = s.mons.join("|");
      const cur = tally.get(key) ?? { mons: s.mons, count: 0, wins: 0, share: 0 };
      cur.count++;
      if (s.won) cur.wins++;
      tally.set(key, cur);
    }
  }
  const all = [...tally.values()].sort((a, b) => b.count - a.count || a.mons.join().localeCompare(b.mons.join()));
  return { games, mons: buildMons(texts), leads: all.slice(0, top).map((l) => ({ ...l, share: Math.round((l.count / (games * 2)) * 1000) / 10 })) };
}

/** Ids of the replays of a Showdown search answer ({ id, uploadtime }), newest first, valid and distinct. */
export function searchIds(rows: { id?: unknown; uploadtime?: unknown }[], n: number): string[] {
  const seen = new Set<string>();
  return rows
    .filter((r): r is { id: string; uploadtime: number } => typeof r.id === "string" && /^[a-z0-9-]+$/.test(r.id))
    .sort((a, b) => Number(b.uploadtime) - Number(a.uploadtime))
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .slice(0, n)
    .map((r) => r.id);
}
