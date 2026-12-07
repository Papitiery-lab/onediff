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

/** "sam. 5 déc." in French, "Sat 5 Dec" in English, in Paris time. */
export const gameDay = (iso: string | number | Date, lang: Lang) =>
  new Date(iso).toLocaleDateString(intlLocale(lang), { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" });

/** "21:14", Paris time, the same in both languages. */
export const gameHour = (iso: string | number | Date, lang: Lang) =>
  new Date(iso).toLocaleTimeString(intlLocale(lang), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Paris" });

/** Game length as a clock: 1608 → "26:48", 3787 → "1:03:07". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** A short text in both languages, for small labels that sit in the code. */
export const pick = (lang: string, fr: string, en: string) => (lang === "en" ? en : fr);
