import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { CONTACT_EMAIL } from "@/core/contact";

/** Last change to this policy: shown on the page and required by the app stores. */
const UPDATED = "2026-12-29";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Privacy");
  return { title: t("title"), description: t("intro") };
}

const SECTIONS = ["account", "noAccount", "where", "gameData", "cookies", "rights", "publisher"] as const;

const mail = (chunks: ReactNode) => (
  <a className="font-medium underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>
    {chunks}
  </a>
);
const strong = (chunks: ReactNode) => <strong className="font-semibold text-foreground">{chunks}</strong>;

/** Privacy policy: what 1DIFF keeps, where, and how to have it deleted (asked by the Microsoft, Google and Apple stores). */
export default async function Page({ params }: PageProps<"/[locale]/confidentialite">) {
  const { locale } = await params;
  const t = await getTranslations("Privacy");
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(UPDATED));
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("intro")}</p>
        <p className="text-sm text-muted-foreground">{t("updated", { date })}</p>
      </header>
      {SECTIONS.map((s) => (
        <section key={s} className="space-y-2">
          <h2 className="text-xl font-semibold">{t(`${s}.title`)}</h2>
          <div className="space-y-2 leading-relaxed text-muted-foreground">
            {t.rich(`${s}.body`, { mail, strong, email: CONTACT_EMAIL, p: (c) => <p>{c}</p> })}
          </div>
        </section>
      ))}
    </article>
  );
}
