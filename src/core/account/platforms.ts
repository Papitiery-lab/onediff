/**
 * Where a player's game accounts live. A 1DIFF user links accounts from several platforms;
 * each one is either verified (the platform confirmed it, e.g. Steam sign-in) or added by hand.
 *
 * - "active": works today and is verified by the platform.
 * - "manual": works today, added by hand and shown as "not verified".
 * - "soon": planned, shown as "Bientôt" until its game or its key is ready.
 */
export type PlatformId = "steam" | "xbox" | "riot" | "battlenet" | "faceit";
export type PlatformStatus = "active" | "manual" | "soon";

export type Platform = {
  id: PlatformId;
  name: string;
  status: PlatformStatus;
  /** Games this platform holds accounts for (ids of src/games). */
  games: string[];
  color: string;
};

export const PLATFORMS: Platform[] = [
  { id: "steam", name: "Steam", status: "active", games: ["aoe4"], color: "#66c0f4" },
  // AoE IV on Xbox has no sign-in we can use: the player adds their aoe4world profile.
  { id: "xbox", name: "Xbox", status: "manual", games: ["aoe4"], color: "#2ca243" },
  // Riot Sign On waits for a Riot key: until then a Riot ID is typed by hand ("non vérifié"), several allowed.
  // For LoL and TFT (not Valorant).
  { id: "riot", name: "Riot ID", status: "manual", games: ["lol", "tft"], color: "#ff4655" },
  // Battle.net OAuth (BLIZZARD_CLIENT_ID/SECRET): verified BattleTag, for StarCraft II and WoW.
  { id: "battlenet", name: "Battle.net", status: "active", games: ["sc2", "wow"], color: "#3d8bff" },
  { id: "faceit", name: "FACEIT", status: "soon", games: ["cs"], color: "#ff5500" },
];

/** Most accounts of one platform a player can link (BattleTags, Riot IDs…). */
export const MAX_PER_PLATFORM = 10;

export const PLATFORM_IDS = PLATFORMS.map((p) => p.id);

export const platform = (id: string | null | undefined): Platform | undefined => PLATFORMS.find((p) => p.id === id);

export const isPlatformId = (id: unknown): id is PlatformId => typeof id === "string" && (PLATFORM_IDS as string[]).includes(id);

/**
 * A Riot ID ("Name#TAG"): 3 to 16 characters for the name, 3 to 5 letters or digits for the tag.
 * Returns the cleaned ID, or null when it does not look like one.
 */
export function parseRiotId(raw: string): { name: string; tag: string; id: string } | null {
  const m = raw.trim().match(/^(.{3,16})#([\p{L}\p{N}]{3,5})$/u);
  if (!m) return null;
  const name = m[1].trim();
  if (name.length < 3 || name.includes("#")) return null;
  return { name, tag: m[2], id: `${name}#${m[2]}` };
}
