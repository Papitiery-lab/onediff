import { cookies } from "next/headers";
import { cookieOptions, decode, EMPTY, encode, secret, SESSION_COOKIE, type Session } from "./session";

/** The current player's linked accounts (empty when sign-in is not configured). */
export async function readSession(): Promise<Session> {
  const key = secret();
  if (!key) return EMPTY;
  return decode((await cookies()).get(SESSION_COOKIE)?.value, key);
}

export async function writeSession(session: Session): Promise<void> {
  const key = secret();
  if (!key) return;
  const jar = await cookies();
  if (session.steam.length === 0 && session.manual.length === 0) jar.delete(SESSION_COOKIE);
  else jar.set(SESSION_COOKIE, encode(session, key), cookieOptions);
}
