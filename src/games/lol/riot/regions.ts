// Riot splits its API by "platform" (the server a player plays on) and by
// "region" (a group of platforms, used by account-v1 and match-v5).

export const PLATFORMS = {
  euw1: { label: "EUW", name: "Europe Ouest", region: "europe" },
  eun1: { label: "EUNE", name: "Europe Nord et Est", region: "europe" },
  tr1: { label: "TR", name: "Turquie", region: "europe" },
  me1: { label: "ME", name: "Moyen-Orient", region: "europe" },
  na1: { label: "NA", name: "Amérique du Nord", region: "americas" },
  br1: { label: "BR", name: "Brésil", region: "americas" },
  la1: { label: "LAN", name: "Amérique latine Nord", region: "americas" },
  la2: { label: "LAS", name: "Amérique latine Sud", region: "americas" },
  kr: { label: "KR", name: "Corée", region: "asia" },
  jp1: { label: "JP", name: "Japon", region: "asia" },
  oc1: { label: "OCE", name: "Océanie", region: "sea" },
} as const;
export type Platform = keyof typeof PLATFORMS;
export const isPlatform = (v: unknown): v is Platform => typeof v === "string" && v in PLATFORMS;
export const DEFAULT_PLATFORM: Platform = "euw1";

/** "Pseudo#EUW" → { gameName: "Pseudo", tagLine: "EUW" }. The URL form "Pseudo-EUW" is accepted too. */
export function parseRiotId(raw: string): { gameName: string; tagLine: string } | null {
  const s = raw.trim();
  const i = s.includes("#") ? s.lastIndexOf("#") : s.lastIndexOf("-");
  if (i <= 0 || i === s.length - 1) return null;
  const gameName = s.slice(0, i).trim();
  const tagLine = s.slice(i + 1).trim();
  if (gameName.length < 3 || gameName.length > 16 || tagLine.length < 2 || tagLine.length > 5) return null;
  return { gameName, tagLine };
}

/** URL slug of a Riot ID: "Pseudo#EUW" → "Pseudo-EUW". */
export const riotIdSlug = (gameName: string, tagLine: string) => encodeURIComponent(`${gameName}-${tagLine}`);

/**
 * The game modes of the profile filter, in the order shown (Martin, 10/12): all, solo/duo, flex, normal draft,
 * normal blind, ARAM, Arena. `queue` is Riot's queue id (null = every game).
 */
export const MODES = [
  { id: "all", queue: null },
  { id: "solo", queue: 420 },
  { id: "flex", queue: 440 },
  { id: "draft", queue: 400 },
  { id: "blind", queue: 430 },
  { id: "aram", queue: 450 },
  { id: "arena", queue: 1700 },
] as const;
export type ModeId = (typeof MODES)[number]["id"];
export const isModeId = (v: unknown): v is ModeId => MODES.some((m) => m.id === v);
export const modeQueue = (id: ModeId): number | null => MODES.find((m) => m.id === id)?.queue ?? null;
