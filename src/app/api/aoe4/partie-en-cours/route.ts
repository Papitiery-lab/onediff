import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getLastGame, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { livePlayer, pickGame, splitTeams, statusOf, type LiveView } from "@/games/aoe4/live/live";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { scoutReport } from "@/games/aoe4/analysis/scout";
import type { Game } from "@/games/aoe4/aoe4world/types";

/** Games read for an opponent's usual openings: each is a cached digest, read once and kept for days. */
const SCOUT_GAMES = 4;

/** Openings of an opponent's last finished games. Digests not ready in time are skipped; the next call (15 s later) has them. */
async function scoutOf(profileId: number, recent: Game[] | null, lang: "fr" | "en") {
  const done = (recent ?? []).filter((g) => (g.duration ?? 0) >= 6 * 60).slice(0, SCOUT_GAMES);
  if (!done.length) return null;
  const digests = await Promise.all(done.map((g) => digestOrNull(profileId, g.game_id, 2500)));
  return scoutReport(digests.map((d) => d?.opening?.key), lang);
}

/**
 * The game the given accounts are playing (or played last), with what to know about each opponent.
 * The page calls it every 15 s; aoe4world answers are cached (10 s for the game, minutes for profiles).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ids = parseProfileIds([url.searchParams.get("ids") ?? ""], 5);
  const lang = url.searchParams.get("lang") === "en" ? "en" : "fr";
  // The profile's live plan only needs the civilizations: no digests read for it.
  const scout = url.searchParams.get("scout") !== "0";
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
          return { ...livePlayer(p, lb, profile, recent), scout: scout ? await scoutOf(p.profile_id, recent, lang).catch(() => null) : null };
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
