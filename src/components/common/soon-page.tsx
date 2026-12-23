import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "./empty-state";

export type SoonPageKey =
  | "lolPlayers"
  | "tftMeta"
  | "tftPlayers"
  | "wowBuilds"
  | "wowLoot"
  | "wowPvp"
  | "wowPvpTier"
  | "wowPvpGuides"
  | "wowForeverMeta"
  | "wowForeverGuides";

/** A page that waits for a key or for data: same look as the "Bientôt" pages of the games to come. */
export async function SoonPage({ page, home, homeLabel }: { page: SoonPageKey; home: string; homeLabel: string }) {
  const t = await getTranslations("ComingSoon");
  return (
    <section className="space-y-5">
      <header className="space-y-2">
        <span className="inline-block rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-semibold text-brand">{t("badge")}</span>
        <h1 className="text-4xl font-semibold tracking-tight">{t(`pages.${page}`)}</h1>
        <p className="max-w-prose text-muted-foreground">{t(`texts.${page}`)}</p>
      </header>
      <EmptyState
        action={
          <Link href={home} className="rounded-lg border border-border px-3 py-1.5 text-sm hover:border-info/60">
            {t("back", { game: homeLabel })}
          </Link>
        }
      >
        {t("note")}
      </EmptyState>
    </section>
  );
}
