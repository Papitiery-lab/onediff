import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATALOG } from "@/games/dofus/catalog";
import { className } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export const generateStaticParams = () => CATALOG.classes.map((c) => ({ slug: c.s }));

export async function generateMetadata({ params }: PageProps<"/[locale]/dofus/encyclopedie/classes/[slug]">) {
  const { slug } = await params;
  const c = CATALOG.classBySlug.get(slug);
  const [t, locale] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  if (!c) return {};
  const name = className(c, locale === "en" ? "en" : "fr");
  return dofusSeo(`/dofus/encyclopedie/classes/${slug}`, name, t("classSeo", { name }));
}

export default async function ClassPage({ params }: PageProps<"/[locale]/dofus/encyclopedie/classes/[slug]">) {
  const { slug } = await params;
  const c = CATALOG.classBySlug.get(slug);
  if (!c) notFound();
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const i = lang === "en" ? 1 : 0;
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.img} alt="" width={80} height={80} className="size-20 object-contain" />
        <div>
          <p className="text-sm">
            <Link href="/dofus/encyclopedie/classes" className="text-muted-foreground hover:text-foreground">
              {t("encClasses")}
            </Link>
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{className(c, lang === "en" ? "en" : "fr")}</h1>
        </div>
      </header>
      {c.d[i] && <p className="max-w-3xl leading-relaxed text-muted-foreground">{c.d[i]}</p>}
      {c.g[i] && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">{t("gameplay")}</h2>
          <p className="max-w-3xl leading-relaxed text-muted-foreground">{c.g[i]}</p>
        </section>
      )}
      <Link href={`/dofus/constructeur?classe=${c.s}`} className="btn-press inline-flex h-11 items-center bg-brand px-5 font-bold text-on-brand">
        {t("buildThisClass")}
      </Link>
      <DofusSources />
    </div>
  );
}
