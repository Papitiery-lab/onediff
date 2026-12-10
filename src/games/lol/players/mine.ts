import { currentUser } from "@/core/account/current";
import { platformAccounts } from "@/core/account/store";
import { parseRiotId, DEFAULT_PLATFORM, riotIdSlug, type Platform } from "../riot/regions";
import { favorites, platformOf, type Favorite, type Game } from "./store";

export type RiotAccount = { gameName: string; tagLine: string; platform: Platform; kind: "mine" | "favorite"; verified: boolean };

export const riotHref = (game: Game, a: { platform: Platform; gameName: string; tagLine: string }) =>
  `/${game}/joueurs/${a.platform}/${riotIdSlug(a.gameName, a.tagLine)}`;

/** The signed-in player's own Riot IDs (typed in "Mon compte"), then their favorites. Empty when signed out. */
export async function riotAccounts(game: Game = "lol"): Promise<RiotAccount[]> {
  const c = await currentUser();
  if (!c) return [];
  const [mine, favs] = await Promise.all([platformAccounts(c.db, c.user.id), favorites(c.db, c.user.id, game).catch(() => [] as Favorite[])]);
  const own = await Promise.all(
    mine
      .filter((x) => x.platform === "riot")
      .map(async (x): Promise<RiotAccount | null> => {
        const id = parseRiotId(x.label);
        if (!id) return null;
        const platform = (await platformOf(c.db, id.gameName, id.tagLine).catch(() => null)) ?? DEFAULT_PLATFORM;
        return { gameName: id.gameName, tagLine: id.tagLine, platform, kind: "mine", verified: x.verified };
      }),
  );
  const out: RiotAccount[] = own.filter((x): x is RiotAccount => x !== null);
  for (const f of favs) {
    if (!out.some((o) => o.gameName.toLowerCase() === f.gameName.toLowerCase() && o.tagLine.toLowerCase() === f.tagLine.toLowerCase()))
      out.push({ gameName: f.gameName, tagLine: f.tagLine, platform: f.platform, kind: "favorite", verified: false });
  }
  return out;
}
