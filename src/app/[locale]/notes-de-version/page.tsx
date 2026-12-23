import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { NOTES } from "@/core/release-notes/notes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ReleaseNotes");
  return seoMetadata({ path: "/notes-de-version", locale: await getLocale(), title: t("title"), description: t("intro").slice(0, 155) });
}

/** Release notes: one card per important merge, written for players (data in src/core/release-notes/notes.ts). */
export default async function Page({ params }: PageProps<"/[locale]/notes-de-version">) {
  const { locale } = await params;
  const lang = locale === "en" ? "en" : "fr";
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  return (
    <article className="mx-auto max-w-2xl space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">
          {(await getTranslations("ReleaseNotes"))("title")}
        </h1>
        <p className="text-lg text-muted-foreground">{(await getTranslations("ReleaseNotes"))("intro")}</p>
      </header>
      {NOTES.map((n) => (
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
    </article>
  );
}
