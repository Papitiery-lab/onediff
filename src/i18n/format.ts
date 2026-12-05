/** Site languages, and how to format numbers and dates in each. */
export type Lang = "fr" | "en";

export const intlLocale = (lang: Lang) => (lang === "en" ? "en-GB" : "fr-FR");

/** 54.9 → "54,9 %" in French, "54.9%" in English. */
export function pct(n: number, lang: Lang, digits = 1): string {
  const v = n.toLocaleString(intlLocale(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return lang === "en" ? `${v}%` : `${v} %`;
}

/** Plain number with the language's separators. */
export const num = (n: number, lang: Lang, digits = 0) =>
  n.toLocaleString(intlLocale(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** "05/12" (day/month) in Paris time, the same in both languages. */
export const shortDate = (iso: string | number | Date, lang: Lang) =>
  new Date(iso).toLocaleDateString(intlLocale(lang), { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" });

/** Short count: 28 742 → "28,7 k" in French, "28.7K" in English. */
export const compact = (n: number, lang: Lang) =>
  n.toLocaleString(intlLocale(lang), { notation: "compact", maximumFractionDigits: 1 });
