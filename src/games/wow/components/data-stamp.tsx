import { getLocale, getTranslations } from "next-intl/server";
import { seasonLabel } from "@/games/wow/season-label";

/** "Saison X · données du 23/12": the season a page speaks about and the day its data was read, so freshness can be seen. */
export async function DataStamp({ season, at, className = "" }: { season: string; at: number | null | undefined; className?: string }) {
  const [t, locale] = await Promise.all([getTranslations("Wow"), getLocale()]);
  season = seasonLabel(season, locale);
  if (!at || !Number.isFinite(at)) return season ? <p className={`text-xs text-muted-foreground ${className}`}>{season}</p> : null;
  const date = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { day: "2-digit", month: locale === "en" ? "short" : "2-digit", timeZone: "Europe/Paris" }).format(new Date(at));
  return <p className={`text-xs text-muted-foreground ${className}`}>{season ? t("stamp", { season, date }) : t("stampDate", { date })}</p>;
}
