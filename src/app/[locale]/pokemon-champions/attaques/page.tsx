import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { foldText } from "@/lib/fuzzy";
import { descText, isType, MOVES } from "@/games/pokemon/dex";
import { TypeBadgeView } from "@/games/pokemon/components/marks";
import { TypeFilter } from "@/games/pokemon/components/type-filter";
import { PokemonSources } from "@/games/pokemon/components/sources";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/attaques", locale, title: t("attacksTitle"), description: t("attacksIntro") });
}

const CATS = ["Physical", "Special", "Status"] as const;

export default function Attacks({ searchParams }: PageProps<"/[locale]/pokemon-champions/attaques">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/attaques">["searchParams"] }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>]);
  const type = isType(sp.type) ? sp.type : "";
  const cat = (CATS as readonly string[]).includes(sp.cat as string) ? (sp.cat as string) : "";
  const qRaw = typeof sp.q === "string" ? sp.q : "";
  const q = foldText(qRaw.trim());
  const list = Object.entries(MOVES)
    .filter(([, m]) => (!type || m.type === type) && (!cat || m.cat === cat) && (!q || foldText(`${m.name} ${m.fr}`).includes(q)))
    .sort((a, b) => (lang === "fr" ? a[1].fr.localeCompare(b[1].fr, "fr") : a[1].name.localeCompare(b[1].name)));
  const href = (change: Record<string, string | undefined>) => withParams("/pokemon-champions/attaques", { type: type || undefined, cat: cat || undefined, q: qRaw || undefined }, change);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("attacksTitle")}</h1>
        <p className="text-muted-foreground">{t("attacksIntro", { n: list.length })}</p>
      </header>
      <div className="space-y-3 md:sticky md:top-[var(--page-bar-top)] md:z-[var(--z-sticky)] md:-mx-4 md:bg-background/95 md:px-4 md:py-2 md:backdrop-blur">
      <form action="/pokemon-champions/attaques" className="flex flex-wrap gap-2" role="search">
        {type && <input type="hidden" name="type" value={type} />}
        {cat && <input type="hidden" name="cat" value={cat} />}
        <input name="q" defaultValue={qRaw} placeholder={t("searchAttack")} aria-label={t("searchAttack")} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-info sm:max-w-sm" />
        <button className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand">{t("search")}</button>
      </form>
      <TypeFilter label={t("type")} current={type ? [type] : []} lang={lang} allLabel={t("allTypes")} href={(x) => href({ type: x[0] })} />
      <FilterLinks label={t("category")} current={cat} items={[{ value: "", label: t("allCategories"), href: href({ cat: undefined }) }, ...CATS.map((c) => ({ value: c, label: t(`cat.${c}`), href: href({ cat: c }) }))]} />
      </div>
      {list.length === 0 ? (
        <p className="text-muted-foreground">{t("noResult")}</p>
      ) : (
        <>
          <MoveTable rows={list.slice(0, FIRST)} head />
          {list.length > FIRST && (
            <details data-more className="mt-2">
              <summary className="inline-flex min-h-10 cursor-pointer items-center rounded-lg px-1 text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: list.length - FIRST })}</summary>
              <div className="mt-2">
                <MoveTable rows={list.slice(FIRST)} />
              </div>
            </details>
          )}
        </>
      )}
      <PokemonSources />
    </div>
  );
}

const FIRST = 30;

/** The moves as a table on wide screens and as cards on phones (same markup, the cells just stack): no sideways scrolling. */
async function MoveTable({ rows, head }: { rows: [string, (typeof MOVES)[string]][]; head?: boolean }) {
  const [t, lang] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>]);
  return (
    <div className="rounded-xl border border-border sm:overflow-x-auto">
      <table className="w-full text-sm max-sm:block sm:min-w-[40rem]">
        {head && (
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase max-sm:hidden">
            <tr>
              <th className="px-3 py-2">{t("attack")}</th>
              <th className="px-3 py-2">{t("type")}</th>
              <th className="px-3 py-2">{t("category")}</th>
              <th className="px-3 py-2 text-right">{t("power")}</th>
              <th className="px-3 py-2 text-right">{t("accuracy")}</th>
              <th className="px-3 py-2">{t("effect")}</th>
            </tr>
          </thead>
        )}
        <tbody className="max-sm:block">
          {rows.map(([id, m]) => (
            <tr key={id} className="border-t border-border first:border-t-0 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-1 max-sm:px-3 max-sm:py-2.5 sm:first:border-t">
              <td className="px-3 py-2 font-medium whitespace-nowrap max-sm:min-w-0 max-sm:flex-1 max-sm:p-0 max-sm:text-base max-sm:whitespace-normal">{lang === "fr" ? m.fr : m.name}</td>
              <td className="px-3 py-2 max-sm:p-0"><TypeBadgeView type={m.type} lang={lang} /></td>
              <td className="px-3 py-2 whitespace-nowrap text-muted-foreground max-sm:p-0 max-sm:text-xs">{t(`cat.${m.cat}`)}</td>
              <td className="px-3 py-2 text-right font-mono tabular-nums max-sm:p-0 max-sm:text-xs"><span className="text-muted-foreground sm:hidden">{t("power")} </span>{m.bp || "–"}</td>
              <td className="px-3 py-2 text-right font-mono tabular-nums max-sm:p-0 max-sm:text-xs"><span className="text-muted-foreground sm:hidden">{t("accuracy")} </span>{m.acc || "–"}</td>
              <td className="px-3 py-2 text-muted-foreground max-sm:w-full max-sm:p-0 max-sm:text-xs">{descText(m, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
