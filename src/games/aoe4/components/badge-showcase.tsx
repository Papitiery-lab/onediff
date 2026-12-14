import { setAnalysisLang } from "@/i18n/analysis-lang";
import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { stepLabel } from "@/core/gamification/tiers";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { loadHabitGames, loadMetaGames, loadStartTimes, loadStyleProgress } from "@/games/aoe4/gamification/load";
import { loadMasteries } from "@/games/aoe4/gamification/load";
import { HABITS } from "@/games/aoe4/gamification/habits";
import { readHabits } from "@/core/gamification/habits";
import { ladderPeak, AOE4_LADDERS } from "@/games/aoe4/gamification/leagues";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { parseStep } from "@/core/gamification/leagues";
import { masteryName } from "@/games/aoe4/gamification/mastery";
import { metaBadges } from "@/games/aoe4/gamification/meta";
import { pillarBadge } from "@/games/aoe4/gamification/moment";
import { rhythmBadges } from "@/games/aoe4/gamification/rhythm";
import { pickShowcase, RARITY, tierScore, type ShowcaseItem } from "@/games/aoe4/gamification/showcase";
import { mainCiv, STYLE_LADDER, styleBadges } from "@/games/aoe4/gamification/styles";
import { Link } from "@/i18n/navigation";
import { BadgeEmblem } from "./badge-emblem";
import { MasteryBadge } from "./mastery-badge";

/**
 * Showcase at the top of the profile (Martin, 05/12): the player's best badges in one row,
 * the highest tiers and the rarest first, with a link down to the whole collection.
 */
export async function BadgeShowcase({ profileIds, own = false, href = "#badges" }: { profileIds: number[]; own?: boolean; href?: string }) {
  const locale = await getLocale();
  const [t, tg, th, mastered, style, rhythm, metaLoad, players, habitLoad] = await Promise.all([
    getTranslations("Aoe4MyAccounts"),
    getTranslations("Aoe4Gamification"),
    getTranslations("Aoe4Habits"),
    loadMasteries(profileIds, 2500),
    loadStyleProgress(profileIds, own, locale),
    loadStartTimes(profileIds),
    loadMetaGames(profileIds),
    Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null))),
    loadHabitGames(profileIds),
  ]);
  await io();
  const lang = locale === "en" ? "en" : "fr";
  setAnalysisLang(lang);

  const items: ShowcaseItem[] = [];
  for (const m of mastered?.list ?? [])
    items.push({ id: `m:${m.civilization}`, glyph: null, tier: m.tier?.key ?? null, level: m.level, name: civLabel(m.civilization, lang), step: masteryName(m, lang), score: tierScore(m) - 1 });
  for (const s of style.styles)
    items.push({ id: s.key, glyph: s.key, tier: s.tier?.key ?? null, level: s.level, name: s.name, step: s.tier ? stepLabel(STYLE_LADDER, s.tier.key, s.level, lang) : null, score: tierScore(s) });
  const main = mainCiv(style.recent);
  const untiered = [
    ...styleBadges(style.recent)
      .filter((b) => b.key === "one_trick")
      .map((b) => ({ ...b, name: main ? `One Trick ${civLabel(main, lang)}` : b.name })),
    ...rhythmBadges(rhythm.times, new Date()),
    ...(metaLoad.meta.size ? metaBadges(metaLoad.games, metaLoad.meta).map((b) => ({ key: b.key, earned: b.earned, name: tg(`meta.${b.key}.name`) })) : []),
    pillarBadge(players.flatMap((p) => (p ? [p.modes.rm_team, p.modes.rm_solo] : []))),
  ];
  for (const b of untiered)
    if (b.earned) items.push({ id: b.key, glyph: b.key, tier: null, level: 1, name: b.name, step: null, score: RARITY[b.key] ?? 10 });

  // Best leagues and habit levels: the same tiers as the badges, so they compete on the same scale.
  for (const ladder of AOE4_LADDERS) {
    const step = ladderPeak(players, ladder);
    const p = step ? parseStep(step) : null;
    if (step && p) items.push({ id: `league:${ladder}`, glyph: "league", tier: p.tier, level: p.tier === "conqueror" ? p.n : 1, name: th(`ladder.${ladder}`), step: rankLevelLabel(step.replace("-", "_"), lang), score: tierScore({ tier: { key: p.tier }, level: p.tier === "conqueror" ? p.n : 1 }) + 1 });
  }
  for (const h of readHabits(HABITS, habitLoad.games))
    if (h.tier) items.push({ id: `habit:${h.key}`, glyph: h.key, tier: h.tier, level: 1, name: th(`habit.${h.key}.name`), step: th(`tier.${h.tier}`), score: tierScore({ tier: { key: h.tier }, level: 1 }) - 2 });

  const shown = pickShowcase(items);
  return (
    <section aria-label={t(own ? "showcase" : "showcaseOther")} className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{t(own ? "showcase" : "showcaseOther")}</h2>
        {href.startsWith("#") ? (
          <a href={href} className="text-sm text-brand-text hover:underline">
            {t(own ? "allBadges" : "allBadgesOther")}
          </a>
        ) : (
          <Link href={href} className="text-sm text-brand-text hover:underline">
            {t(own ? "allBadges" : "allBadgesOther")}
          </Link>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("showcaseEmpty")}</p>
      ) : (
        <ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
          {shown.map((b, i) => (
            <li
              key={b.id}
              style={{ animationDelay: `${i * 80}ms` }}
              className="flex w-28 shrink-0 snap-start flex-col items-center gap-1.5 rounded-xl border bg-card px-2 py-3 text-center animate-in fade-in zoom-in-75 fill-mode-both duration-500"
            >
              {b.glyph ? (
                <BadgeEmblem glyph={b.glyph} tier={b.tier} level={b.level} earned size={56} title={b.step ? `${b.name} ${b.step}` : b.name} />
              ) : (
                <MasteryBadge tier={b.tier} level={b.level} size={44} title={`${b.name} ${b.step ?? ""}`} />
              )}
              <span className="line-clamp-2 text-xs leading-tight font-medium">{b.name}</span>
              {b.step && <span className="text-xs text-muted-foreground">{b.step}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
