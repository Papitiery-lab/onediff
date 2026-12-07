import { speciesById, speciesLoose, toId } from "../dex";
import { presetFromMeta } from "../presets";
import type { SetData } from "../showdown";
import { getReplicaTeams } from "../replica/client";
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

const setsOf = (ids: string[], meta: Meta | null): SetData[] =>
  ids.flatMap((id) => {
    const sp = speciesById(id);
    if (!sp) return [];
    const p = presetFromMeta(sp, meta?.mons.find((m) => toId(m.name) === id), { support: true });
    // Without ladder statistics, a weather setter gets its weather ability (Pelipper: Drizzle, not Keen Eye).
    const weather = sp.abilities.find((a) => WEATHER_ABILITIES.includes(a));
    const ability = p.from === "default" && weather ? weather : p.ability;
    return [{ species: id, item: p.item, ability, nature: p.nature, moves: p.moves, points: p.points }];
  });

/** The reference teams (Victory Road's replica list) with each Pokémon's usual set from the ranked statistics. */
export async function arenaReferences(): Promise<ArenaTeam[]> {
  const [replica, meta] = await Promise.all([getReplicaTeams(), getMeta()]);
  const refs: ArenaTeam[] = (replica?.sections ?? [])
    .flatMap((s) => s.teams)
    .slice(0, 40)
    .map((tm, i) => ({
      id: `vr${i}`,
      label: "",
      detail: `${tm.player} · ${tm.result} · ${tm.event}`.slice(0, 90),
      sets: setsOf(tm.mons.map((n) => speciesLoose(n)?.id).filter((x): x is string => !!x), meta),
    }))
    // A team is six Pokémon: one whose names could not all be read is left out rather than shown short.
    .filter((x) => x.sets.length === 6);
  // Avoid duplicate items inside one team (Item Clause): a repeated item is dropped on the later Pokémon.
  for (const r of refs) {
    const seen = new Set<string>();
    for (const s of r.sets) {
      if (s.item && seen.has(s.item)) s.item = "";
      if (s.item) seen.add(s.item);
    }
  }
  const live = refs.length ? refs : FALLBACK.map((mons, i) => ({ id: `fb${i}`, label: "", detail: "", sets: setsOf(mons, meta) })).filter((x) => x.sets.length >= 4);
  // Trick Room and Perish Trap, written by hand, are always there to try or to face.
  const references = [...CURATED_TEAMS.map((c) => ({ id: `cur-${c.id}`, label: "", detail: "", sets: c.sets.map((x) => ({ ...x, points: { ...x.points } })) })), ...live];
  return references;
}
