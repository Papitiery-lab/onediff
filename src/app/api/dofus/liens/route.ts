import { currentUser } from "@/core/account/current";
import { throttled, tooMany } from "@/core/account/rate-limit";
import { linkData, linkFor } from "@/games/dofus/links";

const noStore = { "Cache-Control": "private, no-store" };

/** The short link of a build. Members only, like the rest of Dofus; 60 an hour each. */
export async function POST(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  if (await throttled(c.db, `dofus-link:${c.user.id}`, 60, 60)) return tooMany();
  const body = (await req.json().catch(() => null)) as { build?: unknown } | null;
  const code = await linkFor(c.db, c.user.id, body?.build);
  return code ? Response.json({ code }, { headers: noStore }) : Response.json({ error: "build" }, { status: 400, headers: noStore });
}

/** The build behind a short link, for a link pasted in "Mes builds". */
export async function GET(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  const build = await linkData(c.db, new URL(req.url).searchParams.get("code") ?? "");
  return build ? Response.json({ build }, { headers: noStore }) : Response.json({ error: "unknown" }, { status: 404, headers: noStore });
}
