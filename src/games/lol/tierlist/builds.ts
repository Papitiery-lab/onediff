import type { TierMatch } from "./stats";
import { countable, isRole } from "./stats";

// Builds, runes, summoner spells and lane matchups per champion and role, counted from the same ranked games as the tier list.
// Only sums are kept (never players). One row = how many games and wins for a champion in a role with one choice.

export type BuildKind = "keystone" | "secondary" | "item" | "spells" | "vs";
export type BuildRow = { tier: string; championId: number; role: string; kind: BuildKind; key: string; games: number; wins: number };

type Perks = { styles?: { description?: string; style?: number; selections?: { perk: number }[] }[] };
type P = TierMatch["info"]["participants"][number] & {
  perks?: Perks;
  summoner1Id?: number;
  summoner2Id?: number;
  teamId?: number;
} & Record<string, unknown>;

/** The items a player ended with (the 6 slots, trinket left out). */
export const finalItems = (p: P): number[] => [0, 1, 2, 3, 4, 5].map((i) => Number(p[`item${i}`] ?? 0)).filter((id) => id > 0);

export function countBuilds(matches: TierMatch[], patch: string, defaultTier = "EMERALD"): BuildRow[] {
  const rows = new Map<string, BuildRow>();
  const add = (tier: string, p: P, kind: BuildKind, key: string | number | undefined) => {
    if (key === undefined || key === 0 || key === "0") return;
    const id = `${tier}|${p.championId}|${p.teamPosition}|${kind}|${key}`;
    const r = rows.get(id) ?? { tier, championId: p.championId, role: String(p.teamPosition), kind, key: String(key), games: 0, wins: 0 };
    r.games++;
    if (p.win) r.wins++;
    rows.set(id, r);
  };
  for (const m of matches) {
    if (!countable(m, patch)) continue;
    const tier = m.tier ?? defaultTier;
    const ps = m.info.participants as P[];
    for (const p of ps) {
      if (!isRole(p.teamPosition)) continue;
      const styles = p.perks?.styles ?? [];
      add(tier, p, "keystone", styles[0]?.selections?.[0]?.perk);
      add(tier, p, "secondary", styles[1]?.style);
      for (const id of finalItems(p)) add(tier, p, "item", id);
      if (p.summoner1Id && p.summoner2Id) add(tier, p, "spells", [p.summoner1Id, p.summoner2Id].sort((a, b) => a - b).join("-"));
      const opp = ps.find((o) => o.teamPosition === p.teamPosition && o.teamId !== p.teamId);
      if (opp) add(tier, p, "vs", opp.championId);
    }
  }
  return [...rows.values()];
}
