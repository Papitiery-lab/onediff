import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { SPECIES, speciesById, speciesLoose, speciesName, toId, type Species } from "@/games/pokemon/dex";
import { X } from "lucide-react";
import { CopyButton } from "@/games/pokemon/components/copy-button";
import { SaveReferenceTeam } from "@/games/pokemon/components/save-reference-team";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getReplicaTeams } from "@/games/pokemon/replica/client";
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
      <h1 className="text-4xl font-semibold tracking-tight">{t("replicaTitle")}</h1>
      <p className="text-muted-foreground">{t("replicaIntro")}</p>
      <p className="text-sm text-muted-foreground">{t("replicaHow")}</p>
    </header>
  );
}

/** "Méga-Dracaufeu Y" and "Dracaufeu" are the same Pokémon to build around. */
const baseKey = (sp: Species) => toId(sp.base);
const PATH = "/pokemon-champions/equipes";
const withMons = (ids: string[]) => (ids.length ? `${PATH}?pkm=${ids.join(",")}` : PATH);

/** A name typed in the box (French or English, any form) to a species. */
function findSpecies(q: string, lang: Lang): Species | undefined {
  const key = q.trim().toLowerCase();
  if (!key) return undefined;
  return SPECIES.find((s) => speciesName(s, lang).toLowerCase() === key || s.name.toLowerCase() === key || s.fr.toLowerCase() === key) ?? speciesLoose(q);
}

async function List({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/equipes">["searchParams"] }) {
  const [t, lang, page, sp] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getReplicaTeams(), searchParams]);
  if (!page) return <p className="text-muted-foreground">{t("replicaDown")}</p>;
  // Pokémon to build around: ?pkm=garchomp,incineroar, plus the one typed in the box (?q=).
  const picked = [...new Set([
    ...(typeof sp.pkm === "string" ? sp.pkm.split(",") : []).map((id) => speciesById(id)).filter((x): x is Species => !!x).map((x) => x.id),
    ...(typeof sp.q === "string" ? [findSpecies(sp.q, lang)?.id ?? ""] : []),
  ].filter(Boolean))].slice(0, 4);
  const want = picked.map((id) => baseKey(speciesById(id)!));
  const keysOf = (mons: string[]) => mons.map((n) => speciesLoose(n)).filter((x): x is Species => !!x).map(baseKey);
  const sections = page.sections
    .map((sec) => ({ ...sec, teams: sec.teams.filter((tm) => want.every((w) => keysOf(tm.mons).includes(w))) }))
    .filter((sec) => sec.teams.length);
  // The Pokémon most seen in the teams shown, to narrow the list in one click.
  const counts = new Map<string, number>();
  for (const sec of sections) for (const tm of sec.teams) for (const n of tm.mons) {
    const s = speciesLoose(n);
    if (s && !want.includes(baseKey(s))) counts.set(s.id, (counts.get(s.id) ?? 0) + 1);
  }
  const popular = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 14);
  const total = sections.reduce((n, s) => n + s.teams.length, 0);
  return (
    <div className="space-y-8">
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <form action={PATH} className="flex flex-wrap items-center gap-2">
          {picked.length > 0 && <input type="hidden" name="pkm" value={picked.join(",")} />}
          <label className="font-semibold" htmlFor="pkm-q">{t("buildAround")}</label>
          <input id="pkm-q" name="q" list="pkm-names" placeholder={t("buildAroundPlaceholder")} className="h-10 min-w-48 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
          <datalist id="pkm-names">
            {SPECIES.map((s) => <option key={s.id} value={speciesName(s, lang)} />)}
          </datalist>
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
      {sections.map((sec) => (
        <section key={sec.title} className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight">{sec.title}</h2>
          <ul className="space-y-2">
            {sec.teams.slice(0, 24).map((tm) => (
              <li key={`${tm.code}-${tm.player}-${tm.event}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-3">
                <span className="min-w-0 basis-56 flex-1">
                  <span className="block truncate font-semibold">{tm.player}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {tm.eventUrl ? <a className="underline underline-offset-2" href={tm.eventUrl}>{tm.event}</a> : tm.event} · {tm.result} · {tm.date}
                  </span>
                </span>
                <span className="flex items-center">
                  {tm.mons.map((n, i) => {
                    const sp = speciesLoose(n);
                    return sp ? (
                      <Link key={i} href={`/pokemon-champions/pokemon/${sp.id}`} title={speciesName(sp, lang)}>
                        <MonSprite species={sp} size={40} />
                      </Link>
                    ) : (
                      <span key={i} className="px-1 text-xs">{n}</span>
                    );
                  })}
                </span>
                <span className="flex items-center gap-2">
                  <code className="rounded-md bg-muted px-2 py-1 font-mono text-sm tracking-wider">{tm.code}</code>
                  <CopyButton text={tm.code} label={t("copyCode")} done={t("codeCopied")} />
                  <SaveReferenceTeam name={`${tm.player} · ${tm.event}`} code={tm.code} species={tm.mons.map((n) => speciesLoose(n)?.id).filter((x): x is string => !!x)} />
                  {tm.paste && (
                    <a className="text-xs font-medium text-brand-text hover:underline" href={tm.paste}>{t("showdownPaste")}</a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs text-muted-foreground">
        {t("replicaCredit")}{" "}
        <a className="underline underline-offset-2" href={VICTORY_ROAD_REPLICA}>Victory Road</a>
      </p>
    </div>
  );
}
