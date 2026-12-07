import { pick } from "@/i18n/format";
import { getTranslations, getLocale } from "next-intl/server";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { loadMasteries } from "@/games/aoe4/gamification/load";
import { masteryName, nextStepLine } from "@/games/aoe4/gamification/mastery";
import { flagSrc } from "./civ-flag";
import { MasteryBadge } from "./mastery-badge";
import type { Lang } from "@/i18n/format";

/** Civilization masteries of the player's own accounts: a medal per civ, kept forever, and the next step. */
export async function CivMasteries({ profileIds }: { profileIds: number[] }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4CivMasteries");
  const loaded = await loadMasteries(profileIds);
  if (!loaded)
    return (
      <p className="text-sm text-muted-foreground">{(await getTranslations("Aoe4Gamification"))("masteriesLoading")}</p>
    );
  const { list, unplayed } = loaded;
  if (list.length === 0) return <p className="text-sm text-muted-foreground">{t("yourFirstGameWillStart")}</p>;
  const reached = list.filter((m) => m.tier).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {reached > 0
          ? pick(lang, `${reached} maîtrise${reached > 1 ? "s" : ""} gagnée${reached > 1 ? "s" : ""} sur ${list.length} civilisations jouées. `, `${reached} mastery badge${reached > 1 ? "s" : ""} earned across ${list.length} civilizations played. `)
          : ""}
        {t("everyGameBringsYouCloser")}</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => {
          const name = masteryName(m);
          const pct = Math.round((100 * (m.count - m.from)) / Math.max(1, m.to - m.from));
          return (
            <li key={m.civilization} className="rounded-xl flex items-center gap-3 border bg-card p-3">
              <MasteryBadge tier={m.tier?.key ?? null} level={m.level} title={name ? `${pick(lang, "Maîtrise", "Mastery")} ${name}` : pick(lang, "Maîtrise à gagner", "Mastery to earn")} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={flagSrc(m.civilization)} alt="" width={104} height={56} loading="lazy" className="h-4 w-auto shrink-0" />
                  <p className="truncate font-medium">{civLabel(m.civilization, lang)}</p>
                </div>
                <p className="flex justify-between gap-2 text-sm">
                  <span className={name ? "font-medium" : "text-muted-foreground"}>{name ?? pick(lang, "En route", "On the way")}</span>
                  <span className="tabular-nums text-muted-foreground">{m.count} {t("game")}{m.count > 1 ? "s" : ""}</span>
                </p>
                <div
                  className="h-2 w-full overflow-hidden bg-muted"
                  role="progressbar"
                  aria-valuenow={m.count}
                  aria-valuemin={m.from}
                  aria-valuemax={m.to}
                  aria-label={nextStepLine(m)}
                >
                  <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">{nextStepLine(m)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {unplayed.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("toDiscover")}{" "}{unplayed.map((c) => civLabel(c, lang)).join(", ")}.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {t("tiersBronze10GamesSilver")}</p>
    </div>
  );
}
