import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { gameDay, type Lang } from "@/i18n/format";
import { SPECIES, speciesById, speciesLoose, speciesName, toId, type Species } from "@/games/pokemon/dex";
import { X } from "lucide-react";
import { MonSprite } from "@/games/pokemon/components/marks";
import { SpeciesSearch } from "@/games/pokemon/components/species-search";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getRefTeams } from "@/games/pokemon/teams/client";
import { archetypeOf } from "@/games/pokemon/arena/teams";
import { setsOf } from "@/games/pokemon/arena/references";
import { VICTORY_ROAD_REPLICA } from "@/games/pokemon/replica/victoryroad";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/equipes", locale, title: t("replicaTitle"), description: t("replicaIntro") });
}

export default function Teams({ searchParams }: PageProps<"/[locale]/pokemon-champions/equipes">) {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <List searchParams={searchParams} />
      </Suspense>
      <PokemonSources replica />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <PageBand tone="pkm" title={t("replicaTitle")} />
      <p className="text-muted-foreground">{t("replicaIntro")}</p>
      <p className="text-sm text-muted-foreground">{t("replicaHow")}</p>
    </header>
  );
}

/** "Méga-Dracaufeu Y" and "Dracaufeu" are the same Pokémon to build around. */
const baseKey = (sp: Species) => toId(sp.base);
const PATH = "/pokemon-champions/equipes";
/** Twelve teams first, the rest on one tap (the page was 17 000 px long on a phone). */
const FIRST_TEAMS = 12;
const withMons = (ids: string[]) => (ids.length ? `${PATH}?pkm=${ids.join(",")}` : PATH);

/** A name typed in the box (French or English, any form) to a species. */
function findSpecies(q: string, lang: Lang): Species | undefined {
  const key = q.trim().toLowerCase();
  if (!key) return undefined;
  return SPECIES.find((s) => speciesName(s, lang).toLowerCase() === key || s.name.toLowerCase() === key || s.fr.toLowerCase() === key) ?? speciesLoose(q);
}

async function List({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/equipes">["searchParams"] }) {
  const [t, ta, tt, lang, teams, sp] = await Promise.all([getTranslations("Pokemon"), getTranslations("PokemonArena"), getTranslations("PokemonTeams"), getLocale() as Promise<Lang>, getRefTeams(), searchParams]);
  if (!teams.length) return <p className="text-muted-foreground">{t("replicaDown")}</p>;
  // Pokémon to build around: ?pkm=garchomp,incineroar, plus the one typed in the box (?q=).
  const picked = [...new Set([
    ...(typeof sp.pkm === "string" ? sp.pkm.split(",") : []).map((id) => speciesById(id)).filter((x): x is Species => !!x).map((x) => x.id),
    ...(typeof sp.q === "string" ? [findSpecies(sp.q, lang)?.id ?? ""] : []),
  ].filter(Boolean))].slice(0, 4);
  const want = picked.map((id) => baseKey(speciesById(id)!));
  const keysOf = (mons: string[]) => mons.map((n) => speciesById(n)).filter((x): x is Species => !!x).map(baseKey);
  const shown = teams.filter((tm) => want.every((w) => keysOf(tm.mons).includes(w)));
  // The Pokémon most seen in the teams shown, to narrow the list in one click.
  const counts = new Map<string, number>();
  for (const tm of shown) for (const id of tm.mons) {
    const s = speciesById(id);
    if (s && !want.includes(baseKey(s))) counts.set(s.id, (counts.get(s.id) ?? 0) + 1);
  }
  const popular = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 14);
  const total = shown.length;
  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <form action={PATH} className="flex flex-wrap items-center gap-2">
          {picked.length > 0 && <input type="hidden" name="pkm" value={picked.join(",")} />}
          <span className="font-semibold">{t("buildAround")}</span>
          <SpeciesSearch name="q" label={t("buildAround")} placeholder={t("buildAroundPlaceholder")} />
          <button className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand">{t("search")}</button>
        </form>
        {picked.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {picked.map((id) => {
              const s = speciesById(id)!;
              return (
                <Link key={id} href={withMons(picked.filter((x) => x !== id))} className="flex items-center gap-1 rounded-full border border-brand bg-brand/10 py-0.5 pr-2.5 pl-1 font-medium" aria-label={`${t("removeFilter")} ${speciesName(s, lang)}`}>
                  <MonSprite species={s} size={28} /> {speciesName(s, lang)} <X className="size-3.5" aria-hidden />
                </Link>
              );
            })}
            <span className="text-muted-foreground">{t("teamsFound", { n: total })}</span>
            <Link href={PATH} className="text-brand-text hover:underline">{t("clearFilter")}</Link>
          </div>
        )}
        {popular.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs text-muted-foreground">{picked.length ? t("oftenWith") : t("mostSeen")}</span>
            {popular.map(([id, n]) => {
              const s = speciesById(id)!;
              return (
                <Link key={id} href={withMons([...picked, id])} title={`${speciesName(s, lang)} · ${n}`} className="rounded-lg p-0.5 hover:bg-muted">
                  <MonSprite species={s} size={36} />
                </Link>
              );
            })}
          </div>
        )}
      </section>
      {total === 0 && <p className="text-muted-foreground">{t("noTeamWith")}</p>}
      {(() => {
        const card = (tm: (typeof teams)[number]) => {
          const arch = archetypeOf(setsOf(tm.mons, null));
          return (
            <li key={tm.id}>
              <Link href={`${PATH}/${tm.id}`} className="block h-full space-y-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
                <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">{ta(`arch.${arch}`)}</span>
                  {tm.date && <time dateTime={tm.date}>{gameDay(tm.date, lang)}</time>}
                </span>
                <span className="grid grid-cols-3 justify-items-center gap-1 sm:grid-cols-6" aria-label={tm.mons.map((id) => speciesName(speciesById(id)!, lang)).join(", ")}>
                  {tm.mons.map((id) => <MonSprite key={id} species={speciesById(id)!} size={52} />)}
                </span>
                <span className="block truncate font-semibold">{tm.player}</span>
                <span className="block truncate text-xs text-muted-foreground">{[tm.result, tm.event].filter(Boolean).join(" · ")}</span>
                <span className="block text-xs font-semibold text-brand-text">{tt("sheet")} →</span>
              </Link>
            </li>
          );
        };
        const all = shown.slice(0, 60);
        const grid = "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3";
        return (
          <>
            <ul className={grid}>{all.slice(0, FIRST_TEAMS).map(card)}</ul>
            {all.length > FIRST_TEAMS && (
              <details className="group space-y-3">
                <summary className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-sm font-semibold text-brand-text hover:border-brand/60">
                  <span className="group-open:hidden">{t("moreTeams", { n: all.length - FIRST_TEAMS })}</span>
                  <span className="hidden group-open:inline">{t("lessTeams")}</span>
                </summary>
                <ul className={`${grid} mt-3`}>{all.slice(FIRST_TEAMS).map(card)}</ul>
              </details>
            )}
          </>
        );
      })()}
      <p className="text-xs text-muted-foreground">
        {t("replicaCredit")} <a className="underline underline-offset-2" href={VICTORY_ROAD_REPLICA}>Victory Road</a> · Limitless
      </p>
    </div>
  );
}
