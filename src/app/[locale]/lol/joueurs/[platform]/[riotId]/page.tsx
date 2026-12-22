/* eslint-disable @next/next/no-img-element */
import { Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDb } from "@/core/db";
import { intlLocale, num, type Lang } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { cn } from "@/lib/utils";
import { rateGame } from "@/games/lol/analysis/rating";
import { GameCard, type T } from "@/games/lol/components/game-card";
import { ChampIcon, makeDd, Score } from "@/games/lol/components/game-parts";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { RankEmblem } from "@/games/lol/components/rank-emblem";
import { toggleRiotFavorite } from "@/games/lol/players/actions";
import { loadProfile, type RankEntry } from "@/games/lol/players/load";
import { riotAccounts } from "@/games/lol/players/mine";
import { recordPlayer } from "@/games/lol/players/store";
import { rankHistory, recordRanks } from "@/games/lol/players/history";
import { topPercent } from "@/games/lol/players/rank-percent";
import { RankHistory } from "@/games/lol/components/rank-history";
import { hasRiotKey } from "@/games/lol/riot/client";
import { isModeId, isPlatform, MODES, parseRiotId, PLATFORMS, riotIdSlug, type ModeId, type Platform } from "@/games/lol/riot/regions";

const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);
const STEP = 10;
const MAX = 40;

type Search = { mode?: string; n?: string };
type TP = Awaited<ReturnType<typeof getTranslations<"LolProfile">>>;

function RankCard({ label, e, t }: { label: string; e?: RankEntry; t: TP }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
      {e ? <RankEmblem tier={e.tier} size={64} /> : <span className="size-16 shrink-0 rounded-full bg-muted/50" aria-hidden />}
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {e ? (
          <>
            <p className="score text-lg">
              {t(`tier${e.tier}` as "tierGOLD")}
              {APEX.has(e.tier) ? "" : ` ${e.rank}`}
            </p>
            {e.queueType === "RANKED_SOLO_5x5" && topPercent(e.tier, e.rank) != null ? (
              <p className="text-xs text-primary">{t("topPercent", { n: String(topPercent(e.tier, e.rank)).replace(".", t("decimal")) })}</p>
            ) : null}
            <p className="text-sm text-muted-foreground">
              {t("lp", { n: e.leaguePoints })} · {t("wl", { w: e.wins, l: e.losses })} ({Math.round((e.wins / Math.max(1, e.wins + e.losses)) * 100)} %)
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("unranked")}</p>
        )}
      </div>
    </div>
  );
}

