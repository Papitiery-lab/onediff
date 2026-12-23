import { currentUser } from "@/core/account/current";
import { getDb, hasDatabase } from "@/core/db";
import { isRoomId, readRoom } from "@/games/aoe4/draft/store";
import { withSeat } from "@/games/aoe4/tourney/store";

/**
 * A draft room as the caller may see it (their own secret picks, never the opponent's), polled every few seconds by the room
 * page. With ?v= the version the page already has, an unchanged room answers a tiny { same: true }.
 */
export async function GET(req: Request, { params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  if (!isRoomId(room) || !hasDatabase()) return Response.json({ error: "room" }, { status: 404, headers });
  const c = await currentUser();
  const db = c?.db ?? (await getDb());
  if (!db) return Response.json({ error: "room" }, { status: 404, headers });
  const read = await readRoom(db, room, c?.user.id ?? null);
  const view = read && (await withSeat(db, read, c?.user.id ?? null));
  if (!view) return Response.json({ error: "room" }, { status: 404, headers });
  const v = Number(new URL(req.url).searchParams.get("v"));
  return Response.json(v === view.version ? { same: true } : view, { headers });
}
