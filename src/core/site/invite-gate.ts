import { NextResponse, type NextRequest } from "next/server";
import { CONTACT_EMAIL } from "@/core/contact";
import { donateUrl } from "@/core/donate";
import { sessionIsValid } from "./session-check";

/**
 * Site access (SITE_ACCESS): "closed" shuts the whole site (formerly "invite", a switch for the free Vercel plan); any other value leaves it
 * public, and only the League of Legends and TFT pages ask for a sign-in (see isMembersPath). Notes below describe the closed mode.
 *
 * Vercel Hobby only includes 4 h of function time a month: past that the whole site is paused for 30 days. With the
 * switch on, visitors without a 1DIFF sign-in cookie get one tiny static page (no render, no database, no cache write)
 * and the sign-in pages stay open. Remove the variable (or set it to anything else) and redeploy to reopen the site.
 *
 * The cookie must match a live session (see session-check.ts, kept in memory for a minute): it stops crawlers and passers-by,
 * which is the point (the cost), and the account pages still verify the session themselves.
 */
export const INVITE_COOKIE = "1diff_sid";

/** Set on the gate answer of a WoW heavy page: the proxy then shows /wow/connexion-requise (inside the game menu) instead of the bare page. */
export const WOW_GATE_HEADER = "x-wow-gate";

const OPEN_PREFIXES = ["/compte", "/en/compte", "/confidentialite", "/en/confidentialite", "/merci", "/en/merci", "/connexion"];

/** The whole site closed (SITE_ACCESS=closed). Any other value, "invite" included, leaves the site open apart from the members' pages. */
export function isSiteClosed(env: string | undefined = process.env.SITE_ACCESS): boolean {
  return env?.trim().toLowerCase() === "closed";
}

/**
 * Pages that need a sign-in even though the site is public (Martin, 12/12): League of Legends and Teamfight Tactics, because of the
 * Riot key limits, and Dofus PvP (Martin, 26/12: private to accounts while Ankama has not answered). The pages, their data routes and the English versions.
 */
export function isMembersPath(pathname: string): boolean {
  return /^(\/en)?\/(lol|tft|dofus)(\/|$)/.test(pathname) || /^\/api\/(lol|tft|dofus)(\/|$)/.test(pathname);
}

/**
 * Heavy pages (one per player, character or guild, or a live analysis): each render calls aoe4world / Raider.io / Blizzard and holds big
 * answers in memory. 18/12: a crawler opening ~500 of them a minute crashed the server in a loop for hours, so for now they need a sign-in
 * (same 1diff_sid cookie as LoL and TFT). Lists, guides, encyclopedia and meta pages stay open. To reopen them, return false below.
 */
