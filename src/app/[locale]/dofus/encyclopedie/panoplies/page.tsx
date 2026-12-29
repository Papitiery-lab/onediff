import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { Link } from "@/i18n/navigation";
import { CATALOG } from "@/games/dofus/catalog";
import { itemName } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { EncTabs } from "@/games/dofus/components/enc";
import { PhoneList } from "@/games/dofus/components/phone-list";
import { fold } from "@/games/dofus/model";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/encyclopedie/panoplies", t("encSets"), t("setsSeo"));
}

type Sp = Promise<Record<string, string | string[] | undefined>>;

export default function SetsPage({ searchParams }: PageProps<"/[locale]/dofus/encyclopedie/panoplies">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}>
      <Content searchParams={searchParams as Sp} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: Sp }) {
  const [t, lang, sp] = await Promise.all([getTranslations("Dofus"), getLocale(), searchParams]);
  const q = (typeof sp.q === "string" ? sp.q : "").slice(0, 60);
  const needle = fold(q);
  const list = CATALOG.sets.filter((s) => !needle || fold(s.n).includes(needle) || fold(s.e).includes(needle));
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("encSets")} text={t("encBand")} stats={[{ value: CATALOG.sets.length, label: t("bandSets") }]} />
      <EncTabs active="panoplies" />
      <form action="/dofus/encyclopedie/panoplies" role="search" className="flex max-w-xl gap-2">
        <input name="q" defaultValue={q} placeholder={t("searchSet")} aria-label={t("searchSet")} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-4" />
        <button className="btn-press h-11 shrink-0 bg-brand px-5 font-bold text-on-brand">{t("search")}</button>
      </form>
      <p className="text-sm text-muted-foreground">{t("results", { n: list.length })}</p>
      <PhoneList key={q} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" items={list.slice(0, 120).map((s) => ({ id: s.i, node: (
            <Link href={`/dofus/encyclopedie/panoplies/${s.i}`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 hover:border-brand/60">
              <span className="truncate font-medium">{itemName(s, lang === "en" ? "en" : "fr")}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {t("lvl", { n: s.l })} · {t("pieces", { n: CATALOG.piecesOf.get(s.i)?.length ?? 0 })}
              </span>
            </Link>
        ) }))} />
      {list.length > 120 && <p className="text-xs text-muted-foreground">{t("refine", { n: list.length })}</p>}
      <DofusSources />
    </div>
  );
}
