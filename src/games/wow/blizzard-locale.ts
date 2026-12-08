import { getLocale } from "next-intl/server";
import type { Lang } from "@/i18n/format";

/** Blizzard locale for the visitor's language. */
export async function blizzardLocale(): Promise<string> {
  return ((await getLocale()) as Lang) === "fr" ? "fr_FR" : "en_GB";
}
