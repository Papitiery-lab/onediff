import type { Sc2Race } from "@/games/sc2/data/units";

const WORDS: [Sc2Race, RegExp][] = [
  ["terran", /(?<![\p{L}\p{N}])terrans?(?![\p{L}\p{N}])/iu],
  ["protoss", /(?<![\p{L}\p{N}])protoss(?![\p{L}\p{N}])/iu],
  ["zerg", /(?<![\p{L}\p{N}])zergs?(?![\p{L}\p{N}])/iu],
];
// "TvZ", "PvP", "ZvT"… a matchup names both races.
const MATCHUP = /(?<![\p{L}\p{N}])([tpz])\s?v\s?([tpz])(?![\p{L}\p{N}])/giu;
const LETTER: Record<string, Sc2Race> = { t: "terran", p: "protoss", z: "zerg" };

/** The races a video or stream title talks about (words and matchups like "TvZ"), in no particular order. */
export function racesIn(text: string): Sc2Race[] {
  const found = new Set<Sc2Race>();
  for (const [race, re] of WORDS) if (re.test(text)) found.add(race);
  for (const m of text.matchAll(MATCHUP)) {
    found.add(LETTER[m[1].toLowerCase()]);
    found.add(LETTER[m[2].toLowerCase()]);
  }
  return [...found];
}

export const mentionsRace = (text: string, race: Sc2Race) => racesIn(text).includes(race);
