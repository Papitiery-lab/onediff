import { OPEN } from "@/core/site/features";
import { Suspense } from "react";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Autocomplete } from "@/components/common/autocomplete";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { compact, shortDate, type Lang } from "@/i18n/format";
import { tftTournaments } from "@/esport/liquipedia/client";
import { TftTournamentList } from "@/games/tft/components/tournaments";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest } from "@/games/aoe4/youtube/feed";
import { getTft } from "@/games/tft/data/ddragon";
import { tftVideos } from "@/games/tft/youtube/client";
import { MyTftGames } from "@/games/tft/components/my-games";
import { TftSources } from "@/games/tft/components/tft-parts";

export const generateMetadata = () => seoPage("tft", "/tft");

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

async function Guides() {
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  const cards = [
    { href: "/tft/champions", label: t("champions"), n: data?.champions.length },
    { href: "/tft/traits", label: t("traits"), n: data?.traits.length },
    { href: "/tft/objets", label: t("items"), n: data?.items.length },
    { href: "/tft/augments", label: t("augments"), n: data?.augments.length },
  ];
  return (
    <>
      {data && <p className="text-sm text-muted-foreground">{data.set ? t("setPatch", { set: data.set, patch: data.patch }) : t("patchOnly", { patch: data.patch })}</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="flex items-baseline justify-between gap-2 rounded-xl border border-border bg-card p-4 font-medium transition-colors hover:border-brand/60">
              {c.label}
              <span className="score text-sm text-muted-foreground">{c.n ?? ""}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

async function TournamentsPreview() {
  const t = await getTranslations("Tft");
  const data = await tftTournaments();
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  const list = [...data.ongoing, ...data.upcoming].slice(0, 4);
  return list.length ? <TftTournamentList list={list} empty={t("noUpcoming")} /> : <TftTournamentList list={data.finished.slice(0, 4)} empty={t("noFinished")} />;
}

async function VideosPreview() {
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const all = await tftVideos();
  // The visitor's language first, then the rest.
  const mine = all.filter((v) => v.lang === lang);
  const videos = latest(mine.length >= 4 ? mine : all, 4);
  if (videos.length === 0) return null;
  return (
    <section>
      <Head title={t("videosTitle")} href="/tft/videos" more={t("seeVideos")} />
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 lg:grid-cols-4">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} meta={[v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ")} />
        ))}
      </div>
    </section>
  );
}

export default async function TftHome() {
  const t = await getTranslations("Tft");
  return (
    <div className="space-y-14">
      <section data-big-search className="relative isolate pt-6 text-center sm:pt-10">
        <HeroBackdrop game="/tft" />
        <h1 className="hero-title mb-6 text-4xl font-extrabold tracking-tight sm:text-[52px]">{t("title")}</h1>
        <form action="/tft/champions" role="search" className="mx-auto flex max-w-[1040px] flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
          <Autocomplete
            source="tft"
            label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            className="flex-1"
            inputClassName="h-14 w-full rounded-[14px] border border-info bg-info-surface px-5 text-lg placeholder:text-muted-foreground focus:outline-none sm:h-[72px] sm:px-6 sm:text-xl shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_12%,transparent),0_20px_60px_rgb(0_0_0/0.3)] focus:shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_28%,transparent),0_20px_60px_rgb(0_0_0/0.3)]"
          />
          <button className="btn-press h-12 shrink-0 bg-brand px-6 font-bold text-on-brand sm:h-[52px]">{t("search")}</button>
        </form>
      </section>

      {OPEN.tftPlayers && (
        <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
          <MyTftGames />
        </Suspense>
      )}

      <section className="space-y-3">
        <Suspense fallback={<div className="h-20 animate-pulse rounded-xl bg-muted/60" />}>
          <Guides />
        </Suspense>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className={`${CARD} px-5 pt-5 pb-3`}>
          <Head title={t("tournaments")} href="/tft/esport" more={t("seeTournaments")} />
          <Suspense fallback={null}>
            <TournamentsPreview />
          </Suspense>
        </div>
        <div className={`${CARD} flex flex-col justify-between gap-4 p-5`}>
          <h2 className="text-[26px] font-bold tracking-tight">{t("comingTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("comingText")}</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["/tft/meta", t("metaTitle")],
                ["/tft/joueurs", t("playersTitle")],
              ] as const
            ).map(([href, label]) =>
              (href === "/tft/joueurs" ? OPEN.tftPlayers : OPEN.tft) ? (
                <Link key={href} href={href} className="rounded-lg border border-border px-3 py-1.5 text-sm hover:border-info/60">
                  {label}
                </Link>
              ) : (
                <span key={href} className="rounded-lg border border-dashed border-border px-3 py-1.5 text-sm text-muted-foreground">
                  {label}
                </span>
              ),
            )}
          </div>
        </div>
      </section>

      <Suspense fallback={<div className="h-36 animate-pulse rounded-xl bg-muted/60" />}>
        <GameDayTip game="tft" />
      </Suspense>

      <Suspense fallback={null}>
        <VideosPreview />
      </Suspense>
      <TftSources />
    </div>
  );
}
