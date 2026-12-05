import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getLastGame, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { livePlayer, pickGame, splitTeams, statusOf, type LiveView } from "@/games/aoe4/live/live";

/**
 * The game the given accounts are playing (or played last), with what to know about each opponent.
 * The page calls it every 15 s; aoe4world answers are cached (10 s for the game, minutes for profiles).
 */
export async function GET(req: Request) {
  const ids = parseProfileIds([new URL(req.url).searchParams.get("ids") ?? ""], 5);
  const empty: LiveView = { status: "none", game: null, viewer: null, allies: [], opponents: [] };
  if (ids.length === 0) return Response.json(empty);

  const game = pickGame(await Promise.all(ids.map((id) => getLastGame(id).catch(() => null))));
  if (!game) return Response.json(empty);

  const { viewer, mine, others } = splitTeams(game, ids);
  const lb = game.leaderboard;
  const opponents = await Promise.all(
    others.map((team) =>
      Promise.all(
        team.map(async (p) => {
          const [profile, recent] = await Promise.all([
            getPlayer(p.profile_id).catch(() => null),
            getPlayerGames(p.profile_id, { limit: 10 })
              .then((r) => r.games)
              .catch(() => null),
          ]);
          return livePlayer(p, lb, profile, recent);
        }),
      ),
    ),
  );

  const view: LiveView = {
    status: statusOf(game),
    game: {
      id: game.game_id,
      map: game.map,
      kind: game.kind,
      leaderboard: lb,
      startedAt: game.started_at,
      duration: game.duration ?? null,
      server: game.server ?? null,
    },
    viewer,
    allies: mine.map((p) => livePlayer(p, lb)),
    opponents,
  };
  return Response.json(view, { headers: { "Cache-Control": "private, no-store" } });
}
