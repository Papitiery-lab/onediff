import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { foldText } from "@/lib/fuzzy";
import { isType, MOVES, TYPES, typeName } from "@/games/pokemon/dex";
import { TypeBadgeView } from "@/games/pokemon/components/marks";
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
      <form action="/pokemon-champions/attaques" className="flex flex-wrap gap-2" role="search">
        {type && <input type="hidden" name="type" value={type} />}
        {cat && <input type="hidden" name="cat" value={cat} />}
        <input name="q" defaultValue={qRaw} placeholder={t("searchAttack")} aria-label={t("searchAttack")} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-info sm:max-w-sm" />
        <button className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand">{t("search")}</button>
      </form>
      <FilterLinks label={t("type")} current={type} wrap items={[{ value: "", label: t("allTypes"), href: href({ type: undefined }) }, ...TYPES.map((x) => ({ value: x, label: typeName(x, lang), href: href({ type: x }) }))]} />
      <FilterLinks label={t("category")} current={cat} items={[{ value: "", label: t("allCategories"), href: href({ cat: undefined }) }, ...CATS.map((c) => ({ value: c, label: t(`cat.${c}`), href: href({ cat: c }) }))]} />
      {list.length === 0 ? (
        <p className="text-muted-foreground">{t("noResult")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-3 py-2">{t("attack")}</th>
                <th className="px-3 py-2">{t("type")}</th>
                <th className="px-3 py-2">{t("category")}</th>
                <th className="px-3 py-2 text-right">{t("power")}</th>
                <th className="px-3 py-2 text-right">{t("accuracy")}</th>
                <th className="px-3 py-2">{t("effect")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map(([id, m]) => (
                <tr key={id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium whitespace-nowrap">{lang === "fr" ? m.fr : m.name}</td>
                  <td className="px-3 py-2"><TypeBadgeView type={m.type} lang={lang} /></td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{t(`cat.${m.cat}`)}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{m.bp || "–"}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{m.acc || "–"}</td>
                  <td className="px-3 py-2 text-muted-foreground">{m.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PokemonSources />
    </div>
  );
}
