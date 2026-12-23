import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { NOTES } from "@/core/release-notes/notes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ReleaseNotes");
  return seoMetadata({ path: "/notes-de-version", locale: await getLocale(), title: t("title"), description: t("intro").slice(0, 155) });
}

import { Suspense } from "react";

function List({ shown, locale }: { shown: number; locale: string }) {
  const lang = locale === "en" ? "en" : "fr";
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  return (
    <>
      {NOTES.slice(0, shown).map((n) => (
        <section key={n.date} className="space-y-4" aria-labelledby={`n-${n.date}`}>
          <div className="space-y-1">
            <time dateTime={n.date} className="text-sm font-medium text-muted-foreground">
              {fmt.format(new Date(n.date))}
            </time>
            <h2 id={`n-${n.date}`} className="text-2xl font-semibold">
              {n.title[lang]}
            </h2>
            <p className="leading-relaxed text-muted-foreground">{n.summary[lang]}</p>
          </div>
          {n.groups.map((g) => (
            <div key={g.title.fr} className="space-y-2">
              <h3 className="text-lg font-semibold">{g.title[lang]}</h3>
              <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-muted-foreground">
                {g.items.map((i) => (
                  <li key={i.fr}>{i[lang]}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
      {shown < NOTES.length && (
        <p className="text-center">
          <Link href={`/notes-de-version?n=${shown + 10}`} scroll={false} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-semibold hover:border-info">
            {lang === "en" ? "Show more" : "Voir plus"}
          </Link>
        </p>
      )}
    </>
  );
}

/** The 10 latest by default (searchParams are read inside Suspense so the page stays prerendered). */
async function Shown({ searchParams, locale }: { searchParams: Promise<Record<string, string | string[] | undefined>>; locale: string }) {
  const sp = await searchParams;
  const n = Math.floor(Number(typeof sp.n === "string" ? sp.n : 10)) || 10;
  return <List shown={Math.min(Math.max(n, 10), NOTES.length)} locale={locale} />;
}

/** Release notes: one card per important merge, written for players (data in src/core/release-notes/notes.ts). */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/notes-de-version">) {
  const [{ locale }, t] = await Promise.all([params, getTranslations("ReleaseNotes")]);
  return (
    <article className="mx-auto max-w-2xl space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<List shown={10} locale={locale} />}>
        <Shown searchParams={searchParams} locale={locale} />
      </Suspense>
    </article>
  );
}
