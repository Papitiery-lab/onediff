// Vercel Cron calls this route every 10 minutes (vercel.json) with "Authorization: Bearer $CRON_SECRET".
// It opens the most visited pages so their data is already in the shared cache: after a deployment
// the cache starts empty, and without this the first visitor waited 3 to 6 s on a profile.
// Light on aoe4world: each page reads what it reads for any visitor, and most of it is cached for
// minutes to days, so a run costs a handful of requests at most.
export const maxDuration = 300;

/** French pages (the default locale), then a few English ones. Martin's two accounts are the most visited profiles. */
const PAGES = [
  "/",
  "/aoe4",
  "/aoe4/classements",
  "/aoe4/builds",
  "/aoe4/encyclopedie",
  "/aoe4/outils",
  "/aoe4/esport",
  "/lol",
  "/aoe4/joueurs/8916202",
  "/aoe4/joueurs/8916202/statistiques",
  "/aoe4/joueurs/22906154",
  "/aoe4/joueurs/22906154/statistiques",
  "/en",
  "/en/aoe4",
  // Pages that read slow, rate-limited sources (Leaguepedia, Liquipedia, YouTube, SC2 Pulse) when cold.
  "/lol/tier-list",
  "/lol/tier-list?source=pro",
  "/pronostics",
  "/aoe4/esport/tier-list",
  "/sc2/classements",
  "/tft/videos",
  "/chaines-youtube",
];

/** Three pages at a time, so the warm-up never looks like a burst of visitors to aoe4world. */
const AT_ONCE = 3;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return Response.json({ skipped: "Pas d'adresse de production" });

  const start = Date.now();
  const open = async (path: string) => {
    const t0 = Date.now();
    try {
      // The whole streamed page is read: the blocks that arrive last fill the cache too.
      const res = await fetch(`https://${host}${path}`, {
        headers: { "User-Agent": "1DIFF warm-up (Vercel Cron)", "Accept-Language": path.startsWith("/en") ? "en" : "fr" },
        signal: AbortSignal.timeout(40_000),
        cache: "no-store",
      });
      await res.text();
      return { path, status: res.status, ms: Date.now() - t0 };
    } catch (e) {
      return { path, error: String((e as Error)?.message ?? e), ms: Date.now() - t0 };
    }
  };
  const report = [];
  for (let i = 0; i < PAGES.length; i += AT_ONCE) report.push(...(await Promise.all(PAGES.slice(i, i + AT_ONCE).map(open))));
  return Response.json({ seconds: Math.round((Date.now() - start) / 1000), report });
}
