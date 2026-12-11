import { requestOrigin } from "@/core/site/origin";
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { currentUser, LINK_STATE_COOKIE, userCookieOptions } from "@/core/account/current";
import { battlenetConfigured, battlenetLoginUrl } from "@/core/auth/battlenet";
import { hasDatabase } from "@/core/db";

/** Sends a signed-in player to Battle.net to link their BattleTag to their 1DIFF account. */
export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  if (!hasDatabase() || !battlenetConfigured()) return NextResponse.redirect(`${origin}/compte?erreur=config`);
  if (!(await currentUser())) return NextResponse.redirect(`${origin}/compte?erreur=connexion-requise`);
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(battlenetLoginUrl(`${origin}/connexion/battlenet/retour`, state));
  res.cookies.set(LINK_STATE_COOKIE, state, { ...userCookieOptions, maxAge: 600 });
  return res;
}
