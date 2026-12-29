import { getTranslations } from "next-intl/server";
import { Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";

/** What a page (or a part of one) says while its game data is replaced: it comes back, and here is what works today. */
export async function NewData({ what }: { what: "poutch" | "craft" | "spells" }) {
  const t = await getTranslations("Dofus");
  return (
    <section className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg leading-tight font-bold">
        <Sparkles className="size-5 shrink-0 text-info-text" aria-hidden />
        {t(`newData_${what}`)}
      </h2>
      <p className="leading-relaxed text-muted-foreground">{t("newDataText")}</p>
      {what !== "spells" && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/dofus/la-forge" className="btn-press inline-flex h-12 items-center justify-center bg-brand px-6 font-bold text-on-brand">{t("startBuilder")}</Link>
          <Link href="/dofus/suivi" className="inline-flex h-12 items-center justify-center rounded-lg border border-border px-6 font-semibold hover:border-info/60">{t("startTracker")}</Link>
        </div>
      )}
    </section>
  );
}
