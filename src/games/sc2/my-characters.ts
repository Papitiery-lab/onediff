import { currentAccount } from "@/core/account/current";
import { searchPlayers } from "@/games/sc2/pulse/client";
import type { SearchHit } from "@/games/sc2/pulse/model";

export type MySc2 = { signedIn: boolean; tags: string[]; characters: SearchHit[] };

/**
 * The player's own StarCraft II characters: the saved "mine" accounts plus the ones SC2 Pulse finds for the verified
 * Battle.net BattleTag (an exact BattleTag search returns that account's characters). Best (most games) first.
 */
export async function mySc2Characters(): Promise<MySc2> {
  const a = await currentAccount().catch(() => null);
  if (!a) return { signedIn: false, tags: [], characters: [] };
  const tags = a.platforms.filter((p) => p.platform === "battlenet" && /#\d+$/.test(p.label)).map((p) => p.label);
  const found = (await Promise.all(tags.map((t) => searchPlayers(t)))).flatMap((h) => h ?? []);
  const seen = new Set<number>();
  const characters = found.filter((h) => !seen.has(h.id) && seen.add(h.id)).sort((x, y) => y.games - x.games);
  return { signedIn: true, tags, characters };
}
