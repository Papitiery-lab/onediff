import { Suspense } from "react";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { pct, type Lang } from "@/i18n/format";
import { speciesByName, speciesName } from "@/games/pokemon/dex";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getMeta } from "@/games/pokemon/stats/client";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/tier-list", locale, title: t("tierTitle"), description: t("tierIntro") });
}

/** Tiers by share of the teams that bring the Pokémon (Smogon ranked usage): the metagame decides, no opinion involved. */
const TIERS = [
  { id: "S", min: 20, color: "bg-danger/20 text-danger" },
  { id: "A", min: 10, color: "bg-brand/20 text-brand-text" },
  { id: "B", min: 5, color: "bg-mustard/20 text-mustard-text" },
  { id: "C", min: 2.5, color: "bg-teal/20 text-teal-text" },
  { id: "D", min: 1, color: "bg-info/20 text-info-text" },
] as const;

export default function TierList() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body />
      </Suspense>
      <CreatorOpinions game="pokemon" tags={["team","matchup","regulation","moveset"]} limit={6} />
      <PokemonSources smogon limitless />
    </div>
  );
}

async function Body() {
  const [t, lang, meta] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta()]);
  return (
    <>
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("tierTitle")}</h1>
        <p className="text-muted-foreground">{t("tierIntro")}</p>
      </header>
      {!meta ? (
        <p className="text-muted-foreground">{t("smogonDown")}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t("tierHow", { month: meta.month })}</p>
          <div className="space-y-2">
            {TIERS.map((tier, i) => {
              const max = i === 0 ? Infinity : TIERS[i - 1].min;
              const mons = meta.mons.filter((m) => m.usage >= tier.min && m.usage < max);
              if (!mons.length) return null;
              return (
                <section key={tier.id} className="flex overflow-hidden rounded-xl border border-border bg-card">
                  <h2 className={cn("flex w-14 shrink-0 flex-col items-center justify-center text-3xl font-black sm:w-20", tier.color)}>
                    {tier.id}
                    <span className="text-xs font-semibold">{`≥ ${tier.min} %`}</span>
                  </h2>
                  <ul className="flex flex-1 flex-wrap gap-1.5 p-2">
                    {mons.map((m) => {
                      const sp = speciesByName(m.name);
                      if (!sp) return null;
                      return (
                        <li key={m.name}>
                          <Link href={`/pokemon-champions/pokemon/${sp.id}`} title={`${speciesName(sp, lang)} · ${pct(m.usage, lang, 1)}`} className="flex w-16 flex-col items-center rounded-lg px-1 py-1 text-center transition-colors hover:bg-muted sm:w-20">
                            <MonSprite species={sp} size={48} />
                            <span className="w-full truncate text-xs leading-tight font-medium">{speciesName(sp, lang)}</span>
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">{pct(m.usage, lang, 0)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
