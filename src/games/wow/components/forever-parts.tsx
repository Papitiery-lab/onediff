import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { hasForeverKey } from "@/games/wow/forever-data";

/** Blizzard locale for the visitor's language. */
export async function foreverLocale(): Promise<string> {
  return ((await getLocale()) as Lang) === "fr" ? "fr_FR" : "en_GB";
}

/** Empty states shared by the Forever guide pages: no key, or Blizzard unreachable. */
export async function ForeverNotice({ down }: { down?: boolean }) {
  const t = await getTranslations("Wow");
  return <EmptyState>{down || hasForeverKey() ? t("fgDown") : t("fgNoKey")}</EmptyState>;
}

export async function ForeverSource() {
  const t = await getTranslations("Wow");
  return <p className="text-xs text-muted-foreground">{t("fgSource")}</p>;
}
