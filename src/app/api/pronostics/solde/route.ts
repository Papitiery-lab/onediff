import { currentUser } from "@/core/account/current";
import { wallet } from "@/core/predictions/store";

/** The member's 1Coins, for the header balance. Never cached. */
export async function GET() {
  const c = await currentUser();
  if (!c) return Response.json({ error: "signin" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const w = await wallet(c.db, c.user.id);
  return Response.json({ balance: w.balance, pending: w.pending }, { headers: { "Cache-Control": "private, no-store" } });
}
