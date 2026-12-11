import { requestOrigin } from "@/core/site/origin";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/core/db";
import { createSession, IdentityTaken, saveGameAccount, signInWith, userForSession, type Identity } from "./store";
import { USER_COOKIE, userCookieOptions } from "./current";

type SteamGame = { profileId: number; name: string; steamId: string; avatar?: string };

/**
 * Ends a sign-in from a route handler: opens (or links to) the 1DIFF account, stores
 * the verified game account when there is one, and sets the session cookie.
 */
export async function finishSignIn(
  request: NextRequest,
  identity: Identity & { name: string },
  game?: SteamGame,
): Promise<NextResponse> {
  const origin = requestOrigin(request);
  const db = await getDb();
  if (!db) return NextResponse.redirect(`${origin}/compte?erreur=config`);
  const token = request.cookies.get(USER_COOKIE)?.value;
  const current = await userForSession(db, token);
  let userId: string;
  try {
    userId = await signInWith(db, identity, current?.id ?? null);
  } catch (e) {
    if (e instanceof IdentityTaken) return NextResponse.redirect(`${origin}/compte?erreur=deja-relie`);
    throw e;
  }
  if (game) {
    await saveGameAccount(db, userId, {
      game: "aoe4",
      profileId: game.profileId,
      kind: "mine",
      name: game.name,
      steamId: game.steamId,
      avatar: game.avatar ?? null,
      verified: true,
      platform: "steam",
    });
  }
  const res = NextResponse.redirect(`${origin}/compte?ajout=${current ? identity.provider : "connexion"}`);
  if (!current) res.cookies.set(USER_COOKIE, await createSession(db, userId), userCookieOptions);
  return res;
}
