import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getCivGameCount, getGameSummary, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { MIN_CONFIDENCE } from "@/games/aoe4/analysis/game-digest";
import { detectOpening } from "@/games/aoe4/analysis/insights";
import { CIV_IDS } from "@/games/aoe4/aoe4world/labels";
import { masteries, sumCounts, type CivMastery } from "./mastery";
import { STYLE_WINDOW, type StyleGame } from "./styles";

/** Runs `fn` over `items` a few at a time, to stay gentle with aoe4world. */
async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

/**
 * Civilization masteries of a player's own accounts: one cached request per civ and account
 * (game counts only, cached for hours). A civ whose request fails counts as 0 for now.
 */
export async function loadMasteries(profileIds: number[]): Promise<{ list: CivMastery[]; unplayed: string[] }> {
  const perAccount = await Promise.all(
    profileIds.map(async (id) => {
      const counts = await inBatches(CIV_IDS, 6, async (civ) => [civ, await getCivGameCount(id, civ).catch(() => 0)] as const);
      return new Map(counts);
    }),
  );
  const list = masteries(sumCounts(perAccount));
  const played = new Set(list.map((m) => m.civilization));
  return { list, unplayed: CIV_IDS.filter((c) => !played.has(c)) };
}

/** The recent games the style badges read: civ played and opening detected from the aoe4world summary. */
export async function loadStyleGames(profileIds: number[]): Promise<StyleGame[]> {
  const lists = await Promise.all(
    profileIds.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: STYLE_WINDOW }).catch(() => ({ games: [] }))).games })),
  );
  const recent = mergeGames(lists)
    .filter((g) => g.me)
    .slice(0, STYLE_WINDOW);
  return inBatches(recent, 6, async (g) => {
    const summary = await getGameSummary(g.account, g.game.game_id).catch(() => null);
    const player = summary?.players.find((p) => Number(p.profileId) === g.account);
    const opening = player ? detectOpening(player) : null;
    return {
      civilization: g.me!.civilization,
      opening: opening && opening.confidence >= MIN_CONFIDENCE ? opening.key : null,
    };
  });
}

/** Start times of the last 100 games of each account (two cached pages), for the rhythm badges. */
export async function loadStartTimes(profileIds: number[]): Promise<Date[]> {
  const lists = await Promise.all(
    profileIds.map(async (id) => {
      const pages = await Promise.all([1, 2].map((page) => getPlayerGames(id, { limit: 50, page }).catch(() => ({ games: [] }))));
      return { account: id, games: pages.flatMap((p) => p.games) };
    }),
  );
  return mergeGames(lists).map((g) => new Date(g.game.started_at));
}
