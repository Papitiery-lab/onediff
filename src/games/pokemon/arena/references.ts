import { speciesById, toId } from "../dex";
import { presetFromMeta } from "../presets";
import type { SetData } from "../showdown";
import { getRefTeams } from "../teams/client";
import type { RefTeam } from "../teams/refs";
import { getMeta } from "../stats/client";
import type { Meta } from "../stats/smogon";
import type { ArenaTeam } from "../components/team-picker";
import { CURATED_TEAMS } from "./curated";

/** Proven teams used when the live sources can't be read: classic Champions cores. */
const FALLBACK: string[][] = [
  ["pelipper", "archaludon", "basculegion", "incineroar", "sinistcha", "garchomp"],
  ["sinistcha", "kingambit", "incineroar", "farigiraf", "hatterene", "snorlax"],
  ["charizardmegay", "venusaur", "incineroar", "garchomp", "whimsicott", "dragonite"],
  ["garchomp", "incineroar", "rotomwash", "dragonite", "kingambit", "gengar"],
];

const WEATHER_ABILITIES = ["Drizzle", "Drought", "Sand Stream", "Snow Warning"];

export const setsOf = (ids: string[], meta: Meta | null): SetData[] =>
  ids.flatMap((id) => {
    const sp = speciesById(id);
    if (!sp) return [];
    const p = presetFromMeta(sp, meta?.mons.find((m) => toId(m.name) === id), { support: true });
    // Without ladder statistics, a weather setter gets its weather ability (Pelipper: Drizzle, not Keen Eye).
    const weather = sp.abilities.find((a) => WEATHER_ABILITIES.includes(a));
    const ability = p.from === "default" && weather ? weather : p.ability;
    return [{ species: id, item: p.item, ability, nature: p.nature, moves: p.moves, points: p.points }];
  });

/** The sets of a reference team: its real ones when the source gave them (points from the ladder), else the usual ones. */
export function setsForRef(team: RefTeam, meta: Meta | null): SetData[] {
  const usual = setsOf(team.mons, meta);
  const sets = team.sets && team.exact
    ? team.sets
    : team.sets
    ? team.sets.map((s) => {
        const u = usual.find((x) => x.species === s.species);
        return { ...s, nature: s.nature || u?.nature || "Adamant", points: u?.points ?? s.points };
      })
    : usual;
  // Item Clause: a repeated item is dropped on the later Pokémon.
  const seen = new Set<string>();
  return sets.map((s) => {
    const item = s.item && seen.has(s.item) ? "" : s.item;
    if (item) seen.add(item);
    return { ...s, item };
  });
}

/** The reference teams, newest first, each with its usual sets, to pick as an opponent or to play. */
export async function arenaReferences(): Promise<ArenaTeam[]> {
  const [teams, meta] = await Promise.all([getRefTeams(), getMeta()]);
  const refs: ArenaTeam[] = teams.slice(0, 80).map((tm) => ({
    id: `r-${tm.id}`,
    label: "",
    detail: `${tm.player} · ${tm.result} · ${tm.event}`.slice(0, 90),
    href: `/pokemon-champions/equipes/${tm.id}`,
    date: tm.date,
    sets: setsForRef(tm, meta),
  })).filter((x) => x.sets.length === 6);
  const live = refs.length ? refs : FALLBACK.map((mons, i) => ({ id: `fb${i}`, label: "", detail: "", sets: setsOf(mons, meta) })).filter((x) => x.sets.length >= 4);
  // Trick Room and Perish Trap, written by hand, are always there to try or to face.
  return [...CURATED_TEAMS.map((c) => ({ id: `cur-${c.id}`, label: "", detail: "", sets: c.sets.map((x) => ({ ...x, points: { ...x.points } })) })), ...live];
}
