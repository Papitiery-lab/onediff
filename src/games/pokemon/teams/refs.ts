import { ITEMS, MOVES, speciesLoose, toId } from "../dex";
import type { SetData } from "../showdown";
import { emptyPoints } from "../showdown";
import type { ReplicaTeam } from "../replica/victoryroad";
import type { Standing, Tournament } from "../limitless/client";

/**
 * A reference team: six Pokémon a strong player brought to a tournament, dated, with where it comes from.
 * Victory Road's compilation brings the rental code; Limitless brings the real sets (items, attacks, abilities).
 */
export type RefTeam = {
  /** Stable: "vr-<code>" or "lt-<tournament>-<placing>". Used in the URL of the team sheet. */
  id: string;
  player: string;
  event: string;
  eventUrl: string | null;
  result: string;
  /** ISO day ("2026-12-06") when known, else "". */
  date: string;
  /** The six species ids. */
  mons: string[];
  /** The real sets when the source gave them (Limitless); else null and the usual ladder sets are used. */
  sets: SetData[] | null;
  code: string | null;
  paste: string | null;
  source: "victoryroad" | "limitless" | "1diff";
  /** The sets are exact (stat points included): the ladder's usual points are not laid over them. */
  exact?: boolean;
};

/** Base name of a Pokémon so that two forms of one species do not both count ("Charizard" and "Charizard-Mega-Y"). */
const sixDistinct = (ids: string[]) => ids.length === 6 && new Set(ids).size === 6;

const ordinal = (n: number | null) => (n == null ? "" : n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);

/** "6 Dec 2026" or "2026-12-06" or "December 6, 2026" → "2026-12-06"; "" when unreadable. */
export function isoDay(s: string): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(`${s} UTC`);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function fromReplica(t: ReplicaTeam): RefTeam | null {
  const mons = t.mons.map((n) => speciesLoose(n)?.id).filter((x): x is string => !!x);
  if (!sixDistinct(mons)) return null;
  return { id: `vr-${t.code}`, player: t.player, event: t.event, eventUrl: t.eventUrl, result: t.result, date: isoDay(t.date), mons, sets: null, code: t.code, paste: t.paste, source: "victoryroad" };
}

/** A Limitless line with its team list. Only complete teams of Champions Pokémon and attacks are kept. */
export function fromStanding(tour: Pick<Tournament, "id" | "name" | "date">, s: Standing): RefTeam | null {
  const list = s.decklist;
  if (!list || list.length !== 6) return null;
  const sets: SetData[] = [];
  for (const m of list) {
    const sp = speciesLoose(m.name);
    if (!sp) return null;
    const moves = m.attacks.map((a) => toId(a)).filter((id) => MOVES[id]);
    if (moves.length === 0) return null;
    const item = toId(m.item ?? "");
    sets.push({ species: sp.id, item: ITEMS[item] ? item : "", ability: sp.abilities.find((a) => toId(a) === toId(m.ability ?? "")) ?? sp.abilities[0], nature: m.nature ?? "", moves, points: emptyPoints() });
  }
  const mons = sets.map((x) => x.species);
  if (!sixDistinct(mons)) return null;
  return {
    id: `lt-${tour.id}-${s.placing ?? 0}-${toId(s.player).slice(0, 12)}`,
    player: s.name || s.player,
    event: tour.name,
    eventUrl: `https://play.limitlesstcg.com/tournament/${tour.id}`,
    result: s.placing ? `${ordinal(s.placing)} (${s.record.wins}-${s.record.losses}${s.record.ties ? `-${s.record.ties}` : ""})` : "",
    date: isoDay(tour.date),
    mons,
    sets,
    code: null,
    paste: null,
    source: "limitless",
  };
}

/** Most recent first, one team per player and event, the same six Pokémon never twice in a row of the list. */
export function mergeRefs(all: RefTeam[]): RefTeam[] {
  const seen = new Set<string>();
  const out: RefTeam[] = [];
  for (const t of [...all].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (a.source === "limitless" ? -1 : 1))) {
    const key = `${[...t.mons].sort().join(",")}|${t.player.toLowerCase()}`;
    if (seen.has(key) || out.some((x) => x.id === t.id)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}
