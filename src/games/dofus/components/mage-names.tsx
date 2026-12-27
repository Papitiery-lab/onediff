"use client";

import { useLocale, useTranslations } from "next-intl";
import { applyRune, dracoKind, runeId, TRANSCEND, type Draco, type Forged, type Rune } from "../mage";
import { PERCENT_KEYS, STAT_BY_ID, type Item } from "../model";

const EL = { str: "elEarth", int: "elFire", cha: "elWater", agi: "elAir", neutral: "elNeutral", earth: "elEarth", fire: "elFire", water: "elWater", air: "elAir" } as const;

/** The words for magecraft: one line of an item, a dracorune, a rune on an item. */
export function useMageNames() {
  const t = useTranslations("Dofus");
  const colon = useLocale() === "en" ? ": " : " : ";
  const amount = (id: number, n: number) => `${n > 0 ? "+" : ""}${n}${PERCENT_KEYS.has(STAT_BY_ID[id]) ? " %" : ""} ${t(`stat.${STAT_BY_ID[id]}` as "stat.ap")}`;
  const dracoName = (d: Draco) => {
    const kind = t(`draco.${dracoKind(d)}` as "draco.str");
    if (d === "ebony") return `${kind}${colon}${t("dracoEbony")}`;
    const [a, b] = d.replace("ivory:", "").split(">") as [keyof typeof EL, keyof typeof EL];
    return `${kind}${colon}${t("dracoGoes", { from: t(EL[a]), to: t(EL[b]) })}`;
  };
  const runeName = (item: Item, r: Rune) => {
    const id = runeId(r);
    return r[0] === "t" ? amount(id, TRANSCEND[id]) : t("overTo", { line: amount(id, applyRune(item.f, r).find((x) => x[0] === id)?.[2] ?? 0) });
  };
  const forgedName = (x: Forged) => `${t("forgedIn", { el: t(EL[x.to]) })}${x.rate < 100 ? ` (${x.rate} %)` : ""}`;
  return { amount, dracoName, forgedName, runeName };
}
