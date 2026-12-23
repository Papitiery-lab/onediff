import { ArrowLeft } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { seoMetadata } from "@/core/site/seo";
import { clock, gameDay, gameHour, type Lang } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getChampions, getRunes, getVersion } from "@/games/lol/data/ddragon";
import { insightsFor } from "@/games/lol/analysis/insights";
import { coachFor } from "@/games/lol/analysis/coach";
import { titlesFor } from "@/games/lol/analysis/titles";
import { mvpAndAce, rateGame } from "@/games/lol/analysis/rating";
import { queueName, side, type T } from "@/games/lol/components/game-card";
import { ChampIcon, makeDd, Score } from "@/games/lol/components/game-parts";
import { Scoreboard, TeamCompare } from "@/games/lol/components/scoreboard";
import { getAccount, getMatch, hasRiotKey } from "@/games/lol/riot/client";
import { isPlatform, parseRiotId, riotIdSlug, type Platform } from "@/games/lol/riot/regions";

async function Analysis({ params }: { params: Promise<{ platform: string; riotId: string; matchId: string }> }) {
  const [t, lang, { platform: p, riotId, matchId }] = await Promise.all([getTranslations("LolGame"), getLocale() as Promise<Lang>, params]);
  if (!isPlatform(p)) notFound();
  const platform: Platform = p;
  const id = parseRiotId(decodeURIComponent(riotId));
  if (!id || !/^[A-Z0-9]{2,6}_\d{5,12}$/.test(decodeURIComponent(matchId))) notFound();
  if (!hasRiotKey()) notFound();
  const back = `/lol/joueurs/${platform}/${riotIdSlug(id.gameName, id.tagLine)}`;
  let data;
  try {
    const [account, m, version, champions, runes] = await Promise.all([
      getAccount(platform, id.gameName, id.tagLine),
      getMatch(platform, decodeURIComponent(matchId)),
      getVersion(),
      getChampions(),
      getRunes(),
    ]);
    data = { account, m, version, champions, runes };
  } catch (e) {
    console.error(e);
    return <p className="text-danger">{e instanceof Error && e.message ? e.message : "Riot ne répond pas, réessaie dans une minute."}</p>;
  }
  const { account, m, version, champions, runes } = data;
  if (!account || !m) return <p className="text-muted-foreground">{t("notFound")}</p>;
  const rated = rateGame(m);
  const me = rated.find((r) => r.p.puuid === account.puuid);
  if (!me) return <p className="text-muted-foreground">{t("notFound")}</p>;
  const dd = makeDd(version, champions, runes);
  const { mvp, ace } = mvpAndAce(rated);
  const minutes = m.info.gameDuration / 60;
  const arena = m.info.queueId === 1700;
  const when = m.info.gameEndTimestamp ?? m.info.gameCreation;
  const tips = insightsFor(m, me.p, lang);
  const titles = titlesFor(m, me.p, lang);
  const coach = coachFor(me.p, me.rating, minutes, lang);
  const patch = m.info.gameVersion.split(".").slice(0, 2).join(".");
  const sides = arena
    ? [...new Set(rated.map((r) => r.p.subteamPlacement ?? 0))].sort((a, b) => a - b).map((pl) => ({ key: `a${pl}`, title: t("place", { n: pl }), win: pl <= 4, players: side(rated, (x) => (x.subteamPlacement ?? 0) === pl) }))
    : [100, 200].map((tid) => {
        const players = side(rated, (x) => x.teamId === tid);
        return { key: `t${tid}`, title: `${tid === me.p.teamId ? t("myTeam") : t("enemyTeam")} · ${players[0]?.p.win ? t("win") : t("loss")}`, win: !!players[0]?.p.win, players };
      });
  const bans = m.info.teams?.flatMap((x) => (x.bans ?? []).filter((b) => b.championId > 0).map((b) => ({ ...b, teamId: x.teamId }))) ?? [];

  return (
    <div className="space-y-6">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-brand-text hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {t("back")}
      </Link>

      <header className={cn("flex flex-wrap items-center gap-4 rounded-xl border-l-4 border-y border-r border-border bg-card p-4", me.p.win ? "border-l-success" : "border-l-danger")}>
        <ChampIcon dd={dd} p={me.p} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold">
            <span className={me.p.win ? "text-success" : "text-danger"}>{arena ? t("place", { n: me.p.placement ?? 0 }) : me.p.win ? t("win") : t("loss")}</span>
            <span className="text-muted-foreground"> · {queueName(t as T, m.info.queueId)}</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {account.gameName}#{account.tagLine} · {clock(m.info.gameDuration)} · {gameDay(when, lang)} {gameHour(when, lang)} · {t("patch", { v: patch })}
          </p>
          {titles.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {titles.map((x) => (
                <li key={x.id} title={x.hint} className="rounded-full border border-mustard/50 bg-mustard/10 px-2.5 py-0.5 text-xs font-medium">
                  {x.label}
                  <span className="ml-1 text-muted-foreground max-sm:hidden">· {x.hint}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Score rating={me.rating} lang={lang} className="size-14 text-2xl" />
      </header>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("yourGame")}</h2>
          <ul className="grid grid-cols-2 gap-2">
            {(Object.keys(me.rating.axes) as (keyof typeof me.rating.axes)[]).map((a) => (
              <li key={a} className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>{t(`axis${a}` as "axisfarm")}</span>
                  <span className="font-mono font-bold">{me.rating.axes[a]}</span>
                </div>
                <span className="block h-1.5 rounded-full bg-muted">
                  <span className="block h-1.5 rounded-full bg-mustard" style={{ width: `${me.rating.axes[a]}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{t("scoreWhy")}</p>
        </div>
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("tips")}</h2>
          {tips.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noTips")}</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {tips.map((x) => (
                <li key={x.text} className="flex gap-2">
                  <span aria-hidden className={x.tone === "good" ? "text-success" : "text-mustard-text"}>{x.tone === "good" ? "▲" : "●"}</span>
                  <span>{x.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {coach.length > 0 && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("coachTitle")}</h2>
          <ul className="space-y-3 text-sm">
            {coach.map((c) => (
              <li key={c.source + c.text.slice(0, 20)} className="space-y-1">
                <p>{c.text}</p>
                {c.source && <p className="text-xs text-muted-foreground">{c.source}</p>}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{t("coachNote")}</p>
        </section>
      )}

      {!arena && <TeamCompare m={m} rated={rated} myTeam={me.p.teamId} t={t as T} lang={lang} />}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{t("scoreboard")}</h2>
        {sides.map((s) => (
          <Scoreboard key={s.key} title={s.title} win={s.win} players={s.players} all={rated} minutes={minutes} puuid={account.puuid} mvp={mvp} ace={ace} platform={platform} dd={dd} t={t as T} lang={lang} queueId={m.info.queueId} />
        ))}
        <p className="text-xs text-muted-foreground">{t("mvpNote")}</p>
      </div>

      {bans.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">{t("bans")}</h2>
          <ul className="flex flex-wrap gap-1.5">
            {bans.map((b) => (
              <li key={`${b.teamId}-${b.pickTurn}`} className={cn("rounded-md border-2", b.teamId === me.p.teamId ? "border-success/60" : "border-danger/60")}>
                <ChampIcon dd={dd} p={{ championId: b.championId, championName: "" }} size={30} className="opacity-70 grayscale" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]/parties/[matchId]">) {
  const { platform, riotId, matchId } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const name = decodeURIComponent(riotId).replace(/-([^-]*)$/, "#$1");
  return seoMetadata({ path: `/lol/joueurs/${platform}/${riotId}/parties/${matchId}`, locale, title: t("lolPlayer.title", { name }), description: t("lolPlayer.description", { name }), noindex: true });
}

export default function LolGameAnalysis({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]/parties/[matchId]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">…</p>}>
      <Analysis params={params} />
    </Suspense>
  );
}
