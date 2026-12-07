import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { hasRiotKey } from "@/games/lol/riot/client";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("playersTitle") };
}

export default async function Page() {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("playersTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("playersIntro")}</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-3">
        {(["players1", "players2", "players3"] as const).map((k) => (
          <li key={k} className="rounded-xl border border-border bg-card p-4 text-sm">
            {t(k)}
          </li>
        ))}
      </ul>
      {!hasRiotKey() && <EmptyState>{t("waitingKey")}</EmptyState>}
    </section>
  );
}
