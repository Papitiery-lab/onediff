import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("NotFound");
  return { title: t("title") };
}

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <section className="max-w-xl space-y-4 py-10">
      <p className="font-pixel text-5xl text-brand-text">404</p>
      <h1 className="text-3xl font-bold tracking-tight">{t("heading")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
        {t("back")}
      </Link>
    </section>
  );
}
