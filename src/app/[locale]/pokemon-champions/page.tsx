import { GameAbout } from "@/components/common/game-about";
import { GameHero } from "@/components/common/game-hero";
import { Suspense } from "react";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { ArrowRight, Swords } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { compact, gameDay, num, pct, shortDate, type Lang } from "@/i18n/format";
import { speciesById, speciesByName, speciesName, SPECIES, MOVES, ITEMS } from "@/games/pokemon/dex";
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
      <Link href={href} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-brand-text hover:underline">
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
      <ol className="grid grid-cols-1 gap-1.5 min-[560px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {meta.mons.slice(0, 12).map((m) => {
          const sp = speciesByName(m.name);
          if (!sp) return null;
          return (
            <li key={m.name}>
              <Link href={`/pokemon-champions/pokemon/${sp.id}`} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted">
                <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{m.rank}</span>
                <MonSprite species={sp} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{speciesName(sp, lang)}</span>
                  <span className="flex flex-wrap gap-1">
                    {sp.types.map((x) => (
                      <TypeBadgeView key={x} type={x} lang={lang} className="px-1.5 py-0 text-xs" />
                    ))}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-xs tabular-nums">{pct(m.usage, lang, 0)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">{meta.source === "limitless" ? t("metaHintTournaments", { tournaments: meta.sample?.tournaments ?? 0, battles: num(meta.battles, lang) }) : t("metaHint", { month: meta.month, battles: num(meta.battles, lang) })}</p>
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

/** The team battle, the site's rarity: a big entrance first, with a preview of two teams facing each other. */
async function CombatHero() {
  const [t, lang, meta] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta()]);
  const picks = (meta?.mons ?? [])
    .map((m) => speciesByName(m.name))
    .filter((sp): sp is NonNullable<typeof sp> => !!sp && !sp.mega)
    .slice(0, 6);
  // Without the ladder data (Smogon down), well-known Pokémon keep the preview alive.
  if (picks.length < 6) {
    picks.length = 0;
    for (const id of ["garchomp", "incineroar", "pikachu", "charizard", "gengar", "dragonite", "lucario", "greninja"]) {
      const sp = speciesById(id);
      if (sp && !sp.mega && picks.length < 6) picks.push(sp);
    }
  }
  const sides = [picks.slice(0, 3), picks.slice(3, 6)];
  return (
    <Link
      href="/pokemon-champions/combat"
      className="group relative isolate block overflow-hidden rounded-2xl border border-brand/40 bg-gradient-to-br from-brand/20 via-card to-info/15 p-5 transition-colors hover:border-brand sm:p-8"
    >
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0 space-y-3">
          <Swords className="size-6 text-brand-text" aria-hidden />
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("combatHeroTitle")}</h2>
          <p className="max-w-md text-muted-foreground">{t("combatHeroText")}</p>
          <span className="btn-press mt-1 inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-5 font-semibold text-on-brand">
            {t("combatHeroCta")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
        {picks.length === 6 && (
          <div className="flex items-center justify-center gap-2 sm:gap-4" aria-hidden>
            {sides.map((side, i) => (
              <div key={i} className="contents">
                {i === 1 && (
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background/80 text-xs font-bold uppercase text-muted-foreground sm:size-12">
                    VS
                  </span>
                )}
                <div className={`flex min-w-0 flex-col items-center gap-1 ${i === 1 ? "md:flex-col-reverse" : ""}`}>
                  <div className="flex -space-x-4">
                    {side.map((sp) => (
                      <MonSprite key={sp.id} species={sp} size={52} />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">{speciesName(side[0], lang)} +2</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Link>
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
      <GameHero game="/pokemon-champions" title={t("homeTitle")} lead={t("homeTagline")}>
        <form action="/pokemon-champions/pokemon" role="search" className="mx-auto flex max-w-xl gap-2">
          <input name="q" placeholder={t("searchPokemon")} aria-label={t("searchPokemon")} className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-card px-4 text-base outline-none focus:border-info" />
          <button className="btn-press h-12 rounded-xl bg-brand px-5 font-semibold text-on-brand">{t("search")}</button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">{t("homeCount", { pokemon: SPECIES.length, moves: Object.keys(MOVES).length, items: Object.keys(ITEMS).length })}</p>
      </GameHero>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted/60" />}>
        <CombatHero />
      </Suspense>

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
      <Suspense fallback={<div className="h-36 animate-pulse rounded-xl bg-muted/60" />}>
        <GameDayTip game="pokemon" tags={["team","battle","matchup","moveset"]} />
      </Suspense>

      <Suspense fallback={null}>
        <VideosPreview />
      </Suspense>
      <PokemonSources smogon limitless />
      <GameAbout game="pokemon" path="/pokemon-champions" />
    </div>
  );
}
