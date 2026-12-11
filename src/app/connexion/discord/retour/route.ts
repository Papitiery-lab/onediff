import { requestOrigin } from "@/core/site/origin";
import { NextResponse, type NextRequest } from "next/server";
import { LINK_STATE_COOKIE } from "@/core/account/current";
import { finishSignIn } from "@/core/account/sign-in";
import { discordUser } from "@/core/auth/discord";

/** Discord sends the player back here with a one-time code. */
export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const p = request.nextUrl.searchParams;
  const fail = (q: string) => {
    const res = NextResponse.redirect(`${origin}/compte?erreur=${q}`);
    res.cookies.delete(LINK_STATE_COOKIE);
    return res;
  };
  if (!p.get("state") || p.get("state") !== request.cookies.get(LINK_STATE_COOKIE)?.value) return fail("session");
  const code = p.get("code");
  if (!code) return fail("annule");
  const user = await discordUser(code, `${origin}/connexion/discord/retour`).catch(() => null);
  if (!user) return fail("discord");
  const name = user.global_name || user.username;
  const res = await finishSignIn(request, { provider: "discord", subject: user.id, label: `@${user.username}`, name });
  res.cookies.delete(LINK_STATE_COOKIE);
  return res;
}
