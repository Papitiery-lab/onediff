import { requestOrigin } from "@/core/site/origin";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/core/db";
import { consumeSignupToken } from "@/core/account/credentials";
import { createSession } from "@/core/account/store";
import { USER_COOKIE, userCookieOptions } from "@/core/account/current";

/** The link from the sign-up e-mail: proves the address, creates the account and signs in. Once, 15 minutes. */
export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const token = request.nextUrl.searchParams.get("jeton");
  const db = await getDb();
  if (!db) return NextResponse.redirect(`${origin}/compte?erreur=config`);
  const made = token ? await consumeSignupToken(db, token) : null;
  if (!made) return NextResponse.redirect(`${origin}/compte?erreur=lien`);
  if (made === "exists") return NextResponse.redirect(`${origin}/compte?erreur=deja-relie`);
  const res = NextResponse.redirect(`${origin}/compte?ajout=${made.username ? "inscription" : "inscription-sans-pseudo"}`);
  res.cookies.set(USER_COOKIE, await createSession(db, made.userId), userCookieOptions);
  return res;
}
