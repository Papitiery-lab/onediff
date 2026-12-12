import { cookies } from "next/headers";
import { hasDatabase } from "@/core/db";
import { currentAccount } from "@/core/account/current";
import { cookieOptions, decode, EMPTY, encode, secret, SESSION_COOKIE, type Session } from "./session";

/** The current player's linked accounts (empty when sign-in is not configured). */
export async function readSession(): Promise<Session> {
  // Always per-request, also in a build that did not know the database or the secret (see currentUser).
  const jar = await cookies();
  // With a database, the 1DIFF account holds the game accounts; the cookie list is the fallback before it exists.
  if (hasDatabase()) {
    const a = await currentAccount();
    if (!a) return EMPTY;
    const aoe4 = a.mine.filter((g) => g.game === "aoe4");
    return {
      steam: aoe4.filter((g) => g.steamId).map((g) => ({ steamId: g.steamId!, profileId: g.profileId, name: g.name, avatar: g.avatar ?? undefined })),
      manual: aoe4.filter((g) => !g.steamId).map((g) => ({ profileId: g.profileId, name: g.name })),
    };
  }
  const key = secret();
  if (!key) return EMPTY;
  return decode(jar.get(SESSION_COOKIE)?.value, key);
}

export async function writeSession(session: Session): Promise<void> {
  const key = secret();
  if (!key) return;
  const jar = await cookies();
  if (session.steam.length === 0 && session.manual.length === 0) jar.delete(SESSION_COOKIE);
  else jar.set(SESSION_COOKIE, encode(session, key), cookieOptions);
}
