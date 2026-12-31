import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { inviteGate, WOW_GATE_HEADER } from "./core/site/invite-gate";
import { comboLimited } from "./core/site/combo-limit";
import { busyResponse, shouldShed } from "./core/site/load-shed";
import { pausedGameAt } from "./core/site/features";

const intl = createMiddleware(routing);

// AI crawlers and SEO scrapers: they bring no visitors, but each one walked thousands of player and game pages a day
// (ClaudeBot, GPTBot and meta-externalagent made 85 % of the traffic on 08/12), and every page they open costs a function
// run and cache writes on Vercel. robots.txt asks them to stay away; this answers 403 to those that keep coming,
// before any page is rendered. Search engines (Googlebot, Bingbot) and link previews (Discord, Facebook) still get in.
const BLOCKED_BOTS =
  /GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-SearchBot|Claude-User|anthropic-ai|CCBot|meta-externalagent|meta-webindexer|Bytespider|Amazonbot|PetalBot|Applebot-Extended|PerplexityBot|Perplexity-User|GoogleOther|Google-CloudVertexBot|cohere-ai|Diffbot|ImagesiftBot|Omgilibot|Timpibot|YouBot|AhrefsBot|SemrushBot|MJ12bot|DotBot|DataForSeoBot|BLEXBot|Barkrowler|SeekportBot|serpstatbot/i;

export default async function proxy(request: NextRequest) {
  if (BLOCKED_BOTS.test(request.headers.get("user-agent") ?? "")) {
    return new NextResponse(null, { status: 403 });
  }
  const { pathname } = request.nextUrl;
  if (shouldShed(pathname)) return busyResponse();
  // A flood of never-seen combinations (compositions, matchups…) is refused before any page is computed.
  if (comboLimited(pathname, request.nextUrl.search, Date.now())) return busyResponse();
  const closed = await inviteGate(request);
  if (closed) {
    // WoW character, guild and auction pages without an account: a page inside the game's menu (the address stays the same).
    if (closed.headers.get(WOW_GATE_HEADER)) {
      const url = request.nextUrl.clone();
      const en = pathname === "/en" || pathname.startsWith("/en/");
      url.pathname = `${en ? "/en" : ""}/wow/connexion-requise`;
      url.search = "";
      // English already carries its prefix: a plain rewrite. French goes through the language middleware, which adds its own.
      const res = en ? NextResponse.rewrite(url) : intl(new NextRequest(url, request));
      res.headers.set("cache-control", "private, no-store");
      res.headers.set("x-robots-tag", "noindex, nofollow");
      return res;
    }
    return closed;
  }
  // The API has no language prefix: it only goes through the gate above.
  if (pathname === "/api" || pathname.startsWith("/api/")) return NextResponse.next();
  // Games on pause: every address of theirs shows the same clean page (see PAUSED_GAMES), whatever the language.
  const paused = pausedGameAt(pathname);
  if (paused) {
    const url = request.nextUrl.clone();
    url.pathname = `${pathname === "/en" || pathname.startsWith("/en/") ? "/en" : ""}/jeu-en-pause/${paused}`;
    url.search = "";
    return intl(new NextRequest(url, request));
  }
  return intl(request);
}

export const config = {
  // Every page and the API (the invitation gate covers both), but not the sign-in callbacks, Next internals or files with an extension.
  matcher: ["/((?!connexion|_next|_vercel|.*\\..*).*)"],
};
