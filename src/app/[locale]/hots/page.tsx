import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Autocomplete } from "@/components/common/autocomplete";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { hotsTournaments } from "@/esport/liquipedia/client";
import { HotsTournamentList } from "@/games/hots/components/tournaments";
import { HeroesProfileLinks } from "@/games/hots/components/heroes-profile";
import { DayTip } from "@/games/hots/components/day-tip";
import { HotsSources } from "@/games/hots/components/sources";
import { SAVOIR, HEROES, SUBS, SUB_KEY, SUB_TEXT, heroesOf, heroPortrait } from "@/games/hots/model";
import { MAPS } from "@/games/hots/maps";

export const generateMetadata = () => seoPage("hots", "/hots");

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

async function TournamentsPreview() {
  const t = await getTranslations("Hots");
  const data = await hotsTournaments();
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  const list = [...data.ongoing, ...data.upcoming].slice(0, 4);
  return list.length ? <HotsTournamentList list={list} empty={t("noUpcoming")} /> : <HotsTournamentList list={data.finished.slice(0, 4)} empty={t("noWinners")} />;
}

export default async function HotsHome() {
  const [t, lang] = await Promise.all([getTranslations("Hots"), getLocale() as Promise<Lang>]);
  return (
    <div className="space-y-14">
      <section data-big-search className="relative isolate pt-6 text-center sm:pt-10">
        <HeroBackdrop game="/hots" />
        <h1 className="hero-title mb-6 text-4xl font-extrabold tracking-tight sm:text-[52px]">{t("title")}</h1>
        <form action="/hots/heros" role="search" className="mx-auto flex max-w-[1040px] flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
          <Autocomplete
            source="hots"
            quick={false}
            label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            className="flex-1"
            inputClassName="h-14 w-full rounded-[14px] border border-info bg-info-surface px-5 text-lg placeholder:text-muted-foreground focus:outline-none sm:h-[72px] sm:px-6 sm:text-xl shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_12%,transparent),0_20px_60px_rgb(0_0_0/0.3)] focus:shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_28%,transparent),0_20px_60px_rgb(0_0_0/0.3)]"
          />
          <button className="btn-press h-12 shrink-0 bg-brand px-6 font-bold text-on-brand sm:h-[52px]">{t("search")}</button>
        </form>
      </section>

      <section className={`${CARD} px-5 pt-5 pb-5`}>
        <Head title={t("heroesTitle", { n: HEROES.length })} href="/hots/heros" more={t("seeHeroes")} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SUBS.map((s) => (
            <div key={s} className="min-w-0">
              <p className={`mb-2 text-xs font-semibold tracking-wide uppercase ${SUB_TEXT[s]}`}>{t(`subs.${SUB_KEY[s]}` as "subs.tank")}</p>
              <div className="flex flex-wrap gap-1.5">
                {heroesOf(s).map((h) => (
                  <Link key={h.slug} href={`/hots/heros/${h.slug}`} title={h.name} className="flex items-center gap-2 rounded-lg border border-border bg-card/60 py-1.5 pr-2.5 pl-1.5 text-xs hover:border-info/60 sm:text-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={heroPortrait(h.slug)} alt="" width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded-md bg-muted object-cover" />
                    {h.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className={`${CARD} px-5 pt-5 pb-3`}>
          <Head title={t("tournaments")} href="/hots/esport" more={t("seeTournaments")} />
          <Suspense fallback={<div className="h-32 animate-pulse rounded-lg bg-muted/60" />}>
            <TournamentsPreview />
          </Suspense>
        </div>
        <div className={`${CARD} flex flex-col gap-3 p-5`}>
          <Head title={t("mapsTitle")} href="/hots/cartes" more={t("seeMaps")} />
          <ul className="flex flex-wrap gap-1.5">
            {MAPS.map((m) => (
              <li key={m.id}>
                <Link href={`/hots/cartes#${m.id}`} className="inline-block rounded-lg border border-border px-3 py-2.5 text-sm hover:border-info/60 sm:py-1">
                  {lang === "en" ? m.en : m.fr}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Heroes, tournaments and maps first, the tip after (UI/UX review, 13/12). */}

      <DayTip title={t("dayTip")} note={t("savoirFrOnlyShort")} tips={SAVOIR.tips.map((x) => ({ t: lang === "en" && x.en ? x.en : x.t, v: x.v.map((id) => ({ id, channel: SAVOIR.videos[id] ?? "YouTube" })) }))} />
      <HeroesProfileLinks />

      <section className={`${CARD} p-5`}>
        <h2 className="text-[26px] font-bold tracking-tight">{t("comingTitle")}</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("comingText")}</p>
      </section>
      <HotsSources liquipedia />
    </div>
  );
}
