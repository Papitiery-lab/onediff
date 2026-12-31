import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CLASS_SPECS, CLASSES, classFromSlug, classLabel, classSlug, specHref, specLabel } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";

export const generateStaticParams = () => CLASSES.map((c) => ({ slug: classSlug(c) }));

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/classe/[slug]">) {
  const cls = classFromSlug((await params).slug);
  const lang = await getLocale();
  return { title: cls ? `${classLabel(cls, lang)} - WoW` : "WoW" };
}

export default async function ClassPage({ params }: PageProps<"/[locale]/wow/classe/[slug]">) {
  const cls = classFromSlug((await params).slug);
  if (!cls) notFound();
  const t = await getTranslations("Wow");
  const lang = await getLocale();
  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Suspense fallback={null}><ClassIcon cls={cls} size={56} /></Suspense>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{classLabel(cls, lang)}</h1>
          <p className="text-muted-foreground">{t("classPick")}</p>
        </div>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CLASS_SPECS[cls].map((spec) => (
          <li key={spec}>
            <Link href={specHref(cls, spec)} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-info/60">
              <Suspense fallback={null}><ClassIcon cls={cls} spec={spec} size={44} /></Suspense>
              <span className="text-lg font-semibold">{specLabel(spec, lang)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
