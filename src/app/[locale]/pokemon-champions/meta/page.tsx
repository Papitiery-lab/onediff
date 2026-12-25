import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { num, pct, type Lang } from "@/i18n/format";
import { abilityName, itemName, moveName, speciesByName, speciesName, toId } from "@/games/pokemon/dex";
import { ItemIcon, MonSprite, TypeBadgeView } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getLeads, getMeta } from "@/games/pokemon/stats/client";

/** Below this many games a win rate says nothing (100 % out of 2): the page shows the count instead. */
const MIN_GAMES = 5;
/** The list shows the most played first; the rest is one tap away (the page was 10 000 px long on a phone). */
const FIRST_ROWS = 15;

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/meta", locale, title: t("metaTitle"), description: t("metaIntro") });
}

export default function PokemonMeta() {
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
  const [t, lang, meta, leads] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta(), getLeads().catch(() => null)]);
  return (
    <>
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("metaTitle")}</h1>
        <p className="text-muted-foreground">{t("metaIntro")}</p>
      </header>
      {!meta ? (
        <p className="text-muted-foreground">{t("smogonDown")}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {meta.source === "limitless"
              ? t("metaHintTournaments", { tournaments: meta.sample?.tournaments ?? 0, battles: num(meta.battles, lang) })
              : t("metaHint", { month: meta.month, battles: num(meta.battles, lang) })}
          </p>
          {leads && leads.mons.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">{t("broughtTitle")}</h2>
              <p className="text-sm text-muted-foreground">{t("broughtHint", { games: leads.games })}</p>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {leads.mons.slice(0, 12).map((m) => {
                  const sp = speciesByName(m.name);
                  return (
                    <li key={m.name} className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                      {sp && <MonSprite species={sp} size={40} />}
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{sp ? speciesName(sp, lang) : m.name}</span>
                      <span className="text-right text-xs text-muted-foreground tabular-nums">
                        <span className="block font-mono text-base font-bold text-foreground">{pct(m.broughtShare, lang, 1)}</span>
                        {m.brought >= MIN_GAMES ? `${pct(m.winRate, lang, 0)} ${t("metaWin")}` : t("metaFewGames", { n: m.brought })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {leads && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">{t("leadsTitle")}</h2>
              <p className="text-sm text-muted-foreground">{t("leadsHint", { games: leads.games })}</p>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {leads.leads.slice(0, 9).map((l) => (
                  <li key={l.mons.join("|")} className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                    <span className="flex">
                      {l.mons.map((n) => {
                        const sp = speciesByName(n);
                        return sp ? <MonSprite key={n} species={sp} size={40} /> : null;
                      })}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-semibold">
                      {l.mons.map((n) => { const sp = speciesByName(n); return sp ? speciesName(sp, lang) : n; }).join(" + ")}
                    </span>
                    <span className="text-right text-xs text-muted-foreground tabular-nums">
                      <span className="block font-mono text-base font-bold text-foreground">{pct(l.share, lang, 1)}</span>
                      {l.count >= MIN_GAMES ? `${pct(Math.round((l.wins / l.count) * 1000) / 10, lang, 0)} ${t("metaWin")}` : t("metaFewGames", { n: l.count })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(() => {
            const row = (m: (typeof meta.mons)[number]) => {
              const sp = speciesByName(m.name);
              if (!sp) return null;
              const item = m.items[0]?.[0];
              return (
                <li key={m.name}>
                  <Link href={`/pokemon-champions/pokemon/${sp.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-border bg-card px-3 py-2 transition-colors hover:border-info/60">
                    <span className="w-8 font-mono text-sm text-muted-foreground tabular-nums">#{m.rank}</span>
                    <MonSprite species={sp} size={48} />
                    <span className="min-w-36 flex-1">
                      <span className="block font-semibold">{speciesName(sp, lang)}</span>
                      <span className="flex gap-1">{sp.types.map((x) => <TypeBadgeView key={x} type={x} lang={lang} className="px-1.5 py-0 text-xs" />)}</span>
                    </span>
                    <span className="hidden min-w-40 text-sm md:block">
                      {m.abilities[0] && <span className="block text-muted-foreground">{abilityName(m.abilities[0][0], lang)}</span>}
                      {item && (
                        <span className="flex items-center gap-1.5">
                          <ItemIcon name={item} size={20} />
                          {itemName(toId(item), lang) === toId(item) ? item : itemName(toId(item), lang)}
                        </span>
                      )}
                    </span>
                    <span className="hidden flex-[2] flex-wrap gap-1 lg:flex">
                      {m.moves.slice(0, 4).map(([mv]) => (
                        <span key={mv} className="rounded-full bg-muted px-2 py-0.5 text-xs">{moveName(toId(mv), lang) === toId(mv) ? mv : moveName(toId(mv), lang)}</span>
                      ))}
                    </span>
                    <span className="text-right">
                      <span className="block font-mono text-lg font-bold tabular-nums">{pct(m.usage, lang, 1)}</span>
                      {m.win !== undefined && (
                        <span className="block text-xs text-muted-foreground tabular-nums">
                          {pct(m.win, lang, 1)} {t("metaWin")}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            };
            const rows = meta.mons.slice(0, 60);
            return (
              <>
                <ol className="space-y-1.5">{rows.slice(0, FIRST_ROWS).map(row)}</ol>
                {rows.length > FIRST_ROWS && (
                  <details className="group">
                    <summary className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-sm font-semibold text-brand-text hover:border-brand/60">
                      <span className="group-open:hidden">{t("metaMore", { n: rows.length - FIRST_ROWS })}</span>
                      <span className="hidden group-open:inline">{t("metaLess")}</span>
                    </summary>
                    <ol className="mt-1.5 space-y-1.5">{rows.slice(FIRST_ROWS).map(row)}</ol>
                  </details>
                )}
              </>
            );
          })()}
        </>
      )}
    </>
  );
}
