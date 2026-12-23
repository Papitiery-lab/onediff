import { Suspense } from "react";
import { FoldedList } from "@/components/common/folded-list";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { pct, type Lang } from "@/i18n/format";
import { foldText } from "@/lib/fuzzy";
import { isType, SPECIES, speciesName } from "@/games/pokemon/dex";
import { MonSprite, TypeBadgeView } from "@/games/pokemon/components/marks";
import { TypeFilter } from "@/games/pokemon/components/type-filter";
import { PokedexSearch } from "@/games/pokemon/components/species-search";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getMeta } from "@/games/pokemon/stats/client";
import { toId } from "@/games/pokemon/dex";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/pokemon", locale, title: t("listTitle"), description: t("listIntro") });
}

type Params = PageProps<"/[locale]/pokemon-champions/pokemon">["searchParams"];

export default function PokemonList({ searchParams }: PageProps<"/[locale]/pokemon-champions/pokemon">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const [t, lang, meta] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta()]);
  const types = (typeof sp.type === "string" ? sp.type.split(",") : []).filter(isType).slice(0, 2);
  const sort = sp.tri === "az" || !meta ? "az" : "meta";
  const forme = sp.forme === "mega" || sp.forme === "base" ? sp.forme : "";
  const q = typeof sp.q === "string" ? foldText(sp.q.trim()) : "";
  const usage = new Map((meta?.mons ?? []).map((m) => [toId(m.name), m]));

  let list = SPECIES.filter((s) => types.every((x) => s.types.includes(x)) && (!forme || (forme === "mega") === s.mega) && (!q || foldText(`${s.name} ${s.fr}`).includes(q)));
  list = [...list].sort((a, b) =>
    sort === "meta" ? (usage.get(a.id)?.rank ?? 9999) - (usage.get(b.id)?.rank ?? 9999) || a.num - b.num : speciesName(a, lang).localeCompare(speciesName(b, lang), lang),
  );
  const base = { type: types.join(",") || undefined, tri: sort === "az" ? "az" : undefined, forme: forme || undefined, q: typeof sp.q === "string" ? sp.q : undefined };
  const href = (change: Record<string, string | undefined>) => withParams("/pokemon-champions/pokemon", base, change);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("listTitle")}</h1>
        <p className="text-muted-foreground">{t("listIntro", { n: SPECIES.length })}</p>
      </header>
      <div className="space-y-3 md:sticky md:top-[var(--page-bar-top)] md:z-[var(--z-sticky)] md:-mx-4 md:bg-background/95 md:px-4 md:py-2 md:backdrop-blur">
      <form action="/pokemon-champions/pokemon" className="flex flex-wrap gap-2" role="search">
        {types.length > 0 && <input type="hidden" name="type" value={types.join(",")} />}
        {sort === "az" && <input type="hidden" name="tri" value="az" />}
        {forme && <input type="hidden" name="forme" value={forme} />}
        <PokedexSearch defaultValue={typeof sp.q === "string" ? sp.q : ""} label={t("searchPokemon")} placeholder={t("searchPokemon")} />
        <button className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand">{t("search")}</button>
      </form>
      <TypeFilter label={t("type")} current={types} max={2} lang={lang} allLabel={t("allTypes")} href={(x) => href({ type: x.join(",") || undefined })} />
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <FilterLinks
          label={t("sort")}
          current={sort}
          items={[
            { value: "meta", label: t("sortMeta"), href: href({ tri: undefined }) },
            { value: "az", label: t("sortAz"), href: href({ tri: "az" }) },
          ]}
        />
        <FilterLinks
          label={t("forme")}
          current={forme}
          items={[
            { value: "", label: t("formeAll"), href: href({ forme: undefined }) },
            { value: "base", label: t("formeBase"), href: href({ forme: "base" }) },
            { value: "mega", label: t("formeMega"), href: href({ forme: "mega" }) },
          ]}
        />
      </div>
      </div>
      {list.length === 0 ? (
        <p className="text-muted-foreground">{t("noResult")}</p>
      ) : (
        <FoldedList
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
          first={30}
          more={(n) => t("showMore", { n })}
          items={list.map((s) => {
            const u = usage.get(s.id);
            return (
              <li key={s.id}>
                <Link href={`/pokemon-champions/pokemon/${s.id}`} className="flex h-full flex-col items-center gap-1 rounded-xl border border-border bg-card px-3 py-3 text-center transition-colors hover:border-info/60">
                  <MonSprite species={s} size={72} />
                  <span className="font-semibold">{speciesName(s, lang)}</span>
                  <span className="flex flex-wrap justify-center gap-1">
                    {s.types.map((x) => (
                      <TypeBadgeView key={x} type={x} lang={lang} />
                    ))}
                  </span>
                  {u && (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      #{u.rank} · {pct(u.usage, lang, 1)}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        />
      )}
      <PokemonSources smogon />
    </div>
  );
}