async function Profile({ params, searchParams }: { params: Promise<{ platform: string; riotId: string }>; searchParams: Promise<Search> }) {
  const [t, tg, lang, { platform: p, riotId }, sp] = await Promise.all([
    getTranslations("LolProfile"),
    getTranslations("LolGame"),
    getLocale() as Promise<Lang>,
    params,
    searchParams,
  ]);
  if (!isPlatform(p)) notFound();
  const platform: Platform = p;
  const id = parseRiotId(decodeURIComponent(riotId));
  if (!id) notFound();
  if (!hasRiotKey()) return <p className="text-muted-foreground">{t("noKey")}</p>;
  const mode: ModeId = isModeId(sp.mode) ? sp.mode : "all";
  const count = Math.min(MAX, Math.max(STEP, Number(sp.n) || STEP));

  const data = await loadProfile(platform, id.gameName, id.tagLine, mode, count);
  if ("error" in data) return <p className="text-danger">{data.error}</p>;
  if (!data.account) return <p className="text-muted-foreground">{t("noPlayer", { id: `${id.gameName}#${id.tagLine}`, server: PLATFORMS[platform].label })}</p>;
  const { account, summoner, ranks, matches, ids, version, champions, runes } = data;

  // What the visitor looked up feeds the suggestions of the search; own accounts and favorites say who is who.
  // The database is far from the server: its round trips run side by side, not one after the other.
  const db = await getDb().catch(() => null);
  const [history, mine, user] = await Promise.all([
    db
      ? recordRanks(db, "lol", account.puuid, ranks)
          .then(() => rankHistory(db, "lol", account.puuid))
          .catch(() => [])
      : Promise.resolve([]),
    riotAccounts("lol").catch(() => []),
    import("@/core/account/current").then((m) => m.currentUser()).catch(() => null),
    db ? recordPlayer(db, { platform, gameName: account.gameName, tagLine: account.tagLine }).catch(() => undefined) : Promise.resolve(),
  ]);
  const same = (a: { gameName: string; tagLine: string }) => a.gameName.toLowerCase() === account.gameName.toLowerCase() && a.tagLine.toLowerCase() === account.tagLine.toLowerCase();
  const isMine = mine.some((a) => a.kind === "mine" && same(a));
  const isFav = mine.some((a) => a.kind === "favorite" && same(a));
  const signedIn = user !== null;

  const dd = makeDd(version, champions, runes);
  const hrefBase = `/lol/joueurs/${platform}/${riotIdSlug(account.gameName, account.tagLine)}`;
  const rows = matches.flatMap((m) => {
    const rated = rateGame(m);
    const me = rated.find((r) => r.p.puuid === account.puuid);
    return me ? [{ m, rated, me }] : [];
  });
  const played = rows.filter((r) => r.m.info.gameDuration >= 240);
  const n = played.length;
  const sum = (f: (r: (typeof rows)[number]) => number) => played.reduce((s, r) => s + f(r), 0);
  const wins = played.filter((r) => r.me.p.win).length;
  const champCount = new Map<number, { games: number; wins: number }>();
  for (const r of played) {
    const c = champCount.get(r.me.p.championId) ?? { games: 0, wins: 0 };
    c.games++;
    if (r.me.p.win) c.wins++;
    champCount.set(r.me.p.championId, c);
  }
  const topChamps = [...champCount.entries()].sort((a, b) => b[1].games - a[1].games).slice(0, 5);
  const cumul = isMine && mine.filter((a) => a.kind === "mine").length > 1;
  const modeHref = (m: ModeId) => `${hrefBase}${m === "all" ? "" : `?mode=${m}`}`;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-4">
        {summoner && (
          <img src={`https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${summoner.profileIconId}.png`} alt="" width={64} height={64} className="size-16 shrink-0 rounded-xl border border-border" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight break-all sm:text-3xl">
            {account.gameName}
            <span className="text-muted-foreground">#{account.tagLine}</span>
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>{PLATFORMS[platform].name}</span>
            {summoner && <span>· {t("level", { n: summoner.summonerLevel })}</span>}
            {isMine && <span className="rounded bg-brand/15 px-1.5 text-xs font-semibold text-brand-text">{t("mine")}</span>}
          </p>
        </div>
        {signedIn && !isMine && (
          <form action={toggleRiotFavorite}>
            <input type="hidden" name="game" value="lol" />
            <input type="hidden" name="platform" value={platform} />
            <input type="hidden" name="gameName" value={account.gameName} />
            <input type="hidden" name="tagLine" value={account.tagLine} />
            <input type="hidden" name="on" value={isFav ? "1" : "0"} />
            <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-info" aria-pressed={isFav}>
              <Star className={cn("size-4", isFav && "fill-mustard text-mustard-text")} aria-hidden />
              {isFav ? t("unfavorite") : t("favorite")}
            </button>
          </form>
        )}
        <Link
          href={`/lol/joueurs/${platform}/${riotIdSlug(account.gameName, account.tagLine)}/en-direct`}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-danger"
        >
          <span className="size-2 rounded-full bg-danger" aria-hidden />
          {t("live")}
        </Link>
        {cumul && (
          <Link href="/lol/comptes" className="text-sm text-brand-text hover:underline">
            {t("cumul")} →
          </Link>
        )}
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        <RankCard label={t("rankedSolo")} e={ranks.find((e) => e.queueType === "RANKED_SOLO_5x5")} t={t} />
        <RankCard label={t("rankedFlex")} e={ranks.find((e) => e.queueType === "RANKED_FLEX_SR")} t={t} />
      </section>

      <RankHistory rows={history} queues={[{ id: "RANKED_SOLO_5x5", label: t("rankedSolo") }, { id: "RANKED_FLEX_SR", label: t("rankedFlex") }]} />

      <nav aria-label={t("modes")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {MODES.map((m) => (
          <Link
            key={m.id}
            href={modeHref(m.id)}
            aria-current={m.id === mode ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              m.id === mode ? "border-brand bg-brand/15 font-semibold text-brand-text" : "border-border hover:border-info",
            )}
          >
            {t(`mode${m.id}` as "modeall")}
          </Link>
        ))}
      </nav>

      {n > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("overThe", { n })}</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat label={t("winrate")} value={`${Math.round((wins / n) * 100)} %`} sub={t("wl", { w: wins, l: n - wins })} />
            <Stat
              label={t("avgKda")}
              value={`${num(sum((r) => r.me.p.kills) / n, lang, 1)} / ${num(sum((r) => r.me.p.deaths) / n, lang, 1)} / ${num(sum((r) => r.me.p.assists) / n, lang, 1)}`}
            />
            <Stat label={t("csMin")} value={num(sum((r) => (r.me.p.totalMinionsKilled + r.me.p.neutralMinionsKilled) / (r.m.info.gameDuration / 60)) / n, lang, 1)} />
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("avgScore")}</p>
              <div className="mt-1">
                <Score rating={{ score: Math.round(sum((r) => r.me.rating.score) / n), axes: {} }} lang={lang} />
              </div>
            </div>
            <div className="col-span-2 rounded-xl border border-border bg-card p-3 lg:col-span-1">
              <p className="text-xs text-muted-foreground">{t("champions")}</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {topChamps.map(([cid, c]) => {
                  const ch = dd.champs.get(cid);
                  return (
                    <li key={cid} title={`${ch?.name ?? cid}: ${c.wins}/${c.games}`}>
                      <ChampIcon dd={dd} p={{ championId: cid, championName: ch?.name ?? "" }} size={28} />
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("games")}</h2>
        {rows.length === 0 && <p className="text-muted-foreground">{t("noGame")}</p>}
        <div className="space-y-2">
          {rows.map(({ m, rated, me }, i) => (
            <GameCard key={m.metadata.matchId} m={m} rated={rated} me={me} puuid={account.puuid} platform={platform} dd={dd} t={tg as T} lang={lang} hrefBase={hrefBase} open={false && i === 0} />
          ))}
        </div>
        {ids.length >= count && count < MAX && (
          <Link
            href={`${modeHref(mode)}${mode === "all" ? "?" : "&"}n=${count + STEP}`}
            scroll={false}
            className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm hover:border-info"
          >
            {t("more")}
          </Link>
        )}
        <p className="text-xs text-muted-foreground">{t("limitHint")}</p>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="score">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]">) {
  const { platform, riotId } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const name = decodeURIComponent(riotId).replace(/-([^-]*)$/, "#$1");
  return seoMetadata({ path: `/lol/joueurs/${platform}/${riotId}`, locale, title: t("lolPlayer.title", { name }), description: t("lolPlayer.description", { name }), noindex: true });
}

export default async function LolPlayer({ params, searchParams }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]">) {
  const t = await getTranslations("LolProfile");
  void intlLocale;
  return (
    <section className="space-y-6">
      <PlayerSearch />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Profile params={params} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
