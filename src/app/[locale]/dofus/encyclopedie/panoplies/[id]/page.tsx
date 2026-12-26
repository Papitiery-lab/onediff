import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATALOG } from "@/games/dofus/catalog";
import { effectLine, itemName } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { ItemRow } from "@/games/dofus/components/enc";
import { dofusSeo } from "@/games/dofus/seo";

// A small sample is prerendered; the other pages render on first visit.
export const generateStaticParams = () => CATALOG.sets.slice(0, 20).map((s) => ({ id: String(s.i) }));

export async function generateMetadata({ params }: PageProps<"/[locale]/dofus/encyclopedie/panoplies/[id]">) {
  const { id } = await params;
  const set = CATALOG.setById.get(Number(id));
  const [t, locale] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  if (!set) return {};
  const name = itemName(set, locale === "en" ? "en" : "fr");
  return dofusSeo(`/dofus/encyclopedie/panoplies/${id}`, name, t("setSeo", { name }));
}

export default async function SetPage({ params }: PageProps<"/[locale]/dofus/encyclopedie/panoplies/[id]">) {
  const { id } = await params;
  const set = CATALOG.setById.get(Number(id));
  if (!set) notFound();
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const l = lang === "en" ? "en" : "fr";
  const pieces = CATALOG.piecesOf.get(set.i) ?? [];
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm">
          <Link href="/dofus/encyclopedie/panoplies" className="text-muted-foreground hover:text-foreground">
            {t("encSets")}
          </Link>
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{itemName(set, l)}</h1>
        <p className="text-sm text-muted-foreground">
          {t("lvl", { n: set.l })} · {t("pieces", { n: pieces.length })}
        </p>
      </header>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">{t("setPieces")}</h2>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {pieces.map((p) => (
            <ItemRow key={p.i} item={p} />
          ))}
        </ul>
      </section>
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold">{t("setBonuses")}</h2>
        {Object.entries(set.b)
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([n, list]) => (
            <div key={n}>
              <h3 className="text-sm font-semibold">{t("pieces", { n: Number(n) })}</h3>
              <ul className="text-sm text-muted-foreground">
                {list.map((e, i) => (
                  <li key={i}>{effectLine(CATALOG.meta, e, l)}</li>
                ))}
              </ul>
            </div>
          ))}
      </section>
      <DofusSources />
    </div>
  );
}
