import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { PlayerLog } from "@/games/pokemon/components/player-log";
import { Suspense } from "react";
import { speciesByName } from "@/games/pokemon/dex";
import { getReplicaTeams } from "@/games/pokemon/replica/client";
import { PokemonSources } from "@/games/pokemon/components/sources";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/joueur", locale, title: t("playerTitle"), description: t("playerIntro") });
}

export default async function Player() {
  const t = await getTranslations("Pokemon");
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("playerTitle")}</h1>
        <p className="text-muted-foreground">{t("playerIntro")}</p>
        <p className="text-sm text-muted-foreground">{t("playerWhy")}</p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Log />
      </Suspense>
      <PokemonSources showdown />
    </div>
  );
}

/** The log, with the reference teams offered as ready-made opponents (the same few teams come up all the time). */
async function Log() {
  const page = await getReplicaTeams();
  const seen = new Set<string>();
  const refTeams = (page?.sections ?? []).flatMap((sec) => sec.teams).flatMap((tm) => {
    if (seen.has(tm.code)) return [];
    seen.add(tm.code);
    return [{ name: `${tm.player} · ${tm.event}`, species: tm.mons.map((n) => speciesByName(n)?.id).filter((x): x is string => !!x) }];
  });
  return <PlayerLog refTeams={refTeams} />;
}
