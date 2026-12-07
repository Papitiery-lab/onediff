import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { compact, gameDay, num, pct, shortDate, type Lang } from "@/i18n/format";
import { speciesByName, speciesName, SPECIES, MOVES, ITEMS } from "@/games/pokemon/dex";
import { MonSprite, TypeBadgeView } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getTournaments } from "@/games/pokemon/limitless/client";
import { getMeta } from "@/games/pokemon/stats/client";
import { pokemonVideos } from "@/games/pokemon/youtube/client";
import { latest } from "@/games/aoe4/youtube/feed";
import { VideoCard } from "@/games/aoe4/components/video-card";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions", locale, title: t("homeTitle"), description: t("homeDescription") });
}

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
const Loading = () => <div className="mx-5 mb-5 h-40 animate-pulse rounded-lg bg-muted/60" />;

async function MetaPreview() {
  const [t, lang, meta] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta()]);
  if (!meta) return <p className="px-5 pb-5 text-sm text-muted-foreground">{t("smogonDown")}</p>;
  return (
    <div className="px-5 pb-5">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {meta.mons.slice(0, 12).map((m) => {
          const sp = speciesByName(m.name);
          if (!sp) return null;
          return (
            <li key={m.name}>
              <Link href={`/pokemon-champions/pokemon/${sp.id}`} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted">
                <span className="w-5 font-mono text-xs text-muted-foreground">{m.rank}</span>
                <MonSprite species={sp} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{speciesName(sp, lang)}</span>
                  <span className="flex gap-1">
                    {sp.types.map((x) => (
                      <TypeBadgeView key={x} type={x} lang={lang} className="px-1.5 py-0 text-[9px]" />
                    ))}
                  </span>
                </span>
                <span className="font-mono text-xs tabular-nums">{pct(m.usage, lang, 0)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">{t("metaHint", { month: meta.month, battles: num(meta.battles, lang) })}</p>
    </div>
  );
}

async function EventsPreview() {
  const [t, lang, list] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getTournaments(150)]);
  if (!list) return <p className="text-sm text-muted-foreground">{t("limitlessDown")}</p>;
  const big = list.filter((x) => x.players >= 32).slice(0, 5);
  return (
    <ul className="space-y-1">
      {big.map((x) => (
        <li key={x.id}>
          <Link href={`/pokemon-champions/esport/${x.id}`} className="flex items-center gap-3 rounded-lg px-1.5 py-1.5 text-sm hover:bg-muted">
            <span className="w-20 shrink-0 text-muted-foreground">{gameDay(x.date, lang)}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{x.name}</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">{num(x.players, lang)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The 4 latest videos of the followed creators, in the visitor's language first. Nothing when YouTube does not answer. */
async function VideosPreview() {
  const [t, lang, all] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, pokemonVideos()]);
  const mine = all.filter((v) => v.lang === lang);
  const videos = latest(mine.length >= 4 ? mine : all, 4);
  if (videos.length === 0) return null;
  return (
    <section>
      <Head title={t("videosTitle")} href="/pokemon-champions/videos" more={t("seeVideos")} />
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} meta={[v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ")} />
        ))}
      </div>
    </section>
  );
}

export default async function PokemonHome() {
  const t = await getTranslations("Pokemon");
  const tiles = [
    { href: "/pokemon-champions/equipes", title: t("replicaTitle"), text: t("tileReplica") },
    { href: "/pokemon-champions/constructeur", title: t("builderTitle"), text: t("tileBuilder") },
    { href: "/pokemon-champions/joueur", title: t("playerTitle"), text: t("tilePlayer") },
  ];
  return (
    <div className="space-y-14">
      <section data-big-search className="relative isolate pt-6 text-center sm:pt-10">
        <HeroBackdrop game="/pokemon-champions" />
        <h1 className="hero-title mb-3 text-4xl font-extrabold tracking-tight sm:text-[52px]">{t("homeTitle")}</h1>
        <p className="mb-6 text-muted-foreground">{t("homeTagline")}</p>
        <form action="/pokemon-champions/pokemon" role="search" className="mx-auto flex max-w-xl gap-2">
          <input name="q" placeholder={t("searchPokemon")} aria-label={t("searchPokemon")} className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-card px-4 text-base outline-none focus:border-info" />
          <button className="btn-press h-12 rounded-xl bg-brand px-5 font-semibold text-on-brand">{t("search")}</button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">{t("homeCount", { pokemon: SPECIES.length, moves: Object.keys(MOVES).length, items: Object.keys(ITEMS).length })}</p>
      </section>

      <section className={CARD}>
        <div className="px-5 pt-5">
          <Head title={t("metaNow")} href="/pokemon-champions/pokemon" more={t("seeAllPokemon")} />
        </div>
        <Suspense fallback={<Loading />}>
          <MetaPreview />
        </Suspense>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className={`${CARD} px-5 pt-5 pb-3`}>
          <Head title={t("latestEvents")} href="/pokemon-champions/esport" more={t("seeEvents")} />
          <Suspense fallback={null}>
            <EventsPreview />
          </Suspense>
        </div>
        <div className="grid gap-3">
          {tiles.map((x) => (
            <Link key={x.href} href={x.href} className={`${CARD} group flex items-center justify-between gap-4 p-5 transition-colors hover:border-brand/60`}>
              <span>
                <span className="block text-xl font-bold tracking-tight">{x.title}</span>
                <span className="text-sm text-muted-foreground">{x.text}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-brand-text transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          ))}
        </div>
      </section>
      <Suspense fallback={null}>
        <VideosPreview />
      </Suspense>
      <PokemonSources smogon limitless />
    </div>
  );
}
