import { requestOrigin } from "@/core/site/origin";
import { NextResponse, type NextRequest } from "next/server";
import { currentUser, LINK_STATE_COOKIE } from "@/core/account/current";
import { platformAccounts, savePlatformAccount, saveWowCharacters } from "@/core/account/store";
import { MAX_PER_PLATFORM } from "@/core/account/platforms";
import { battlenetCharacters, battlenetUser } from "@/core/auth/battlenet";

/** Battle.net sends the player back here with a one-time code; the BattleTag is stored as a verified account. */
export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const p = request.nextUrl.searchParams;
  const done = (q: string) => {
    const res = NextResponse.redirect(`${origin}/compte?${q}`);
    res.cookies.delete(LINK_STATE_COOKIE);
    return res;
  };
  if (!p.get("state") || p.get("state") !== request.cookies.get(LINK_STATE_COOKIE)?.value) return done("erreur=session");
  const code = p.get("code");
  if (!code) return done("erreur=annule");
  const c = await currentUser();
  if (!c) return done("erreur=connexion-requise");
  const user = await battlenetUser(code, `${origin}/connexion/battlenet/retour`).catch((e) => {
    console.error(e);
    return null;
  });
  if (!user) return done("erreur=battlenet");
  const known = (await platformAccounts(c.db, c.user.id)).filter((x) => x.platform === "battlenet");
  if (known.length >= MAX_PER_PLATFORM && !known.some((x) => x.externalId === String(user.id))) return done("erreur=trop-de-comptes");
  await savePlatformAccount(c.db, c.user.id, { platform: "battlenet", externalId: String(user.id), label: user.battletag, verified: true });
  // The characters come with the same sign-in; a failure here never blocks the link.
  await battlenetCharacters(user.token)
    .then((list) => saveWowCharacters(c.db, c.user.id, list))
    .catch((e) => console.error(e));
  return done("ajout=battlenet");
}
