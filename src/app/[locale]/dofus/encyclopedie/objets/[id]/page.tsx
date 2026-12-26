import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATALOG } from "@/games/dofus/catalog";
import { effectLine, itemName, typeLabel } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { itemIcon } from "@/games/dofus/model";
import { dofusSeo } from "@/games/dofus/seo";

type Lang = "fr" | "en";

// A small sample is prerendered; the other pages render on first visit.
export const generateStaticParams = () => CATALOG.items.slice(0, 20).map((i) => ({ id: String(i.i) }));

export async function generateMetadata({ params }: PageProps<"/[locale]/dofus/encyclopedie/objets/[id]">) {
  const { id } = await params;
  const item = CATALOG.itemById.get(Number(id));
  const [t, locale] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  if (!item) return {};
  return dofusSeo(`/dofus/encyclopedie/objets/${id}`, itemName(item, locale === "en" ? "en" : "fr"), t("itemSeo", { name: itemName(item, locale === "en" ? "en" : "fr") }));
}

export default async function ItemPage({ params }: PageProps<"/[locale]/dofus/encyclopedie/objets/[id]">) {
  const { id } = await params;
  const item = CATALOG.itemById.get(Number(id));
  if (!item) notFound();
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale() as Promise<Lang>]);
  const set = item.s ? CATALOG.setById.get(item.s) : undefined;
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={itemIcon(item.ic)} alt="" width={64} height={64} className="size-16 rounded-xl bg-muted object-contain" />
        <div className="min-w-0">
          <p className="text-sm">
            <Link href="/dofus/encyclopedie" className="text-muted-foreground hover:text-foreground">
              {t("encTitle")}
            </Link>
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{itemName(item, lang)}</h1>
          <p className="text-sm text-muted-foreground">
            {typeLabel(CATALOG.meta, item.t, lang)} · {t("lvl", { n: item.l })}
          </p>
        </div>
      </header>
      <section className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold">{t("effects")}</h2>
        <ul className="space-y-1 text-sm">
          {item.f.map((e, i) => (
            <li key={i}>{effectLine(CATALOG.meta, e, lang)}</li>
          ))}
        </ul>
        {item.w && (
          <p className="pt-2 text-sm text-muted-foreground">{t("weaponLine", { ap: item.w.ap, min: item.w.r[0], max: item.w.r[1], crit: item.w.c })}</p>
        )}
      </section>
      {set && (
        <p className="text-sm">
          {t("partOfSet")}{" "}
          <Link href={`/dofus/encyclopedie/panoplies/${set.i}`} className="font-semibold underline-offset-2 hover:underline">
            {itemName(set, lang)}
          </Link>
        </p>
      )}
      <Link href={`/dofus/constructeur?add=${item.i}`} className="btn-press inline-flex h-11 items-center bg-brand px-5 font-bold text-on-brand">
        {t("addToBuild")}
      </Link>
      <DofusSources />
    </div>
  );
}
