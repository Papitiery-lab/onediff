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

const OPEN_PREFIXES = ["/compte", "/en/compte", "/confidentialite", "/en/confidentialite", "/connexion"];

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
    title: "1DIFF : accès sur invitation",
    h1: "1DIFF est fermé au public pour le moment",
    p: "Pour garder le site gratuit et sans publicité, l'accès est réservé aux comptes 1DIFF pendant que l'on cherche un financement. Si tu as un compte, connecte-toi.",
    cta: "Se connecter",
    contact: "Une question ? Écris-nous :",
    donate: "Soutenir 1DIFF (don libre)",
  },
  en: {
    lang: "en",
    title: "1DIFF: invitation only",
    h1: "1DIFF is closed to the public for now",
    p: "To keep the site free and ad-free, access is limited to 1DIFF accounts while we look for funding. If you have an account, sign in.",
    cta: "Sign in",
    contact: "A question? Write to us:",
    donate: "Support 1DIFF (free donation)",
  },
};

export function closedPage(pathname: string): string {
  const en = pathname === "/en" || pathname.startsWith("/en/");
  const t = en ? TEXT.en : TEXT.fr;
  const donate = donateUrl();
  const href = en ? "/en/compte" : "/compte";
  return `<!doctype html><html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t.title}</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#0b0d14;color:#e8eaf2;font:16px/1.5 system-ui,sans-serif;padding:24px}main{max-width:32rem}h1{font-size:1.6rem;margin:0 0 .5rem}a.l{display:inline;margin:0;padding:0;background:none;color:#ffd23f;font-weight:400;text-decoration:underline}.s{font-size:.85rem;opacity:.8;margin-top:1.5rem}a{display:inline-block;margin-top:1rem;padding:.7rem 1.2rem;border-radius:.5rem;background:#ffd23f;color:#111;font-weight:700;text-decoration:none}</style></head><body><main><h1>${t.h1}</h1><p>${t.p}</p><a href="${href}">${t.cta}</a><p class="s">${t.contact} <a class="l" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>${donate ? ` · <a class="l" href="${donate}" target="_blank" rel="noopener noreferrer">${t.donate}</a>` : ""}</p></main></body></html>`;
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
  return new NextResponse(closedPage(pathname), {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8", "retry-after": "86400", "cache-control": "public, max-age=300, s-maxage=3600" },
  });
}
