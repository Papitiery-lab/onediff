import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { tipOfTheDay } from "../knowledge";

/** A coaching tip learned from creators' videos, the same all day. */
export async function DailyTip() {
  await connection();
  const [t, locale] = await Promise.all([getTranslations("LolKnowledge"), getLocale()]);
  const tip = tipOfTheDay(Math.floor(Date.now() / 86_400_000));
  return (
    <section className="space-y-1 rounded-xl border border-brand/30 bg-brand/5 p-4">
      <h2 className="text-sm font-semibold tracking-wide text-brand-text uppercase">{t("dailyTitle")}</h2>
      <p>{locale === "en" ? tip.en : tip.fr}</p>
    </section>
  );
}
