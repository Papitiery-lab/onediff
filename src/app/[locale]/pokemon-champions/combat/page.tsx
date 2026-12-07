import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { speciesById, speciesByName, toId } from "@/games/pokemon/dex";
import { presetFromMeta } from "@/games/pokemon/presets";
import type { SetData } from "@/games/pokemon/showdown";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { TeamBattle, type ArenaTeam } from "@/games/pokemon/components/team-battle";
import { getReplicaTeams } from "@/games/pokemon/replica/client";
import { getMeta } from "@/games/pokemon/stats/client";
import type { Meta } from "@/games/pokemon/stats/smogon";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/combat", locale, title: t("arenaTitle"), description: t("arenaIntro") });
}

export default function TeamBattlePage() {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Body />
      </Suspense>
      <PokemonSources smogon replica />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <h1 className="text-4xl font-semibold tracking-tight">{t("arenaTitle")}</h1>
      <p className="text-muted-foreground">{t("arenaIntro")}</p>
    </header>
  );
}

/** Proven teams used when the live sources can't be read: classic Champions cores. */
const FALLBACK: string[][] = [
  ["pelipper", "archaludon", "basculegion", "incineroar", "sinistcha", "garchomp"],
  ["sinistcha", "kingambit", "incineroar", "farigiraf", "hatterene", "snorlax"],
  ["charizardmegay", "venusaur", "incineroar", "garchomp", "whimsicott", "dragonite"],
  ["garchomp", "incineroar", "rotomwash", "dragonite", "kingambit", "gengar"],
];

const WEATHER_ABILITIES = ["Drizzle", "Drought", "Sand Stream", "Snow Warning"];

const setsOf = (ids: string[], meta: Meta | null): SetData[] =>
  ids.flatMap((id) => {
    const sp = speciesById(id);
    if (!sp) return [];
    const p = presetFromMeta(sp, meta?.mons.find((m) => toId(m.name) === id));
    // Without ladder statistics, a weather setter gets its weather ability (Pelipper: Drizzle, not Keen Eye).
    const weather = sp.abilities.find((a) => WEATHER_ABILITIES.includes(a));
    const ability = p.from === "default" && weather ? weather : p.ability;
    return [{ species: id, item: p.item, ability, nature: p.nature, moves: p.moves, points: p.points }];
  });

/** The reference teams (Victory Road's replica list) with each Pokémon's usual set from the ranked statistics. */
async function Body() {
  const [replica, meta, messages] = await Promise.all([getReplicaTeams(), getMeta(), getMessages()]);
  const refs: ArenaTeam[] = (replica?.sections ?? [])
    .flatMap((s) => s.teams)
    .slice(0, 40)
    .map((tm, i) => ({
      id: `vr${i}`,
      label: "",
      detail: `${tm.player} · ${tm.result} · ${tm.event}`.slice(0, 90),
      sets: setsOf(tm.mons.map((n) => speciesByName(n)?.id).filter((x): x is string => !!x), meta),
    }))
    .filter((x) => x.sets.length >= 4);
  // Avoid duplicate items inside one team (Item Clause): a repeated item is dropped on the later Pokémon.
  for (const r of refs) {
    const seen = new Set<string>();
    for (const s of r.sets) {
      if (s.item && seen.has(s.item)) s.item = "";
      if (s.item) seen.add(s.item);
    }
  }
  const references = refs.length ? refs : FALLBACK.map((mons, i) => ({ id: `fb${i}`, label: "", detail: "", sets: setsOf(mons, meta) })).filter((x) => x.sets.length >= 4);
  // The battle screen's texts go to this page only, not to every page of the site.
  return (
    <NextIntlClientProvider messages={{ PokemonArena: messages.PokemonArena }}>
      <TeamBattle references={references} />
    </NextIntlClientProvider>
  );
}
