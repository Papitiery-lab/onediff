import { NextResponse } from "next/server";
import { currentAccount } from "@/core/account/current";
import { accountLevels } from "@/core/account/levels";

/** Levels of every game account of the signed-in player (JSON), for any page that wants a summary. */
export async function GET() {
  const a = await currentAccount();
  if (!a) return NextResponse.json({ error: "connexion" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.json({ levels: await accountLevels(a) }, { headers: { "Cache-Control": "private, no-store" } });
}
