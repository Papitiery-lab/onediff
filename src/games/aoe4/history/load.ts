import { mergeGames, type AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { getCustomGames } from "@/games/aoe4/relic/client";
import type { CustomGame } from "@/games/aoe4/relic/custom-games";
import { customFits, customOnPage, laddersFor, type HistoryFilter } from "./filters";

/** Games asked per ladder and per page; 10 show first, then "Show more". */
export const PER_PAGE = 30;
/** The game's own service is not ours to wait for: past this, the page shows without the custom games. */
const CUSTOM_WAIT_MS = 2000;

export type HistoryRow = ({ kind: "game" } & AccountGame) | { kind: "custom"; game: CustomGame; account: number };
export type History = { rows: HistoryRow[]; more: boolean; /** Every custom game known for these accounts, to grey the empty choices. */ custom: CustomGame[]; /** The custom games of the chosen format with the account that played each, for their record. */ played: { game: CustomGame; account: number }[] };

/** Custom games of several accounts, one copy of each, with the account that played it. */
async function customOf(accounts: number[]): Promise<{ game: CustomGame; account: number }[]> {
  const late = new Promise<null>((r) => setTimeout(() => r(null), CUSTOM_WAIT_MS));
  const lists = await Promise.all(accounts.map((id) => Promise.race([getCustomGames(id).catch(() => []), late]).then((x) => x ?? [])));
  const seen = new Set<number>();
  return lists
    .flatMap((list, i) => list.map((game) => ({ game, account: accounts[i] })))
    .filter((x) => !seen.has(x.game.id) && seen.add(x.game.id))
    .sort((a, b) => b.game.startedAt - a.game.startedAt);
}

/**
 * One page of a games history for one or several accounts: aoe4world's games of the chosen ladders merged by date, with
 * the custom games at their date. A choice of several ladders reads the same page of each (aoe4world filters on one).
 */
export async function loadHistory(accounts: number[], filter: HistoryFilter, page: number): Promise<History> {
  const ladders = laddersFor(filter);
  const calls = ladders === null ? [undefined] : ladders;
  const [lists, custom] = await Promise.all([
    Promise.all(
      accounts.map(async (account) => {
        const pages = await Promise.all(calls.map((leaderboard) => getPlayerGames(account, { limit: PER_PAGE, page, leaderboard }).then((r) => r.games).catch(() => [])));
        return { account, games: pages.flat(), full: pages.some((p) => p.length === PER_PAGE) };
      }),
    ),
    // Ranked or quick games alone: no custom game in the list, and the game's own service is not worth up to 2 s.
    filter.type === "rm" || filter.type === "qm" ? [] : customOf(accounts),
  ]);
  const games = mergeGames(lists);
  const more = lists.some((l) => l.full);
  const wanted = filter.type === "all" || filter.type === "custom" ? custom.filter((c) => customFits(c.game, filter.format)) : [];
  const onPage = new Set(customOnPage(wanted.map((c) => c.game), games.map((g) => g.game.started_at), page, more).map((g) => g.id));
  const rows: HistoryRow[] = [...games.map((g) => ({ kind: "game" as const, ...g })), ...wanted.filter((c) => onPage.has(c.game.id)).map((c) => ({ kind: "custom" as const, ...c }))];
  const at = (r: HistoryRow) => (r.kind === "game" ? Date.parse(r.game.started_at) / 1000 : r.game.startedAt);
  return { rows: rows.sort((a, b) => at(b) - at(a)), more, custom: custom.map((c) => c.game), played: wanted };
}
