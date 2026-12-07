import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { num, pct, type Lang } from "@/i18n/format";
import { sc2Tournaments } from "@/esport/liquipedia/client";
import { Sc2PlayerSearch } from "@/games/sc2/components/player-search";
import { RaceMark, RACE_TEXT } from "@/games/sc2/components/marks";
import { TournamentList } from "@/games/sc2/components/tournaments";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { getLadder } from "@/games/sc2/pulse/client";
import { raceShare, REGIONS, type LadderRow } from "@/games/sc2/pulse/model";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest, mostViewed, type Video } from "@/games/aoe4/youtube/feed";
import { compact, shortDate } from "@/i18n/format";
import { sc2Videos } from "@/games/sc2/youtube/client";
import { SC2_ENTRIES } from "@/games/sc2/data/units";

export const generateMetadata = () => seoPage("sc2", "/sc2");

const CARD = "rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card";

function Head({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-[26px] font-bold tracking-tight">{title}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-brand-text hover:underline">
        {more} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

function Loading() {
  return <div className="mx-5 mb-5 h-40 animate-pulse rounded-lg bg-muted/60" />;
}

/** Top 5 of each region, and the race share among all their Grandmasters. */
async function LadderPreview() {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const ladders = await Promise.all(REGIONS.map((r) => getLadder(r)));
  const ok = ladders.filter((l) => l !== null);
  if (ok.length === 0) return <p className="px-5 pb-5 text-sm text-muted-foreground">{t("unavailable")}</p>;
  const all: LadderRow[] = ok.flatMap((l) => l.rows);
  const share = raceShare(all);
  return (
    <div className="grid gap-6 px-5 pb-5 lg:grid-cols-[1fr_16rem]">
      <div className="grid gap-4 sm:grid-cols-3">
        {ok.map((l) => (
          <div key={l.region} className="min-w-0">
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`regions.${l.region}`)}</p>
            <ol className="space-y-1.5">
              {l.rows.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={`/sc2/joueurs/${r.id}`} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm hover:bg-muted">
                    <span className="w-4 font-mono text-xs text-muted-foreground">{r.rank}</span>
                    <RaceMark race={r.race} label={r.race ? t(`races.${r.race}`) : ""} className="size-5 text-[10px]" />
                    <span className="min-w-0 flex-1 truncate font-medium">{r.pro?.nickname ?? r.name}</span>
                    <span className="font-mono text-xs tabular-nums">{num(r.rating, lang)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">{t("raceShare")}</p>
        <ul className="space-y-2.5">
          {share.map((s) => (
            <li key={s.race}>
              <div className="mb-1 flex justify-between text-sm">
                <span className={RACE_TEXT[s.race]}>{t(`races.${s.race}`)}</span>
                <span className="font-mono tabular-nums">{pct(s.pct, lang, 0)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${s.race === "terran" ? "bg-info" : s.race === "protoss" ? "bg-mustard" : "bg-pink"}`}
                  style={{ width: `${s.pct}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">{t("raceShareHint")}</p>
      </div>
    </div>
  );
}

/** Featured videos on the game's home (Martin, 07/12): the newest, then the most watched. */
async function VideosPreview() {
  const [t, lang, all] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>, sc2Videos()]);
  if (all.length === 0) return null;
  const meta = (v: Video) => [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  const newest = latest(all, 1)[0]?.published;
  const fresh = latest(all, 4);
  const ids = new Set(fresh.map((v) => v.id));
  const popular = newest ? mostViewed(all, 8, Date.parse(newest)).filter((v) => !ids.has(v.id)).slice(0, 4) : [];
  return (
    <section>
      <Head title={t("videosTitle")} href="/sc2/videos" more={t("seeVideos")} />
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4">
        {[...fresh, ...popular].map((v, i) => (
          <VideoCard key={v.id} video={v} meta={meta(v)} badge={i >= fresh.length ? t("popularVideos") : undefined} />
        ))}
      </div>
    </section>
  );
}

async function TournamentsPreview() {
  const t = await getTranslations("Sc2");
  const data = await sc2Tournaments();
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  const list = [...data.ongoing, ...data.upcoming].slice(0, 4);
  return list.length ? <TournamentList list={list} empty={t("noUpcoming")} /> : <TournamentList list={data.finished.slice(0, 4)} result empty={t("noWinners")} />;
}

export default async function Sc2Home() {
  const t = await getTranslations("Sc2");
  const units = SC2_ENTRIES.filter((e) => e.kind === "unit").length;
  const buildings = SC2_ENTRIES.length - units;
  return (
    <div className="space-y-14">
      <section data-big-search className="relative isolate pt-6 text-center sm:pt-10">
        <HeroBackdrop game="/sc2" />
        <h1 className="hero-title mb-6 text-4xl font-extrabold tracking-tight sm:text-[52px]">{t("title")}</h1>
        <Sc2PlayerSearch big />
      </section>

      <section className={CARD}>
        <div className="px-5 pt-5">
          <Head title={t("topLadder")} href="/sc2/classements" more={t("seeLadder")} />
        </div>
        <Suspense fallback={<Loading />}>
          <LadderPreview />
        </Suspense>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
        <div className={`${CARD} px-5 pt-5 pb-3`}>
          <Head title={t("tournaments")} href="/sc2/esport" more={t("seeTournaments")} />
          <Suspense fallback={null}>
            <TournamentsPreview />
          </Suspense>
        </div>
        <Link href="/sc2/encyclopedie" className={`${CARD} group flex flex-col justify-between gap-6 p-5 transition-colors hover:border-brand/60`}>
          <h2 className="text-[26px] font-bold tracking-tight">{t("encyclopedia")}</h2>
          <div className="flex items-center gap-2">
            {(["terran", "protoss", "zerg"] as const).map((r) => (
              <RaceMark key={r} race={r} label={t(`races.${r}`)} className="size-9 text-sm" />
            ))}
          </div>
          <p className="flex items-center justify-between text-sm text-muted-foreground">
            {t("encyclopediaCount", { units, buildings })}
            <ArrowRight className="size-4 text-brand-text transition-transform group-hover:translate-x-1" aria-hidden />
          </p>
        </Link>
      </section>
      <Suspense fallback={null}>
        <VideosPreview />
      </Suspense>
      <Sc2Sources pulse techtree liquipedia />
    </div>
  );
}
