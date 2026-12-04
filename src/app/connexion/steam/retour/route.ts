import { NextResponse, type NextRequest } from "next/server";
import { getPlayerBySteamId } from "@/games/aoe4/aoe4world/client";
import { addSteam, cookieOptions, decode, encode, secret, SESSION_COOKIE, STATE_COOKIE } from "@/core/auth/session";
import { verify } from "@/core/auth/steam";

/** Steam sends the player back here: check the answer with Steam, then link the account. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const back = (q: string) => {
    const res = NextResponse.redirect(`${origin}/compte?${q}`);
    res.cookies.delete(STATE_COOKIE);
    return res;
  };
  const key = secret();
  if (!key) return back("erreur=config");

  const params = request.nextUrl.searchParams;
  const state = params.get("state");
  // The state ties Steam's answer to a sign-in started from this browser.
  if (!state || state !== request.cookies.get(STATE_COOKIE)?.value) return back("erreur=session");
  if (params.get("openid.mode") === "cancel") return back("erreur=annule");

  const steamId = await verify(params, `${origin}/connexion/steam/retour?state=${state}`).catch(() => null);
  if (!steamId) return back("erreur=steam");

  const player = await getPlayerBySteamId(steamId).catch(() => null);
  const session = addSteam(decode(request.cookies.get(SESSION_COOKIE)?.value, key), {
    steamId,
    profileId: player?.profile_id ?? null,
    name: player?.name ?? `Steam ${steamId.slice(-4)}`,
    avatar: player?.avatars?.small,
  });
  const res = back(player ? "ajout=steam" : "ajout=steam-sans-profil");
  res.cookies.set(SESSION_COOKIE, encode(session, key), cookieOptions);
  return res;
}
