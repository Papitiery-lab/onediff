import { currentUser } from "@/core/account/current";
import { throttled, tooMany } from "@/core/account/rate-limit";
import { cleanTeam } from "@/games/pokemon/arena/duel";
import { createDuel, myDuels, newDuelId } from "@/games/pokemon/arena/duel-store";
import { newSeed } from "@/games/pokemon/arena/engine";

/** Battles between 1DIFF players: the list of the user's battles (GET) and a new challenge to share (POST). */
const NO_STORE = { "Cache-Control": "private, no-store" };
const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: NO_STORE });

export async function GET() {
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  const list = await myDuels(c.db, c.user.id);
  return Response.json(
    {
      duels: list.map((d) => ({
        id: d.id,
        mode: d.mode,
        status: d.status,
        mine: d.hostId === c.user.id,
        foe: d.hostId === c.user.id ? d.guestName : d.hostName,
        won: d.status === "ended" ? d.winner === (d.hostId === c.user.id ? "p1" : "p2") : null,
        updatedAt: d.updatedAt,
      })),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: Request) {
  const c = await currentUser();
  if (!c) return bad("signin", 401);
  if (await throttled(c.db, `api:duel:${c.user.id}`, 20, 10)) return tooMany();
  const b = (await req.json().catch(() => null)) as { mode?: unknown; team?: unknown; title?: unknown } | null;
  const mode = b?.mode === "solo" ? "solo" : b?.mode === "double" ? "double" : null;
  const team = cleanTeam(b?.team);
  if (!mode || !team) return bad("invalid");
  const id = newDuelId();
  await createDuel(c.db, { id, userId: c.user.id, name: c.user.username ?? c.user.name, mode, seed: newSeed(), team, title: typeof b?.title === "string" ? b.title : "" });
  return Response.json({ id }, { headers: NO_STORE });
}
