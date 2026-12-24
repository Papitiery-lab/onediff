import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { gameDay, pct, type Lang } from "@/i18n/format";
import { speciesById, speciesName } from "@/games/pokemon/dex";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { archetypeOf, type Archetype } from "@/games/pokemon/arena/teams";
import { setsOf } from "@/games/pokemon/arena/references";
import { isUncertain } from "@/games/pokemon/knowledge";
import { getRefTeams } from "@/games/pokemon/teams/client";
import { STYLES, styleKnowledge, styleStats } from "@/games/pokemon/styles";

type Props = PageProps<"/[locale]/pokemon-champions/styles/[style]">;

export function generateStaticParams() {
  return STYLES.map((style) => ({ style }));
}

export async function generateMetadata({ params }: Props) {
  const { style } = await params;
  if (!STYLES.includes(style as Archetype)) return {};
  const [t, ta, locale] = await Promise.all([getTranslations("PokemonStyles"), getTranslations("PokemonArena"), getLocale()]);
  return seoMetadata({ path: `/pokemon-champions/styles/${style}`, locale, title: t("pageTitle", { style: ta(`arch.${style as Archetype}`) }), description: t(`${style as Archetype}.plan`) });
}

export default function StylePage({ params }: Props) {
  return (
    <div className="space-y-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body params={params} />
      </Suspense>
      <PokemonSources limitless />
    </div>
  );
}

const PARTS = ["play", "weak", "against"] as const;

async function Body({ params }: { params: Props["params"] }) {
  const { style } = await params;
  if (!STYLES.includes(style as Archetype)) notFound();
  const arch = style as Archetype;
  const [t, ta, lang, teams] = await Promise.all([getTranslations("PokemonStyles"), getTranslations("PokemonArena"), getLocale() as Promise<Lang>, getRefTeams()]);
  const stat = styleStats(teams, (tm) => archetypeOf(tm.sets?.length ? tm.sets : setsOf(tm.mons, null))).find((s) => s.arch === arch)!;
  const tips = styleKnowledge(arch).slice(0, 8);
  const en = lang === "en";
  return (
    <>
      <header className="space-y-2">
        <Link href="/pokemon-champions/styles" className="text-sm text-brand-text hover:underline">{t("back")}</Link>
        <PageBand tone="pkm" title={ta(`arch.${arch}`)} />
        <p className="max-w-3xl text-lg">{t(`${arch}.plan`)}</p>
      </header>

      <section className="grid gap-3 md:grid-cols-3">
        {PARTS.map((p) => (
          <div key={p} className="space-y-1 rounded-xl border border-border bg-card p-4">
            <h2 className="text-sm font-semibold tracking-wide text-info-text uppercase">{t(`part.${p}`)}</h2>
            <p className="text-sm">{t(`${arch}.${p}`)}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-card p-5" aria-labelledby="in-meta">
        <h2 id="in-meta" className="text-xl font-bold">{t("inMeta")}</h2>
        {teams.length === 0 ? (
          <p className="text-muted-foreground">{t("noData")}</p>
        ) : (
          <>
            <p>{t("share", { share: pct(stat.share, lang, 1), teams: stat.teams, total: teams.length })}</p>
            {arch === "bulky" && <p className="text-sm text-muted-foreground">{t("bulky.unmeasured")}</p>}
            {stat.thin && <p className="rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm text-warning-text">{t("thinNote", { teams: stat.teams })}</p>}
            {stat.top.length > 0 && (
              <div className="space-y-1">
                <p className="text-sm font-medium">{t("topMons")}</p>
                <ul className="flex flex-wrap gap-2">
                  {stat.top.map((m) => {
                    const sp = speciesById(m.id)!;
                    return (
                      <li key={m.id} className="flex items-center gap-1 rounded-full border border-border py-0.5 pr-2.5 pl-1 text-sm">
                        <MonSprite species={sp} size={28} /> {speciesName(sp, lang)} <span className="text-xs text-muted-foreground">{m.n}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      {stat.examples.length > 0 && (
        <section className="space-y-3" aria-labelledby="examples">
          <h2 id="examples" className="text-xl font-bold">{t("examples")}</h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {stat.examples.map((tm) => (
              <li key={tm.id}>
                <Link href={`/pokemon-champions/equipes/${tm.id}`} className="block h-full space-y-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
                  <span className="grid grid-cols-3 justify-items-center gap-1 sm:grid-cols-6">
                    {tm.mons.map((id) => <MonSprite key={id} species={speciesById(id)!} size={48} />)}
                  </span>
                  <span className="block truncate font-semibold">{tm.player}</span>
                  <span className="block truncate text-xs text-muted-foreground">{[tm.result, tm.event, tm.date ? gameDay(tm.date, lang) : ""].filter(Boolean).join(" · ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3" aria-labelledby="creators">
        <div className="space-y-1">
          <h2 id="creators" className="text-xl font-bold">{t("creators")}</h2>
          <p className="text-xs text-muted-foreground">{t("creatorsNote")}</p>
        </div>
        {tips.length === 0 ? (
          <p className="text-muted-foreground">{t("noTips")}</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {tips.map((k) => (
              <CreatorEntry key={k.id} e={{ kind: k.kind, title: en ? "" : k.title, steps: en ? [] : k.steps, text: en ? k.en : k.fr, video: k.video, date: k.date, uncertain: isUncertain(k) }} />
            ))}
          </ul>
        )}
      </section>

      <p>
        <Link href="/pokemon-champions/constructeur" className="font-semibold text-brand-text hover:underline">{t("build")} →</Link>
      </p>
    </>
  );
}
