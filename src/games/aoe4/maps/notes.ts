// What a map means for a given set of civilizations: short lines for a game plan or a game analysis.
// Pure function: lines are message keys (namespace Aoe4Maps.notes) with their values, and the caller
// turns civ slugs into names.
import { CIV_PROFILES } from "@/games/aoe4/tools/teams";
import { mapSheet, type MapSheet } from "./maps";

export type MapNoteKey =
  | "aggroFits"
  | "rushHard"
  | "boomFits"
  | "boomRisky"
  | "cavOpen"
  | "noTrade"
  | "water"
  | "goldExposed"
  | "goldSafe"
  | "lowGold"
  | "highGold"
  | "lowWood";

export type MapNote = { key: MapNoteKey; values: { civs?: string[] } };

/**
 * Notes for these civilizations (aoe4world slugs, duplicates allowed) on this map: aoe4world map id,
 * map name or 1DIFF slug. Civ-specific lines come first, then what the map asks of everyone.
 * Empty when the map has no sheet.
 */
export function mapNotes(map: number | string | MapSheet | null | undefined, civs: string[], limit = 5): MapNote[] {
  const sheet = typeof map === "object" && map !== null ? map : mapSheet(map);
  if (!sheet) return [];
  const known = [...new Set(civs)].filter((c) => c in CIV_PROFILES);
  const pick = (test: (c: string) => boolean) => known.filter(test);
  const tempo = (c: string) => CIV_PROFILES[c].tempo;
  const out: MapNote[] = [];
  const add = (key: MapNoteKey, list?: string[]) => {
    if (list && !list.length) return;
    out.push({ key, values: list ? { civs: list } : {} });
  };

  const aggressive = pick((c) => tempo(c) === "rush" || tempo(c) === "pressure");
  const rushers = pick((c) => tempo(c) === "rush");
  const greedy = pick((c) => tempo(c) === "boom" || tempo(c) === "fastCastle");
  const boomers = pick((c) => tempo(c) === "boom");
  const fav = (...p: MapSheet["favours"]) => p.some((x) => sheet.favours.includes(x));

  if (sheet.hinders.includes("rush")) add("rushHard", rushers);
  else if (fav("rush", "pressure")) add("aggroFits", aggressive);
  if (sheet.hinders.includes("boom")) add("boomRisky", boomers);
  else if (fav("boom", "fastCastle")) add("boomFits", greedy);
  if (sheet.openness === "open") add("cavOpen", pick((c) => CIV_PROFILES[c].army[0] === "cav"));
  if (sheet.features.includes("noTrade")) add("noTrade", pick((c) => CIV_PROFILES[c].trade));

  if (sheet.kind !== "land" || sheet.features.includes("lake")) add("water");
  if (sheet.gold.exposure === "exposed") add("goldExposed");
  else if (sheet.gold.exposure === "safe") add("goldSafe");
  if (sheet.gold.amount === "low") add("lowGold");
  else if (sheet.gold.amount === "high") add("highGold");
  if (sheet.wood === "low") add("lowWood");
  return out.slice(0, limit);
}
