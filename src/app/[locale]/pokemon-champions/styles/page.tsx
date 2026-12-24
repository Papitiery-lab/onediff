import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { speciesById } from "@/games/pokemon/dex";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { archetypeOf } from "@/games/pokemon/arena/teams";
import { setsOf } from "@/games/pokemon/arena/references";
import { getRefTeams } from "@/games/pokemon/teams/client";
import { styleStats } from "@/games/pokemon/styles";
import { pct, type Lang } from "@/i18n/format";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("PokemonStyles"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/styles", locale, title: t("title"), description: t("intro") });
}

export default function Styles() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body />
      </Suspense>
      <PokemonSources limitless />
    </div>
  );
}

async function Body() {
  const [t, ta, lang, teams] = await Promise.all([getTranslations("PokemonStyles"), getTranslations("PokemonArena"), getLocale() as Promise<Lang>, getRefTeams()]);
  const stats = styleStats(teams, (tm) => archetypeOf(tm.sets?.length ? tm.sets : setsOf(tm.mons, null))).sort((a, b) => b.teams - a.teams);
  return (
    <>
      <header className="space-y-2">
        <PageBand tone="pkm" title={t("title")} />
        <p className="max-w-3xl text-muted-foreground">{t("intro")}</p>
        {teams.length > 0 && <p className="text-sm text-muted-foreground">{t("sample", { n: teams.length })}</p>}
      </header>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {stats.map((s) => (
          <li key={s.arch}>
            <Link href={`/pokemon-champions/styles/${s.arch}`} className="block h-full space-y-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
              <span className="flex items-center justify-between gap-2">
                <span className="text-lg font-semibold">{ta(`arch.${s.arch}`)}</span>
                <span className="font-mono text-sm tabular-nums text-muted-foreground">{teams.length ? `${pct(s.share, lang, 1)} · ${t("teamsN", { n: s.teams })}` : ""}</span>
              </span>
              <span className="block text-sm text-muted-foreground">{t(`${s.arch}.plan`)}</span>
              {s.thin && teams.length > 0 && <span className="inline-block rounded-full border border-warning/50 px-2 py-0.5 text-xs text-warning-text">{t("thin")}</span>}
              <span className="flex flex-wrap gap-0.5">
                {s.top.slice(0, 5).map((m) => {
                  const sp = speciesById(m.id);
                  return sp ? <MonSprite key={m.id} species={sp} size={36} /> : null;
                })}
              </span>
              <span className="block text-xs font-semibold text-brand-text">{t("openGuide")} →</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