const HEAVY_PAGES_NEED_SIGN_IN = true;
export function isHeavyPath(pathname: string): boolean {
  if (!HEAVY_PAGES_NEED_SIGN_IN) return false;
  return /^(\/en)?\/(aoe4\/(joueurs|recherche|partie-en-cours|encyclopedie\/recherche|outils\/meilleures-parties)|sc2\/joueurs|wow\/(personnage|guilde|forever\/(personnage|guilde|eu|us|hotel-des-ventes)))(\/|$)/.test(pathname);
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

const HEAVY_TEXT = {
  fr: {
    title: "1DIFF : page réservée aux comptes",
    h1: "Cette page est réservée aux comptes",
    p1: "Les fiches de joueurs, de personnages et de guildes demandent un compte gratuit pour le moment : le site a été très sollicité par des robots et on protège les serveurs.",
    p2: "Connecte-toi en quelques secondes. Tout le reste de 1DIFF (guides, encyclopédie, méta, classements) reste ouvert à tous.",
  },
  en: {
    title: "1DIFF: page for signed-in players",
    h1: "This page needs an account for now",
    p1: "Player, character and guild pages need a free account for the moment: the site was hit hard by bots and we are protecting the servers.",
    p2: "Sign in in a few seconds. Everything else on 1DIFF (guides, encyclopedia, meta, rankings) stays open to everyone.",
  },
};

const MEMBERS_TEXT = {
  fr: {
    title: "1DIFF : LoL et TFT sur compte",
    h1: "League of Legends et TFT sont réservés aux comptes",
    p1: "Pour League of Legends et Teamfight Tactics, connecte-toi ou crée un compte gratuit en quelques secondes. Tout le reste de 1DIFF reste ouvert à tous.",
    p2: "Tu peux aussi découvrir les autres jeux sans compte : Age of Empires IV, StarCraft II, WoW, Dawn of War IV, Pokémon Champions…",
    home: "Retour à l'accueil",
  },
  en: {
    title: "1DIFF: LoL and TFT need an account",
    h1: "League of Legends and TFT are for signed-in players",
    p1: "For League of Legends and Teamfight Tactics, sign in or create a free account in a few seconds. Everything else on 1DIFF stays open to everyone.",
    p2: "You can also explore the other games without an account: Age of Empires IV, StarCraft II, WoW, Dawn of War IV, Pokémon Champions…",
    home: "Back to the home page",
  },
};

const DOFUS_TEXT = {
  fr: {
    title: "1DIFF : Dofus PvP sur compte",
    h1: "Dofus PvP est réservé aux comptes",
    p1: "La rubrique Dofus PvP (constructeur de build, suivi Kolizéum, encyclopédie) est en avant-première : connecte-toi ou crée un compte gratuit en quelques secondes pour l'essayer.",
    p2: "Site de fans, sans lien avec Ankama. Tout le reste de 1DIFF reste ouvert à tous.",
  },
  en: {
    title: "1DIFF: Dofus PvP needs an account",
    h1: "Dofus PvP is for signed-in players",
    p1: "The Dofus PvP section (build planner, Kolizeum tracker, encyclopedia) is a preview: sign in or create a free account in a few seconds to try it.",
    p2: "Fan site, not affiliated with Ankama. Everything else on 1DIFF stays open to everyone.",
  },
};

export function closedPage(pathname: string, members = false, heavy = false): string {
  const en = pathname === "/en" || pathname.startsWith("/en/");
  const base = en ? TEXT.en : TEXT.fr;
  const dofus = members && !heavy && /^(\/en)?\/dofus(\/|$)/.test(pathname);
  const t = heavy ? { ...base, ...MEMBERS_TEXT[en ? "en" : "fr"], ...HEAVY_TEXT[en ? "en" : "fr"] } : dofus ? { ...base, ...MEMBERS_TEXT[en ? "en" : "fr"], ...DOFUS_TEXT[en ? "en" : "fr"] } : members ? { ...base, ...(en ? MEMBERS_TEXT.en : MEMBERS_TEXT.fr) } : base;
  const donate = donateUrl();
  const href = en ? "/en/compte" : "/compte";
  const css =
    "*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;color:#f7e8c8;font:16px/1.6 system-ui,-apple-system,Segoe UI,sans-serif;background:radial-gradient(60rem 30rem at 50% -10%,rgba(255,143,31,.22),transparent 70%),#120904}" +
    "main{max-width:34rem;text-align:center}img{width:min(15rem,70vw);height:auto;margin:0 auto 1.5rem;display:block}" +
    "h1{font-size:clamp(1.5rem,5vw,2rem);line-height:1.2;margin:0 0 1rem}p{margin:0 0 .9rem;color:#e9d8b4}" +
    ".b{display:inline-block;margin:.6rem 0 1.4rem;padding:.85rem 1.5rem;border-radius:.75rem;background:#ff8f1f;color:#1b0f08;font-weight:700;text-decoration:none;box-shadow:0 0 28px rgba(255,143,31,.35)}.b:hover,.b:focus-visible{background:#f6b52a}" +
    ".beta{display:inline-block;vertical-align:middle;padding:.15rem .5rem;border:1px solid #ff8f1f;border-radius:.4rem;background:rgba(255,143,31,.15);color:#f6b52a;font-size:.65rem;letter-spacing:.1em}.s{font-size:.9rem;color:#a8937a}.l{color:#f6b52a;text-decoration:underline}";
  const home = members ? `<a class="l" href="${en ? "/en" : "/"}">${(en ? MEMBERS_TEXT.en : MEMBERS_TEXT.fr).home}</a> · ` : "";
  const extra = `${home}${t.contact} <a class="l" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>${donate ? ` · <a class="l" href="${donate}" target="_blank" rel="noopener noreferrer">${t.donate}</a>` : ""}`;
  return `<!doctype html><html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#120904"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/app-icons/icon-192.png"><title>${t.title}</title><style>${css}</style></head><body><main><img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width="240" height="135"><h1>${t.h1} <span class="beta">BETA</span></h1><p>${t.p1}</p><p>${t.p2}</p><a class="b" href="${href}">${t.cta}</a><p class="s">${extra}</p></main><script>if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).catch(function(){})</script></body></html>`;
}

/** The answer to give instead of the page, or null when the request may go on. */
export async function inviteGate(request: NextRequest): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  const closed = isSiteClosed();
  const heavy = !closed && isHeavyPath(pathname);
  const members = isMembersPath(pathname) || heavy;
  if (!closed && !members) return null;
  if (isOpenPath(pathname)) return null;
  // Scheduled jobs (they send the cron secret) and signed-in visitors go through.
  if (request.headers.get("authorization")?.startsWith("Bearer ")) return null;
  // A real session, not just a cookie of that name: a made-up cookie gets the same answer as no cookie at all.
  const token = request.cookies.get(INVITE_COOKIE)?.value;
  if (token && (await sessionIsValid(token))) return null;
  const isApi = pathname === "/api" || pathname.startsWith("/api/");
  if (isApi) return new NextResponse(JSON.stringify({ error: members && !closed ? "sign_in_required" : "invite_only" }), { status: 401, headers: { "content-type": "application/json" } });
  if (!closed) {
    // A members' page: depends on the cookie, so never kept by a cache. It answers 200 + noindex rather than 401: every page links
    // to /lol and /tft, and Google Search Console counted those 401s as "blocked by another 4xx problem". A noindex page is a
    // normal, expected exclusion there. The data routes (/api/...) keep their 401.
    // WoW's heavy pages are answered by the proxy with a page inside the game's menu (see WOW_GATE_HEADER and /wow/connexion-requise).
    const wow = heavy && /^(\/en)?\/wow(\/|$)/.test(pathname);
    return new NextResponse(closedPage(pathname, true, heavy), {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex, nofollow", ...(wow ? { [WOW_GATE_HEADER]: "1" } : {}) },
    });
  }
  // The home page answers 200 (still noindex): PWABuilder and the Microsoft Store checks read the manifest and the service
  // worker from it, and a 503 there makes them see "no manifest". Every other page keeps the 503.
  const isHome = pathname === "/" || pathname === "/en";
  return new NextResponse(closedPage(pathname), {
    status: isHome ? 200 : 503,
    headers: { "content-type": "text/html; charset=utf-8", "retry-after": "86400", "cache-control": "public, max-age=300, s-maxage=3600" },
  });
}
