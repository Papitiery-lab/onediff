import { pick } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DDRAGON, getChampions, getRunes, getVersion } from "@/games/lol/data/ddragon";
import {
  getAccount,
  getMatch,
  getMatchIds,
  getRanks,
  getSummoner,
  hasRiotKey,
  RiotError,
  type RankEntry,
} from "@/games/lol/riot/client";
import { summarize, toMatchLine, type MatchLine } from "@/games/lol/riot/match";
import { isPlatform, parseRiotId, PLATFORMS, type Platform } from "@/games/lol/riot/regions";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { ResultMark } from "@/components/common/result-mark";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale, type Lang } from "@/i18n/format";
import { QUEUES } from "@/games/lol/riot/match";

const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);
/** Solo/duo first, then flex: the order used everywhere on 1DIFF. */
const RANKED = [
  { type: "RANKED_SOLO_5x5", label: "rankedSolo" },
  { type: "RANKED_FLEX_SR", label: "rankedFlex" },
] as const;

const num = (n: number, d = 1, lang: Lang = "fr") => n.toLocaleString(intlLocale(lang), { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (n: number, lang: Lang = "fr") => (lang === "en" ? `${Math.round(n * 100)}%` : `${Math.round(n * 100)} %`);

function RankCard({ label, e }: { label: string; e?: RankEntry }) {
  const t = useTranslations("LolPlayerPage");
  const lang = useLocale() as Lang;
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      {e ? (
        <>
          <p className="score text-lg">
            {t(`tier${e.tier}` as "tierIRON")}
            {APEX.has(e.tier) ? "" : ` ${e.rank}`}
          </p>
          <p className="text-sm text-muted-foreground">
            {e.leaguePoints} {t("lp")}{" "}{t("wl", { w: e.wins, l: e.losses })} ({pct(e.wins / Math.max(1, e.wins + e.losses), lang)})
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t("unrankedThisSeason")}</p>
      )}
    </div>
  );
}

/** Date of a game, in Paris time (the page is the same for everyone, so no "x hours ago"). */
const when = (t: number, lang: Lang = "fr") =>
  new Date(t).toLocaleString(intlLocale(lang), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });

/** Everything the page needs from Riot, or the message to show when Riot refuses. */
async function load(platform: Platform, gameName: string, tagLine: string) {
  try {
    const account = await getAccount(platform, gameName, tagLine);
    if (!account) return { account: null };
    const [summoner, ranks, ids, version, champions, runes] = await Promise.all([
      getSummoner(platform, account.puuid),
      getRanks(platform, account.puuid),
      getMatchIds(platform, account.puuid, 10),
      getVersion(),
      getChampions(),
      getRunes(),
    ]);
    const matches = await Promise.all(ids.map((m) => getMatch(platform, m)));
    const lines = matches.map((m) => m && toMatchLine(m, account.puuid)).filter((l): l is MatchLine => !!l);
    return { account, summoner, ranks, lines, version, champions, runes };
  } catch (e) {
    if (e instanceof RiotError) return { error: e.message };
    throw e;
  }
}

