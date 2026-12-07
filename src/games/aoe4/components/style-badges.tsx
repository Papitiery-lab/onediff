import { pick } from "@/i18n/format";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { stepLabel } from "@/core/gamification/tiers";
import { loadStyleProgress } from "@/games/aoe4/gamification/load";
import { mainCiv, styleBadges, STYLE_LADDER, STYLE_WINDOW, type TieredStyle } from "@/games/aoe4/gamification/styles";
import { BadgeEmblem } from "./badge-emblem";
import { BadgeGrid } from "./badge-grid";
import { getTranslations, getLocale } from "next-intl/server";
import { useLocale, useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";

const plural = (n: number, word: string, lang = "fr") => lang === "en" ? `${n} ${word.replace(/^partie dans ce style/, n > 1 ? "games in this style" : "game in this style").replace(/^partie/, n > 1 ? "games" : "game")}` : `${n} ${word.replace(/^partie/, n > 1 ? "parties" : "partie")}`;

function TieredCard({ b }: { b: TieredStyle }) {
  const t = useTranslations("Aoe4StyleBadges");
  const lang = useLocale();
  const step = b.tier ? stepLabel(STYLE_LADDER, b.tier.key, b.level) : null;
  const next = stepLabel(STYLE_LADDER, b.next.key, b.next.level);
  const pct = Math.round((100 * (b.count - b.from)) / Math.max(1, b.to - b.from));
  return (
    <li className={`flex items-center gap-3 rounded-xl border p-3 ${b.tier ? "bg-card" : "bg-card/60"}`}>
      <BadgeEmblem glyph={b.key} tier={b.tier?.key ?? null} level={b.level} size={52} title={step ? `${b.name} ${step}` : b.name} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="flex items-center justify-between gap-2">
          <span className={`truncate font-medium ${b.tier ? "" : "text-muted-foreground"}`}>{b.name}</span>
          {b.active && <span className="shrink-0 rounded-md bg-info/15 px-1.5 py-0.5 text-[11px] text-info-text">{t("rightNow")}</span>}
        </p>
        <p className="flex justify-between gap-2 text-sm">
          <span className={step ? "font-medium" : "text-muted-foreground"}>{step ?? pick(lang, "En route", "On the way")}</span>
          <span className="tabular-nums text-muted-foreground">{plural(b.count, "partie", lang)}</span>
        </p>
        <div className="h-2 w-full overflow-hidden bg-muted" role="progressbar" aria-valuenow={b.count} aria-valuemin={b.from} aria-valuemax={b.to}>
          <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs text-muted-foreground">
          {next} {pick(lang, "à", "at")} {b.to} {t("still")}{" "}{plural(b.to - b.count, b.key === "cav" || b.key === "cow" ? "partie" : "partie dans ce style", lang)}
        </p>
      </div>
    </li>
  );
}

/** Style badges with tiers (Bronze → Conquérant, kept once reached), then One Trick, the style of the moment. */
export async function StyleBadges({ profileIds, own = false }: { profileIds: number[]; own?: boolean }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4StyleBadges");
  const { recent, styles } = await loadStyleProgress(profileIds, own, lang);
  if (recent.length === 0 && styles.every((s) => s.count === 0))
    return <p className="text-sm text-muted-foreground">{t("yourNextGamesWillShape")}</p>;
  const main = mainCiv(recent);
  setAnalysisLang(lang);
  const oneTrick = styleBadges(recent)
    .filter((b) => b.key === "one_trick")
    .map((b) => (main ? { ...b, name: `One Trick ${civLabel(main, lang)}` } : b));
  const sorted = [...styles].sort((a, b) => b.count - a.count);
  const reached = styles.filter((s) => s.tier).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {reached > 0 ? pick(lang, `${reached} badge${reached > 1 ? "s" : ""} de style gagné${reached > 1 ? "s" : ""}. `, `${reached} play style badge${reached > 1 ? "s" : ""} earned. `) : ""}
        {t("everyGameInYourStyle")}</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((b) => (
          <TieredCard key={b.key} b={b} />
        ))}
      </ul>
      <BadgeGrid badges={oneTrick} />
      <p className="text-xs text-muted-foreground">
        {t("tiersBronze10GamesSilver")}{" "}{STYLE_WINDOW} {t("lastGamesAndAreAdded")}</p>
    </div>
  );
}
