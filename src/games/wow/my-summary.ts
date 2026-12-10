import { cacheLife } from "next/cache";
import { getCharacterExtras } from "@/games/wow/blizzard";
import { getCharacter } from "@/games/wow/raiderio";

export type CharSummary = { spec: string | null; ilvl: number | null; mythic: number | null; pvp: { label: "2v2" | "3v3" | "rbg" | "shuffle" | "blitz"; rating: number } | null };

/**
 * What the profile shows next to a character: active spec, item level, Mythic+ score (Raider.io) and best PvP rating of the season (Blizzard).
 * One cache entry per character, one hour: both sources are already cached for the sheet, so this adds little. Missing blocks stay null.
 */
export async function getCharSummary(region: string, realmSlug: string, name: string): Promise<CharSummary> {
  "use cache: remote";
  cacheLife("hours");
  const [rio, extras] = await Promise.all([getCharacter(region, realmSlug, name, "en").catch(() => null), getCharacterExtras(region, realmSlug, name, "en_GB").catch(() => null)]);
  const c = rio && rio !== "missing" ? rio : null;
  const best = (extras?.pvp ?? []).reduce<{ kind: CharSummaryKind; rating: number } | null>((a, b) => (!a || b.rating > a.rating ? { kind: b.kind, rating: b.rating } : a), null);
  return { spec: c?.spec ?? null, ilvl: c?.ilvl ? Math.round(c.ilvl) : null, mythic: c && c.score.all > 0 ? Math.round(c.score.all) : null, pvp: best ? { label: best.kind, rating: best.rating } : null };
}
type CharSummaryKind = CharSummary["pvp"] extends infer P ? (P extends { label: infer L } ? L : never) : never;
