import { getTranslations } from "next-intl/server";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CIV_ALIASES, THEME_LABEL, UNIT_FAMILIES, unitFamilyIcon } from "./tags";
import { THEMES } from "./index";
import type { TipLabels } from "@/games/aoe4/components/tips-browser";

/** Every label the tips browser shows, in the visitor's language. */
export async function tipLabels(lang: "fr" | "en"): Promise<TipLabels> {
  const t = await getTranslations("Aoe4Tips");
  return {
    modes: { age: t("byAge"), unit: t("byUnit"), vs: t("byOpponent"), theme: t("byTheme") },
    ages: { "1": t("age1"), "2": t("age2"), "3": t("age3"), "4": t("age4") },
    anyAge: t("anyAge"),
    units: Object.fromEntries(Object.entries(UNIT_FAMILIES).map(([k, v]) => [k, v[lang]])),
    unitIcons: Object.fromEntries(Object.keys(UNIT_FAMILIES).map((k) => [k, unitFamilyIcon(k)])),
    otherUnits: t("otherUnits"),
    themes: Object.fromEntries(THEMES.map((k) => [k, THEME_LABEL[k][lang]])),
    otherThemes: t("otherThemes"),
    civs: Object.fromEntries(Object.keys(CIV_ALIASES).map((c) => [c, t("against", { civ: civLabel(c, lang) })])),
    civNames: Object.fromEntries(Object.keys(CIV_ALIASES).map((c) => [c, civLabel(c, lang)])),
    anyCiv: t("anyCiv"),
    readMore: t("readMore"),
    all: t("all"),
    more: t.raw("more") as string,
    less: t("less"),
    video: t("video"),
    groupedBy: t("groupedBy"),
  };
}
