import { currentUser } from "@/core/account/current";
import { claimWeekly, wallet } from "@/core/predictions/store";

/** Claims the weekly 1Coins bonus, once per week. */
export async function POST() {
  const c = await currentUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!c) return Response.json({ error: "signin" }, { status: 401, headers });
  const given = await claimWeekly(c.db, c.user.id);
  if (given === null) return Response.json({ error: "claimed" }, { status: 409, headers });
  const w = await wallet(c.db, c.user.id);
  return Response.json({ ok: true, given, balance: w.balance }, { headers });
}
