import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageBand } from "@/components/common/page-band";
import { FilterLinks } from "@/components/common/filter-links";
import { CATALOG } from "@/games/dofus/catalog";
import { DofusSources } from "@/games/dofus/components/sources";
import { EncTabs, ItemRow } from "@/games/dofus/components/enc";
import { PhoneList } from "@/games/dofus/components/phone-list";
import { fold, type Slot } from "@/games/dofus/model";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/encyclopedie", t("encTitle"), t("encSeo"));
}

const SLOTS: Slot[] = ["amulet", "ring", "belt", "boots", "hat", "cloak", "shield", "weapon", "pet", "mount", "dofus", "trophy", "prysma"];
const PAGE = 48;

type Sp = Promise<Record<string, string | string[] | undefined>>;

export default function EncyclopediaPage({ searchParams }: PageProps<"/[locale]/dofus/encyclopedie">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}>
      <Content searchParams={searchParams as Sp} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: Sp }) {
  const [t, sp] = await Promise.all([getTranslations("Dofus"), searchParams]);
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  const q = one(sp.q).slice(0, 60);
  const slot = SLOTS.find((s) => s === one(sp.slot));
  const min = Math.min(200, Math.max(0, Number(one(sp.min)) || 0));
  const page = Math.max(1, Number(one(sp.p)) || 1);
  const needle = fold(q);
  const list = CATALOG.items.filter((i) => (!slot || i.k === slot) && i.l >= min && (!needle || fold(i.n).includes(needle) || fold(i.e).includes(needle)));
  const shown = list.slice((page - 1) * PAGE, page * PAGE);
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const all = { q: q || undefined, slot, min: min ? String(min) : undefined, ...over };
    for (const [k, v] of Object.entries(all)) if (v) p.set(k, v);
    const s = p.toString();
    return `/dofus/encyclopedie${s ? `?${s}` : ""}`;
  };
  return (
    <div className="space-y-6">
      <PageBand
        tone="dofus"
        title={t("encTitle")}
        text={t("encBand")}
        stats={[
          { value: CATALOG.items.length, label: t("bandItems") },
          { value: CATALOG.sets.length, label: t("bandSets") },
          { value: CATALOG.classes.length, label: t("bandClasses") },
        ]}
      />
      <EncTabs active="objets" />
      <form action="/dofus/encyclopedie" role="search" className="flex max-w-xl gap-2">
        {slot && <input type="hidden" name="slot" value={slot} />}
        {min > 0 && <input type="hidden" name="min" value={min} />}
        <input name="q" defaultValue={q} placeholder={t("searchItem")} aria-label={t("searchItem")} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-4" />
        <button className="btn-press h-11 shrink-0 bg-brand px-5 font-bold text-on-brand">{t("search")}</button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <FilterLinks
          label={t("slotFilter")}
          menu
          current={slot ?? ""}
          items={[{ value: "", label: t("allSlots"), href: href({ slot: undefined, p: undefined }) }, ...SLOTS.map((s) => ({ value: s, label: t(`slotKinds.${s}` as "slotKinds.amulet"), href: href({ slot: s, p: undefined }) }))]}
        />
        <FilterLinks
          label={t("levelFilter")}
          menu
          current={String(min)}
          items={[0, 100, 150, 190, 200].map((m) => ({ value: String(m), label: m ? t("levelFrom", { n: m }) : t("allLevels"), href: href({ min: m ? String(m) : undefined, p: undefined }) }))}
        />
      </div>
      <p className="text-sm text-muted-foreground">{t("encCount", { n: list.length })}</p>
      {shown.length ? (
        <PhoneList key={href({ p: String(page) })} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" items={shown.map((i) => ({ id: i.i, node: <ItemRow item={i} /> }))} />
      ) : (
        <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("noItem")}</p>
      )}
      <div className="flex gap-3">
        {page > 1 && (
          <Link href={href({ p: String(page - 1) })} className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm hover:bg-muted">
            {t("prev")}
          </Link>
        )}
        {page * PAGE < list.length && (
          <Link href={href({ p: String(page + 1) })} className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm hover:bg-muted">
            {t("next")}
          </Link>
        )}
      </div>
      <DofusSources />
    </div>
  );
}
