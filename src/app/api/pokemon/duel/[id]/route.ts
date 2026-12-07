import type { Battle } from "@pkmn/sim";
import { currentUser } from "@/core/account/current";
import { cleanTeam, play, rebuild, viewFor, type DuelSide } from "@/games/pokemon/arena/duel";
import { addChoice, cancelDuel, duelData, getDuel, joinDuel, sideOf, type DuelRow } from "@/games/pokemon/arena/duel-store";

/**
 * One battle between two players. GET: what the player sees (only what changed since `from`; nothing when `v` is
 * still the current version). POST: join with a team, play a choice, give up, or win when the other player has not
 * answered for 3 minutes.
 */
const NO_STORE = { "Cache-Control": "private, no-store" };
const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: NO_STORE });
const IDLE_MS = 3 * 60_000;

/** The last battles replayed by this server, so a check every few seconds does not replay them each time. */
const cache = new Map<string, { version: number; battle: Battle }>();
function battleOf(d: DuelRow): Battle {
  const hit = cache.get(d.id);
  if (hit && hit.version === d.version) return hit.battle;
  const battle = rebuild(duelData(d));
  remember(d.id, d.version, battle);
  return battle;
}
function remember(id: string, version: number, battle: Battle) {
  cache.delete(id);
  cache.set(id, { version, battle });
  if (cache.size > 40) cache.delete(cache.keys().next().value!);
}

function lobby(d: DuelRow, side: DuelSide | null) {
  return { id: d.id, v: d.version, status: d.status, mode: d.mode, side, host: d.hostName, guest: d.guestName, hostTitle: d.hostTitle, guestTitle: d.guestTitle };
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  const d = await getDuel(c.db, id);
  if (!d) return bad("missing", 404);
  const side = sideOf(d, c.user.id);
  const url = new URL(req.url);
  const v = Number(url.searchParams.get("v") ?? "-1");
  if (v === d.version) return Response.json({ ...lobby(d, side), unchanged: true }, { headers: NO_STORE });
  if (!side || d.status === "waiting") return Response.json(lobby(d, side), { headers: NO_STORE });
  const battle = battleOf(d);
  const view = viewFor(battle, side, Number(url.searchParams.get("from") ?? "0") || 0, d.version);
  const idle = Date.now() - new Date(d.updatedAt).getTime();
  return Response.json({ ...lobby(d, side), view, canClaim: !view.ended && !view.request && !view.foeDone && idle > IDLE_MS }, { headers: NO_STORE });
}

type Body = { action?: unknown; choice?: unknown; team?: unknown; title?: unknown; v?: unknown };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  const b = (await req.json().catch(() => null)) as Body | null;
  if (!b) return bad("invalid");
  let d = await getDuel(c.db, id);
  if (!d) return bad("missing", 404);

  if (b.action === "join") {
    if (d.hostId === c.user.id) return bad("self", 409);
    const team = cleanTeam(b.team);
    if (!team) return bad("invalid");
    const ok = await joinDuel(c.db, id, { userId: c.user.id, name: c.user.username ?? c.user.name, team, title: typeof b.title === "string" ? b.title : "" });
    return ok ? Response.json({ ok: true }, { headers: NO_STORE }) : bad("taken", 409);
  }
  if (b.action === "cancel") {
    return (await cancelDuel(c.db, id, c.user.id)) ? Response.json({ ok: true }, { headers: NO_STORE }) : bad("invalid", 409);
  }

  const side = sideOf(d, c.user.id);
  if (!side) return bad("forbidden", 403);
  // Both players can answer at the same moment: on a clash, read the battle again and replay once.
  for (let attempt = 0; attempt < 3; attempt++) {
    if (d.status !== "active") return bad("over", 409);
    const battle = rebuild(duelData(d));
    let who: DuelSide = side;
    let choice: string;
    if (b.action === "forfeit") choice = "forfeit";
    else if (b.action === "claim") {
      // The other player has not answered for 3 minutes while this one waits: they lose.
      const foe: DuelSide = side === "p1" ? "p2" : "p1";
      const idle = Date.now() - new Date(d.updatedAt).getTime();
      if (idle < IDLE_MS || !battle[foe]?.activeRequest || battle[foe]!.isChoiceDone()) return bad("early", 409);
      who = foe;
      choice = "forfeit";
    } else if (b.action === "choose" && typeof b.choice === "string" && b.choice.length <= 80) choice = b.choice;
    else return bad("invalid");
    if (!play(battle, who, choice)) return bad("refused", 422);
    const winner = battle.winner === battle.p1.name ? "p1" : battle.winner === battle.p2.name ? "p2" : "";
    if (await addChoice(c.db, id, d.version, { side: who, choice }, { ended: battle.ended, winner })) {
      remember(id, d.version + 1, battle);
      return Response.json({ ok: true }, { headers: NO_STORE });
    }
    d = await getDuel(c.db, id);
    if (!d) return bad("missing", 404);
  }
  return bad("busy", 409);
}
