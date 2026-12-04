import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, secret, STATE_COOKIE } from "@/core/auth/session";
import { loginUrl } from "@/core/auth/steam";

/** Sends the player to Steam to sign in with one more account. */
export function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (!secret()) return NextResponse.redirect(`${origin}/compte?erreur=config`);
  const state = randomBytes(16).toString("hex");
  const returnTo = `${origin}/connexion/steam/retour?state=${state}`;
  const res = NextResponse.redirect(loginUrl(returnTo, origin));
  res.cookies.set(STATE_COOKIE, state, { ...cookieOptions, maxAge: 600 });
  return res;
}
