import { cookies } from "next/headers";
import { getDb, hasDatabase, type Db } from "@/core/db";
import { gameAccounts, identities, platformAccounts, SESSION_DAYS, userForSession, type GameAccount, type Identity, type PlatformAccount, type User } from "./store";

export const USER_COOKIE = "1diff_sid";
export const LINK_STATE_COOKIE = "1diff_oauth_state";

export const userCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * SESSION_DAYS,
};

/** The signed-in 1DIFF account, or null (also null when the site has no database yet). */
export async function currentUser(): Promise<{ db: Db; user: User } | null> {
  if (!hasDatabase()) return null;
  // Read the cookie first: it marks the render as per-request, so the build never queries the database.
  const token = (await cookies()).get(USER_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const user = await userForSession(db, token);
  return user ? { db, user } : null;
}

export type AccountView = { user: User; identities: Identity[]; mine: GameAccount[]; favorites: GameAccount[]; platforms: PlatformAccount[] };

export async function currentAccount(): Promise<AccountView | null> {
  const c = await currentUser();
  if (!c) return null;
  const [ids, games, platforms] = await Promise.all([identities(c.db, c.user.id), gameAccounts(c.db, c.user.id), platformAccounts(c.db, c.user.id)]);
  return {
    user: c.user,
    identities: ids,
    mine: games.filter((g) => g.kind === "mine"),
    favorites: games.filter((g) => g.kind === "favorite"),
    platforms,
  };
}
