import type { AccountView } from "./current";
import type { PlatformId } from "./platforms";
import { getPlayer as getAoe4Player } from "@/games/aoe4/aoe4world/client";
import { isPausedGame } from "@/core/site/features";
import { getPlayer as getSc2Player } from "@/games/sc2/pulse/client";

/**
 * One line of the "my levels" summary: an account of the player and where it stands.
 * `status`: "ok" = level known; "soon" = the game or key is not ready yet (Riot key, WoW);
 * "down" = the source did not answer, try later.
 */
export type LevelEntry = {
  game: "aoe4" | "sc2" | "lol" | "tft" | "wow";
  platform: PlatformId | null;
  name: string;
  verified: boolean;
  /** Page of the account on 1DIFF, when there is one. */
  href: string | null;
  status: "ok" | "soon" | "down";
  /** Ladders with a level: solo first, then team, as everywhere on the site. */
  ladders: { id: string; rankLevel: string | null; rating: number | null }[];
};

const AOE4_LADDERS = ["rm_solo", "rm_team"] as const;

/** Levels of every game account of a 1DIFF account, one entry each (all accounts of all games and platforms). */
export async function accountLevels(a: Pick<AccountView, "mine" | "platforms">): Promise<LevelEntry[]> {
  const fromGames = a.mine.filter((g) => !isPausedGame(g.game)).map(async (g): Promise<LevelEntry> => {
    const base = { platform: g.platform, name: g.name, verified: g.verified, ladders: [] };
    if (g.game === "sc2") {
      const p = await getSc2Player(g.profileId).catch(() => null);
      if (!p || p === "missing") return { ...base, game: "sc2", href: `/sc2/joueurs/${g.profileId}`, status: "down" };
      return {
        ...base,
        game: "sc2",
        href: `/sc2/joueurs/${g.profileId}`,
        status: "ok",
        ladders: [{ id: "1v1", rankLevel: p.teams[0]?.league ?? p.leagueMax, rating: p.rating }],
      };
    }
    const p = await getAoe4Player(g.profileId).catch(() => null);
    const href = `/aoe4/joueurs/${g.profileId}`;
    if (!p) return { ...base, game: "aoe4", href, status: "down" };
    return {
      ...base,
      game: "aoe4",
      href,
      status: "ok",
      ladders: AOE4_LADDERS.map((id) => ({ id, rankLevel: p.modes[id]?.rank_level ?? null, rating: p.modes[id]?.rating ?? null })),
    };
  });
  // Riot IDs and BattleTags: no level source without a Riot key / a linked character, so they wait as "soon".
  const fromPlatforms = a.platforms
    .filter((x) => x.platform === "riot" || x.platform === "battlenet")
    .map(
      (x): LevelEntry => ({
        game: x.platform === "riot" ? "lol" : "wow",
        platform: x.platform,
        name: x.label,
        verified: x.verified,
        href: null,
        status: "soon",
        ladders: [],
      }),
    );
  return [...(await Promise.all(fromGames)), ...fromPlatforms];
}
