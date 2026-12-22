import { throttled, tooMany } from "@/core/account/rate-limit";
import { currentUser } from "@/core/account/current";
import { placePrediction, removePrediction, wallet } from "@/core/predictions/store";
import { startTime, votingState } from "@/core/predictions/scoring";
import { isPausedGame } from "@/core/site/features";
import { isPredGame, loadTournament, type PredGame } from "@/core/predictions/games";

/** Vote (POST) or withdraw a vote (DELETE) for a match of a game with predictions. Everything is checked again here: the page is only a form. */
const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });

type Body = { game?: unknown; tournament?: unknown; matchKey?: unknown; pick?: unknown; stake?: unknown };

async function read(req: Request): Promise<{ game: PredGame; tournament: string; matchKey: string; pick: 1 | 2 | null; stake: number } | null> {
  const b = (await req.json().catch(() => null)) as Body | null;
  if (!b || !isPredGame(b.game ?? "aoe4") || typeof b.tournament !== "string" || typeof b.matchKey !== "string" || b.tournament.length > 200 || b.matchKey.length > 100) return null;
  return { game: (b.game ?? "aoe4") as PredGame, tournament: b.tournament, matchKey: b.matchKey, pick: b.pick === 1 || b.pick === 2 ? b.pick : null, stake: Number.isFinite(b.stake) && Number(b.stake) >= 0 ? Math.min(Math.floor(Number(b.stake)), 1_000_000) : 0 };
}

export async function POST(req: Request) {
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  if (await throttled(c.db, `api:pronostics:${c.user.id}`, 40, 1)) return tooMany();
  const b = await read(req);
  if (!b || !b.pick) return bad("invalid");
  // A paused game takes no new vote (PAUSED_GAMES); votes already placed are still settled, and can still be withdrawn (DELETE).
  if (isPausedGame(b.game)) return bad("paused", 409);
  const t = await loadTournament(b.game, b.tournament);
  if (!t) return bad("unavailable", 503);
  const m = t.matches.find((x) => x.key === b.matchKey);
  if (!m) return bad("invalid", 404);
  const state = votingState(m, Date.now());
  if (state !== "open") return bad(state === "closed" ? "closed" : "unknown", 409);
  const placed = await placePrediction(c.db, {
    userId: c.user.id,
    game: b.game,
    tournament: t.id,
    matchKey: m.key,
    pick: b.pick,
    sides: [m.opponents[0]!, m.opponents[1]!],
    startsAt: new Date(startTime(m.date!)).toISOString(),
    stake: b.stake,
  });
  if (placed === "insufficient") return bad("insufficient", 409);
  const w = await wallet(c.db, c.user.id);
  return Response.json({ ok: true, tournament: t.id, available: w.available }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(req: Request) {
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  if (await throttled(c.db, `api:pronostics:${c.user.id}`, 40, 1)) return tooMany();
  const b = await read(req);
  if (!b) return bad("invalid");
  await removePrediction(c.db, c.user.id, b.game, b.tournament, b.matchKey);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
