import { Suspense } from "react";
import { FoldedList } from "@/components/common/folded-list";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { foldText } from "@/lib/fuzzy";
import { descText, ITEMS } from "@/games/pokemon/dex";
import { ItemIcon } from "@/games/pokemon/components/item-icon";
import { PokemonSources } from "@/games/pokemon/components/sources";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/objets", locale, title: t("itemsTitle"), description: t("itemsIntro") });
}

export default function Items({ searchParams }: PageProps<"/[locale]/pokemon-champions/objets">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/objets">["searchParams"] }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>]);
  const kind = sp.kind === "mega" || sp.kind === "other" ? sp.kind : "";
  const qRaw = typeof sp.q === "string" ? sp.q : "";
  const q = foldText(qRaw.trim());
  const list = Object.entries(ITEMS)
    .filter(([, i]) => (!kind || (kind === "mega") === i.mega) && (!q || foldText(`${i.name} ${i.fr}`).includes(q)))
    .sort((a, b) => (lang === "fr" ? a[1].fr.localeCompare(b[1].fr, "fr") : a[1].name.localeCompare(b[1].name)));
  const href = (k: string | undefined) => withParams("/pokemon-champions/objets", { q: qRaw || undefined }, { kind: k });
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("itemsTitle")}</h1>
        <p className="text-muted-foreground">{t("itemsIntro", { n: list.length })}</p>
      </header>
      <div className="space-y-3 md:sticky md:top-[var(--page-bar-top)] md:z-[var(--z-sticky)] md:-mx-4 md:bg-background/95 md:px-4 md:py-2 md:backdrop-blur">
      <form action="/pokemon-champions/objets" className="flex flex-wrap gap-2" role="search">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <input name="q" defaultValue={qRaw} placeholder={t("searchItem")} aria-label={t("searchItem")} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-info sm:max-w-sm" />
        <button className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand">{t("search")}</button>
      </form>
      <FilterLinks
        label={t("itemKind")}
        current={kind}
        items={[
          { value: "", label: t("allItems"), href: href(undefined) },
          { value: "other", label: t("heldItems"), href: href("other") },
          { value: "mega", label: t("megaStones"), href: href("mega") },
        ]}
      />
      </div>
      {list.length === 0 ? (
        <p className="text-muted-foreground">{t("noResult")}</p>
      ) : (
        <FoldedList
          className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
          first={30}
          more={(n) => t("showMore", { n })}
          items={list.map(([id, i]) => (
            <li key={id} className="flex items-start gap-3 rounded-xl border border-border bg-card px-3.5 py-3">
              <ItemIcon name={i.name} size={36} />
              <div className="min-w-0">
                <p className="font-semibold">{lang === "fr" ? i.fr : i.name}</p>
                <p className="text-sm text-muted-foreground">{descText(i, lang)}</p>
              </div>
            </li>
          ))}
        />
      )}
      <PokemonSources />
    </div>
  );
}
