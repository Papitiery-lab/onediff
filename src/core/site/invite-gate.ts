import { NextResponse, type NextRequest } from "next/server";
import { CONTACT_EMAIL } from "@/core/contact";
import { donateUrl } from "@/core/donate";

/**
 * "Invitation only" mode, a switch for the free Vercel plan (SITE_ACCESS=invite in the environment variables).
 *
 * Vercel Hobby only includes 4 h of function time a month: past that the whole site is paused for 30 days. With the
 * switch on, visitors without a 1DIFF sign-in cookie get one tiny static page (no render, no database, no cache write)
 * and the sign-in pages stay open. Remove the variable (or set it to anything else) and redeploy to reopen the site.
 *
 * The cookie is only checked for presence here: it stops crawlers and passers-by, which is the point (the cost), and
 * the account pages still verify the session themselves.
 */
export const INVITE_COOKIE = "1diff_sid";

const OPEN_PREFIXES = ["/compte", "/en/compte", "/confidentialite", "/en/confidentialite", "/merci", "/en/merci", "/connexion"];

export function isInviteOnly(env: string | undefined = process.env.SITE_ACCESS): boolean {
  return env?.trim().toLowerCase() === "invite";
}

/** Paths that stay reachable without signing in: the account page (to sign in), legal text and sign-in callbacks. */
export function isOpenPath(pathname: string): boolean {
  return OPEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const TEXT = {
  fr: {
    lang: "fr",
    title: "1DIFF : bêta fermée",
    h1: "1DIFF est en bêta fermée",
    p1: "1DIFF est en bêta fermée : connecte-toi ou crée un compte gratuit pour tester, tes retours nous aident à ouvrir à tout le monde.",
    p2: "Une fois connecté, n'hésite pas à soutenir le projet : chaque coup de pouce nous aide à rouvrir le site à tout le monde et à le garder gratuit et sans publicité.",
    cta: "Se connecter ou créer un compte",
    contact: "Une question ? Écris-nous :",
    donate: "Soutenir 1DIFF (don libre)",
  },
  en: {
    lang: "en",
    title: "1DIFF: closed beta",
    h1: "1DIFF is in closed beta",
    p1: "1DIFF is in closed beta: sign in or create a free account to test it, your feedback helps us open to everyone.",
    p2: "Once you are in, feel free to support the project: every bit of help lets us reopen the site to everyone and keep it free and ad-free.",
    cta: "Sign in or create an account",
    contact: "A question? Write to us:",
    donate: "Support 1DIFF (free donation)",
  },
};

export function closedPage(pathname: string): string {
  const en = pathname === "/en" || pathname.startsWith("/en/");
  const t = en ? TEXT.en : TEXT.fr;
  const donate = donateUrl();
  const href = en ? "/en/compte" : "/compte";
  const css =
    "*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;color:#f7e8c8;font:16px/1.6 system-ui,-apple-system,Segoe UI,sans-serif;background:radial-gradient(60rem 30rem at 50% -10%,rgba(255,143,31,.22),transparent 70%),#120904}" +
    "main{max-width:34rem;text-align:center}img{width:min(15rem,70vw);height:auto;margin:0 auto 1.5rem;display:block}" +
    "h1{font-size:clamp(1.5rem,5vw,2rem);line-height:1.2;margin:0 0 1rem}p{margin:0 0 .9rem;color:#e9d8b4}" +
    ".b{display:inline-block;margin:.6rem 0 1.4rem;padding:.85rem 1.5rem;border-radius:.75rem;background:#ff8f1f;color:#1b0f08;font-weight:700;text-decoration:none;box-shadow:0 0 28px rgba(255,143,31,.35)}.b:hover,.b:focus-visible{background:#f6b52a}" +
    ".beta{display:inline-block;vertical-align:middle;padding:.15rem .5rem;border:1px solid #ff8f1f;border-radius:.4rem;background:rgba(255,143,31,.15);color:#f6b52a;font-size:.65rem;letter-spacing:.1em}.s{font-size:.9rem;color:#a8937a}.l{color:#f6b52a;text-decoration:underline}";
  const extra = `${t.contact} <a class="l" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>${donate ? ` · <a class="l" href="${donate}" target="_blank" rel="noopener noreferrer">${t.donate}</a>` : ""}`;
  return `<!doctype html><html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#120904"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/app-icons/icon-192.png"><title>${t.title}</title><style>${css}</style></head><body><main><img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width="240" height="135"><h1>${t.h1} <span class="beta">BETA</span></h1><p>${t.p1}</p><p>${t.p2}</p><a class="b" href="${href}">${t.cta}</a><p class="s">${extra}</p></main><script>if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).catch(function(){})</script></body></html>`;
}

/** The answer to give instead of the page, or null when the request may go on. */
export function inviteGate(request: NextRequest): NextResponse | null {
  if (!isInviteOnly()) return null;
  const { pathname } = request.nextUrl;
  if (isOpenPath(pathname)) return null;
  // Scheduled jobs (Vercel sends the cron secret) and signed-in visitors go through.
  if (request.headers.get("authorization")?.startsWith("Bearer ")) return null;
  if (request.cookies.get(INVITE_COOKIE)?.value) return null;
  const isApi = pathname === "/api" || pathname.startsWith("/api/");
  if (isApi) return new NextResponse(JSON.stringify({ error: "invite_only" }), { status: 401, headers: { "content-type": "application/json" } });
  // The home page answers 200 (still noindex): PWABuilder and the Microsoft Store checks read the manifest and the service
  // worker from it, and a 503 there makes them see "no manifest". Every other page keeps the 503.
  const isHome = pathname === "/" || pathname === "/en";
  return new NextResponse(closedPage(pathname), {
    status: isHome ? 200 : 503,
    headers: { "content-type": "text/html; charset=utf-8", "retry-after": "86400", "cache-control": "public, max-age=300, s-maxage=3600" },
  });
}
