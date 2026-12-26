import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";

/** Shown by the proxy (src/proxy.ts) in place of a WoW character, guild or auction page for a visitor without an account; the menu of the game stays. Not indexed. */
export async function generateMetadata() {
  return { title: (await getTranslations("WowGate"))("title"), robots: { index: false, follow: false } };
}

export default async function WowGatePage({ params }: PageProps<"/[locale]/wow/connexion-requise">) {
  const { locale } = await params;
  if (hasLocale(routing.locales, locale)) setRequestLocale(locale);
  const t = await getTranslations("WowGate");
  return (
    <section className="max-w-xl space-y-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("text")}</p>
      <Link href="/compte" className="btn-press inline-flex h-12 items-center rounded-lg bg-brand px-6 font-bold text-on-brand">
        {t("cta")}
      </Link>
    </section>
  );
}
