import { requestOrigin } from "@/core/site/origin";
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { LINK_STATE_COOKIE, userCookieOptions } from "@/core/account/current";
import { discordConfigured, discordLoginUrl } from "@/core/auth/discord";
import { hasDatabase } from "@/core/db";

/** Sends the player to Discord to sign in (or to add Discord to their 1DIFF account). */
export function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  if (!hasDatabase() || !discordConfigured()) return NextResponse.redirect(`${origin}/compte?erreur=config`);
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(discordLoginUrl(`${origin}/connexion/discord/retour`, state));
  res.cookies.set(LINK_STATE_COOKIE, state, { ...userCookieOptions, maxAge: 600 });
  return res;
}