async function Profile({ params }: { params: Promise<{ platform: string; riotId: string }> }) {
  const t = await getTranslations("LolPlayerPage");
  const lang = (await getLocale()) as Lang;
  const queueLabel = (id: number) => (id in QUEUES ? t(`queue${id}` as "queue420") : t("queueOther"));
  const { platform: p, riotId } = await params;
  if (!isPlatform(p)) notFound();
  const platform: Platform = p;
  const id = parseRiotId(decodeURIComponent(riotId));
  if (!id) notFound();
  if (!hasRiotKey()) {
    return <p className="text-muted-foreground">{t("availableAsSoonAsRiot")}</p>;
  }

  const data = await load(platform, id.gameName, id.tagLine);
  if ("error" in data) return <p className="text-danger">{data.error}</p>;
  if (!data.account) {
    return (
      <p className="text-muted-foreground">
        {t("noPlayer")}{" "}{id.gameName}#{id.tagLine} {t("on")}{" "}{PLATFORMS[platform].label}{t("checkTheTagAndThe")}</p>
    );
  }
  const { account, summoner, ranks, lines, version, champions, runes } = data;
  const s = summarize(lines);
  const champIcon = new Map(champions.map((c) => [Number(c.key), c]));
  const champById = new Map(champions.map((c) => [c.id, c]));
  const runeIcon = new Map(runes.flatMap((r) => r.keystones.map((k) => [k.id, k])));
  const itemIcon = (i: number) => `${DDRAGON}/cdn/${version}/img/item/${i}.png`;

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {summoner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`${DDRAGON}/cdn/${version}/img/profileicon/${summoner.profileIconId}.png`}
            alt=""
            width={64}
            height={64}
            className="size-16 shrink-0"
          />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-all sm:text-3xl">{account.gameName}</h1>
          <p className="text-sm text-muted-foreground">
            #{account.tagLine} · {PLATFORMS[platform].name}
            {summoner ? t("level", { n: summoner.summonerLevel }) : ""}
          </p>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {RANKED.map((r) => (
          <RankCard key={r.type} label={t(r.label)} e={ranks.find((e) => e.queueType === r.type)} />
        ))}
      </section>

      {s.games > 0 && (
        <section className="space-y-3">
          <h2>{t("overThe")}{" "}{s.games} {t("lastGames")}</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("wins")}</p>
              <p className="score">{pct(s.wins / s.games, lang)}</p>
              <p className="text-xs text-muted-foreground">
                {s.wins} V, {s.games - s.wins} D
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("averageKda")}</p>
              <p className="score">
                {num(s.kills, 1, lang)} / {num(s.deaths, 1, lang)} / {num(s.assists, 1, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("csPerMinute")}</p>
              <p className="score">{num(s.csPerMin, 1, lang)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("championsPlayed")}</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {s.champions.slice(0, 5).map((c) => {
                  const ch = champById.get(c.champion);
                  return (
                    <li key={c.champion} title={`${ch?.name ?? c.champion}: ${c.wins} ${pick(lang, "V sur", "W of")} ${c.games}`}>
                      {ch && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ch.icon} alt={ch.name} width={28} height={28} className="size-7" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-2">
        <h2>{t("latestGames")}</h2>
        {lines.length === 0 && <p className="text-muted-foreground">{t("noRecentGame")}</p>}
        <ul className="space-y-2">
          {lines.map((l) => {
            const ch = champIcon.get(l.championId);
            const ks = l.keystone ? runeIcon.get(l.keystone) : undefined;
            return (
              <li
                key={l.id}
                className={cn(
                  "flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-y border-r border-border bg-card p-3",
                  l.remake ? "border-l-muted-foreground" : l.win ? "border-l-success" : "border-l-danger",
                )}
              >
                <div className="flex w-36 items-center gap-2">
                  {ch && (
                    <Link href={`/lol/champions/${ch.id}`} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ch.icon} alt={ch.name} width={44} height={44} className="size-11" />
                    </Link>
                  )}
                  {ks && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ks.icon} alt={ks.name} title={ks.name} width={24} height={24} className="size-6" />
                  )}
                  <div className="min-w-0 text-xs text-muted-foreground">
                    <p className="truncate text-sm font-medium text-foreground">{ch?.name ?? l.champion}</p>
                    <p>{l.position ?? "—"}</p>
                  </div>
                </div>
                <div className="w-32 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2 text-sm text-foreground">
                    {l.remake ? <span>{t("remake")}</span> : <ResultMark result={l.win ? "win" : "loss"} />}
                    <span className="truncate">{queueLabel(l.queueId)}</span>
                  </p>
                  <p>
                    {Math.floor(l.minutes)} {t("min")}{" "}{when(l.date, lang)}
                  </p>
                </div>
                <div className="w-28">
                  <p className="score text-sm">
                    {l.kills} / {l.deaths} / {l.assists}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    KDA {num(l.kda, 2, lang)} · <span title={t("killParticipation")}>{pct(l.killShare, lang)}</span>
                  </p>
                </div>
                <div className="w-24 text-xs text-muted-foreground">
                  <p className="text-sm text-foreground">{l.cs} {t("cs")}</p>
                  <p>{num(l.csPerMin, 1, lang)} {t("min2")}</p>
                </div>
                <ul className="flex gap-0.5">
                  {[...l.items, l.trinket].map((i, k) => (
                    <li key={k} className="size-7 bg-muted">
                      {i > 0 && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={itemIcon(i)} alt="" width={28} height={28} loading="lazy" className="size-7" />
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">{t("kpShareOfTheTeam")}</p>
      </section>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]">) {
  const { platform, riotId } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const name = decodeURIComponent(riotId).replace(/-([^-]*)$/, "#$1");
  // No Riot data yet: the page stays out of search results until it shows a real profile.
  return seoMetadata({ path: `/lol/joueurs/${platform}/${riotId}`, locale, title: t("lolPlayer.title", { name }), description: t("lolPlayer.description", { name }), noindex: true });
}

export default function LolPlayer({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]">) {
  const t = useTranslations("LolPlayerPage");
  return (
    <section className="space-y-6">
      <PlayerSearch />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingGames")}</p>}>
        <Profile params={params} />
      </Suspense>
    </section>
  );
}
