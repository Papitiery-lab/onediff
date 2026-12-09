import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

// AI crawlers and SEO scrapers: they bring no visitors, but each one walked thousands of player and game pages a day
// (ClaudeBot, GPTBot and meta-externalagent made 85 % of the traffic on 08/12), and every page they open costs a function
// run and cache writes on Vercel. robots.txt asks them to stay away; this answers 403 to those that keep coming,
// before any page is rendered. Search engines (Googlebot, Bingbot) and link previews (Discord, Facebook) still get in.
const BLOCKED_BOTS =
  /GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-SearchBot|Claude-User|anthropic-ai|CCBot|meta-externalagent|meta-webindexer|Bytespider|Amazonbot|PetalBot|Applebot-Extended|PerplexityBot|Perplexity-User|GoogleOther|Google-CloudVertexBot|cohere-ai|Diffbot|ImagesiftBot|Omgilibot|Timpibot|YouBot|AhrefsBot|SemrushBot|MJ12bot|DotBot|DataForSeoBot|BLEXBot|Barkrowler|SeekportBot|serpstatbot/i;

export default function proxy(request: NextRequest) {
  if (BLOCKED_BOTS.test(request.headers.get("user-agent") ?? "")) {
    return new NextResponse(null, { status: 403 });
  }
  return intl(request);
}

export const config = {
  // Every page, but not the sign-in callbacks, Next internals or files with an extension.
  matcher: ["/((?!api|connexion|_next|_vercel|.*\\..*).*)"],
};
