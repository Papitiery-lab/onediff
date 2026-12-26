import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { Link } from "@/i18n/navigation";
import { CATALOG } from "@/games/dofus/catalog";
import { className } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { EncTabs } from "@/games/dofus/components/enc";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/encyclopedie/classes", t("encClasses"), t("classesSeo"));
}

export default async function ClassesPage() {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const l = lang === "en" ? "en" : "fr";
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("encClasses")} text={t("encBand")} stats={[{ value: CATALOG.classes.length, label: t("bandClasses") }]} />
      <EncTabs active="classes" />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {CATALOG.classes.map((c) => (
          <li key={c.s}>
            <Link href={`/dofus/encyclopedie/classes/${c.s}`} className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center hover:border-brand/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt="" width={56} height={56} loading="lazy" className="size-14 object-contain" />
              <span className="font-semibold">{className(c, l)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <DofusSources />
    </div>
  );
}
