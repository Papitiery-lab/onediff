import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { speciesName } from "@/games/pokemon/dex";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { SpeedTable } from "@/games/pokemon/components/speed-table";
import { speedTiers } from "@/games/pokemon/speed-tiers";
import { speciesByName } from "@/games/pokemon/dex";
import { getMeta } from "@/games/pokemon/stats/client";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/vitesses", locale, title: t("speedPageTitle"), description: t("speedPageIntro") });
}

export default function PokemonSpeeds() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body />
      </Suspense>
      <PokemonSources smogon limitless />
    </div>
  );
}

async function Body() {
  const [t, lang, meta] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta()]);
  const list = (meta?.mons ?? []).flatMap((m) => {
    const id = speciesByName(m.name)?.id;
    return id ? [{ id, usage: m.usage }] : [];
  });
  const rows = speedTiers(list.slice(0, 40));
  const names = Object.fromEntries(rows.map((r) => [r.species.id, speciesName(r.species, lang)]));
  return (
    <>
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("speedPageTitle")}</h1>
        <p className="text-muted-foreground">{t("speedPageIntro")}</p>
      </header>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("smogonDown")}</p>
      ) : (
        <SpeedTable
          rows={rows}
          names={names}
          labels={{ pokemon: t("speedColMon"), none: t("speedCol0"), max: t("speedCol32"), plus: t("speedCol32Plus"), scarf: t("speedColScarf"), tailwind: t("speedTailwind"), mine: t("speedMine"), faster: t("speedFaster"), tie: t("speedTie"), slower: t("speedSlower"), usage: t("speedColUsage") }}
        />
      )}
    </>
  );
}
