import { currentUser } from "@/core/account/current";
import { placePrediction, removePrediction, wallet } from "@/core/predictions/store";
import { startTime, votingState } from "@/core/predictions/scoring";
import { aoe4Tournament } from "@/esport/liquipedia/client";

/** Vote (POST) or withdraw a vote (DELETE) for an AoE IV match. Everything is checked again here: the page is only a form. */
const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });

type Body = { tournament?: unknown; matchKey?: unknown; pick?: unknown; stake?: unknown };

async function read(req: Request): Promise<{ tournament: string; matchKey: string; pick: 1 | 2 | null; stake: number } | null> {
  const b = (await req.json().catch(() => null)) as Body | null;
  if (!b || typeof b.tournament !== "string" || typeof b.matchKey !== "string" || b.tournament.length > 200 || b.matchKey.length > 100) return null;
  return { tournament: b.tournament, matchKey: b.matchKey, pick: b.pick === 1 || b.pick === 2 ? b.pick : null, stake: Number.isFinite(b.stake) && Number(b.stake) >= 0 ? Math.min(Math.floor(Number(b.stake)), 1_000_000) : 0 };
}

export async function POST(req: Request) {
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  const b = await read(req);
  if (!b || !b.pick) return bad("invalid");
  const t = await aoe4Tournament(b.tournament);
  if (!t || t === "missing") return bad("unavailable", 503);
  const m = t.stages.flatMap((s) => s.groups.flatMap((g) => g.matches)).find((x) => x.key === b.matchKey);
  if (!m) return bad("invalid", 404);
  const state = votingState(m, Date.now());
  if (state !== "open") return bad(state === "closed" ? "closed" : "unknown", 409);
  const placed = await placePrediction(c.db, {
    userId: c.user.id,
    game: "aoe4",
    tournament: t.page,
    matchKey: m.key,
    pick: b.pick,
    sides: [m.opponents[0]!, m.opponents[1]!],
    startsAt: new Date(startTime(m.date!)).toISOString(),
    stake: b.stake,
  });
  if (placed === "insufficient") return bad("insufficient", 409);
  const w = await wallet(c.db, c.user.id);
  return Response.json({ ok: true, tournament: t.page, available: w.available }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(req: Request) {
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  const b = await read(req);
  if (!b) return bad("invalid");
  await removePrediction(c.db, c.user.id, "aoe4", b.tournament, b.matchKey);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
