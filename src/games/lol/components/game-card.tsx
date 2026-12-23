/* eslint-disable @next/next/no-img-element */
import { ArrowRight, ChevronDown } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { clock, gameDay, gameHour, num, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { insightsFor } from "../analysis/insights";
import { titlesFor } from "../analysis/titles";
import { RankTag } from "./rank-tag";
import { mvpAndAce, type RatedPlayer } from "../analysis/rating";
import type { RawMatch, RawParticipant } from "../riot/match";
import { riotIdSlug, type Platform } from "../riot/regions";
import { ChampIcon, Items, kdaRatio, kdaText, PlayerLink, Score, cs, type Dd } from "./game-parts";

export type T = Awaited<ReturnType<typeof getTranslations<"LolGame">>>;

const POS_ORDER = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

/** The players of one side, in lane order (or by place in Arena). */
export function side(rated: RatedPlayer[], pick: (p: RawParticipant) => boolean): RatedPlayer[] {
  return rated.filter((r) => pick(r.p)).sort((a, b) => POS_ORDER.indexOf(a.p.teamPosition ?? "") - POS_ORDER.indexOf(b.p.teamPosition ?? "") || (a.p.placement ?? 0) - (b.p.placement ?? 0));
}

export function queueName(t: T, id: number) {
  return t.has(`queue${id}` as "queue420") ? t(`queue${id}` as "queue420") : t("queueOther");
}

/** One game in the profile: a line that opens on the key numbers of the 10 players, with a link to the full analysis. */
export function GameCard({
  m,
  rated,
  me,
  puuid,
  platform,
  dd,
  t,
  lang,
  hrefBase,
  open = false,
}: {
  m: RawMatch;
  rated: RatedPlayer[];
  me: RatedPlayer;
  puuid: string;
  platform: Platform;
  dd: Dd;
  t: T;
  lang: Lang;
  /** Profile address ("/lol/joueurs/euw1/Name-TAG"): the analysis lives under /parties/<game>. */
  hrefBase: string;
  open?: boolean;
}) {
  const p = me.p;
  const minutes = m.info.gameDuration / 60;
  const remake = m.info.gameDuration < 240;
  const arena = m.info.queueId === 1700;
  const { mvp, ace } = mvpAndAce(rated);
  const tag = p.puuid === mvp ? "MVP" : p.puuid === ace ? "ACE" : null;
  const ks = p.perks?.styles?.[0]?.selections?.[0]?.perk;
  const keystone = ks ? dd.keystones.get(ks) : undefined;
  const when = m.info.gameEndTimestamp ?? m.info.gameCreation;
  const tips = insightsFor(m, p, lang);
  const titles = titlesFor(m, p, lang);
  const flex = m.info.queueId === 440;
  const analysis = `${hrefBase}/parties/${encodeURIComponent(m.metadata.matchId)}`;
  const sides = arena
    ? [...new Set(rated.map((r) => r.p.subteamPlacement ?? 0))].sort((a, b) => a - b).map((pl) => ({ key: `a${pl}`, title: t("place", { n: pl }), players: side(rated, (x) => (x.subteamPlacement ?? 0) === pl) }))
    : [100, 200].map((id) => ({ key: `t${id}`, title: id === p.teamId ? t("myTeam") : t("enemyTeam"), players: side(rated, (x) => x.teamId === id) }));
  const best = Math.max(1, ...rated.map((r) => r.p.totalDamageDealtToChampions));

  return (
    <details open={open} className="group overflow-hidden rounded-xl border border-border bg-card">
      <summary
        className={cn(
          "flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 border-l-4 p-3 [&::-webkit-details-marker]:hidden",
          remake ? "border-l-muted-foreground" : p.win ? "border-l-success" : "border-l-danger",
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5 max-sm:basis-full">
          <ChampIcon dd={dd} p={p} size={48} />
          {keystone && <img src={keystone.icon} alt={keystone.name} title={keystone.name} width={24} height={24} className="size-6 shrink-0" />}
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <span className={cn("rounded px-1.5 py-0.5 text-xs font-extrabold", remake ? "bg-muted text-muted-foreground" : p.win ? "bg-success/15 text-success" : "bg-danger/15 text-danger")}>
                {remake ? t("remake") : arena ? t("place", { n: p.placement ?? 0 }) : p.win ? t("win") : t("loss")}
              </span>
              <span className="truncate">{queueName(t, m.info.queueId)}</span>
              {tag && <span className="rounded bg-mustard/20 px-1.5 text-xs font-bold text-mustard-text">{tag}</span>}
            </p>
            {titles.length > 0 && (
              <p className="mt-0.5 flex flex-wrap gap-1">
                {titles.slice(0, 2).map((x) => (
                  <span key={x.id} title={x.hint} className="rounded-full border border-border px-2 text-[11px] text-muted-foreground">
                    {x.label}
                  </span>
                ))}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {clock(m.info.gameDuration)} · {gameDay(when, lang)} {gameHour(when, lang)}
            </p>
          </div>
        </div>
        <div className="w-28">
          <p className="score text-sm">{kdaText(p)}</p>
          <p className="text-xs text-muted-foreground">KDA {num(kdaRatio(p), lang, 2)}</p>
        </div>
        <div className="w-24 text-xs text-muted-foreground max-sm:hidden">
          <p className="text-sm text-foreground">{cs(p)} CS</p>
          <p>{num(cs(p) / Math.max(minutes, 1), lang, 1)} / min</p>
        </div>
        <div className="max-md:hidden">
          <Items dd={dd} p={p} size={26} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          {!remake && <Score rating={me.rating} lang={lang} />}
          <Link href={analysis} aria-label={t("fullAnalysis")} title={t("fullAnalysis")} className="grid size-9 place-items-center rounded-lg border border-border hover:border-brand hover:text-brand-text">
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </div>
      </summary>

      <div className="space-y-4 border-t border-border bg-muted/20 p-3">
        <div className={cn("grid gap-3", sides.length === 2 && "lg:grid-cols-2")}>
          {sides.map((s) => (
            <div key={s.key} className="min-w-0 space-y-1">
              <h4 className="text-xs font-semibold text-muted-foreground">{s.title}</h4>
              <ul className="space-y-1">
                {s.players.map((r) => (
                  <li key={r.p.puuid} className={cn("flex items-center gap-2 rounded-md px-1.5 py-1 text-xs", r.p.puuid === puuid && "bg-brand/10 ring-1 ring-brand/40")}>
                    <ChampIcon dd={dd} p={r.p} size={26} />
                    <PlayerLink p={r.p} platform={platform} className="min-w-0 flex-1" />
                    {!arena && <RankTag platform={platform} puuid={r.p.puuid} flex={flex} />}
                    <span className="score w-16 shrink-0 text-right">{kdaText(r.p)}</span>
                    <span className="hidden w-20 shrink-0 sm:block" title={t("damage")}>
                      <span className="block h-1.5 rounded-full bg-muted">
                        <span className="block h-1.5 rounded-full bg-brand" style={{ width: `${Math.round((r.p.totalDamageDealtToChampions / best) * 100)}%` }} />
                      </span>
                    </span>
                    {!remake && <span className="w-7 shrink-0 text-right font-mono font-bold">{r.rating.score}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {tips.length > 0 && (
          <ul className="space-y-1 text-sm">
            {tips.slice(0, 3).map((x) => (
              <li key={x.text} className="flex gap-2">
                <span aria-hidden className={x.tone === "good" ? "text-success" : "text-mustard-text"}>{x.tone === "good" ? "▲" : "●"}</span>
                <span>{x.text}</span>
              </li>
            ))}
          </ul>
        )}
        <Link href={analysis} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-brand-text hover:underline">
          {t("fullAnalysis")} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </details>
  );
}

export const profileHref = (platform: Platform, gameName: string, tagLine: string) => `/lol/joueurs/${platform}/${riotIdSlug(gameName, tagLine)}`;
