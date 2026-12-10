import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CONTACT_EMAIL } from "@/core/contact";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Thanks");
  // Reached from the Ko-fi thank-you message only: no need for search engines to list it.
  return { title: t("title"), description: t("lead"), robots: { index: false, follow: false } };
}

/** Landing page for donors: Ko-fi's thank-you message links here. No tracking, nothing to compute. */
export default async function Page(_props: PageProps<"/[locale]/merci">) {
  const t = await getTranslations("Thanks");
  return (
    <article className="mx-auto max-w-xl space-y-6 py-10 text-center">
      <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
      <p className="text-lg text-muted-foreground">{t("lead")}</p>
      <p className="leading-relaxed text-muted-foreground">{t("body")}</p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t("home")}
        </Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline underline-offset-2 hover:text-foreground">
          {CONTACT_EMAIL}
        </a>
      </div>
    </article>
  );
}
