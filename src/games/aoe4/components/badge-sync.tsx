import { getLocale } from "next-intl/server";
import { pick } from "@/i18n/format";
import { io } from "next/cache";
import { currentUser } from "@/core/account/current";
import { syncBadges } from "@/core/gamification/store";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { loadHabitGames, loadMasteries, loadMetaGames, loadStartTimes, loadStyleProgress } from "@/games/aoe4/gamification/load";
import { HABITS } from "@/games/aoe4/gamification/habits";
import { readHabits } from "@/core/gamification/habits";
import { leagueSteps } from "@/games/aoe4/gamification/leagues";
import { metaBadges } from "@/games/aoe4/gamification/meta";
import { bestLeagueStreak, PILLAR_SEASONS, pillarBadge, progressBadge, type WeekProgress } from "@/games/aoe4/gamification/moment";
import { rhythmBadges } from "@/games/aoe4/gamification/rhythm";
import { aoe4Snapshot, changeGlyph, changeLabel, masteryTier } from "@/games/aoe4/gamification/snapshot";
import { mainCiv, styleBadges } from "@/games/aoe4/gamification/styles";
import { Celebration, type CelebrationItem } from "./celebration";

/**
 * Saves the signed-in player's badges in their 1DIFF account and celebrates what is new since the last visit.
 * Only for the player's own accounts (never a favourite or a profile opened by link). The loads are the
 * same cached calls as the sections of the page.
 */
/** One line on what a badge rewards, under its name in the celebration. */
function changeDetail(badge: string, lang: string): string {
  if (badge === "week:progress") return pick(lang, "Badge de la semaine : 2 objectifs de la semaine tenus, ou des points de classement gagnés sur au moins 3 parties.", "Badge of the week: 2 weekly goals met, or rating points gained over at least 3 games.");
  if (badge === "season:pillar") return pick(lang, "Badge de saison : la même ligue tenue plusieurs saisons de suite.", "Season badge: the same league held several seasons in a row.");
  if (badge.startsWith("mastery:")) return pick(lang, "Maîtrise de civilisation : un palier de parties jouées avec elle.", "Civilization mastery: a milestone of games played with it.");
  if (badge.startsWith("tier:") || badge.startsWith("style:")) return pick(lang, "Badge de style de jeu, d'après tes dernières parties.", "Play style badge, from your latest games.");
  if (badge.startsWith("rhythm:")) return pick(lang, "Badge de rythme, d'après les heures et les jours où tu joues.", "Rhythm badge, from the hours and days you play.");
  if (badge.startsWith("meta:")) return pick(lang, "Badge méta, d'après les civilisations que tu joues et affrontes.", "Meta badge, from the civilizations you play and face.");
  return pick(lang, "Nouveau badge de ta vitrine.", "New badge in your showcase.");
}

export async function BadgeSync({ profileIds, week, weekId }: { profileIds: number[]; week: WeekProgress; weekId: string }) {
  const me = await currentUser();
  if (!me || profileIds.length === 0) return null;
  const locale = await getLocale();
  const [mastered, style, rhythm, players, metaLoad, habitLoad] = await Promise.all([
    loadMasteries(profileIds),
    loadStyleProgress(profileIds, true),
    loadStartTimes(profileIds),
    Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null))),
    loadMetaGames(profileIds),
    loadHabitGames(profileIds),
  ]);
  await io();
  // Only what loaded in full is saved: a slow aoe4world must never take a badge away.
  const styleGames = style.complete ? style.recent : [];
  const playersOk = players.every((p) => p !== null);
  const ladders = players.flatMap((p) => (p ? [p.modes.rm_team, p.modes.rm_solo] : []));
  const streak = bestLeagueStreak(ladders);
  const snapshot = aoe4Snapshot({
    masteries: mastered?.list ?? [],
    styles: styleBadges(styleGames).filter(() => style.complete),
    tiered: style.complete ? style.styles : [],
    // Leagues and habit levels only go up (see the store), so what loaded is always safe to save.
    leagues: leagueSteps(players),
    habits: readHabits(HABITS, habitLoad.games),
    mainCiv: mainCiv(styleGames),
    meta: metaLoad.complete ? metaBadges(metaLoad.games, metaLoad.meta) : [],
    rhythm: rhythm.complete ? rhythmBadges(rhythm.times, new Date()) : [],
    moment: [progressBadge(week), ...(playersOk ? [pillarBadge(ladders)] : [])],
    weekId,
    pillarLeague: streak && streak.seasons >= PILLAR_SEASONS ? streak.league : null,
  });
  const result = await syncBadges(me.db, me.user.id, "aoe4", snapshot).catch(() => null);
  if (!result) return null;

  const items: CelebrationItem[] = result.first
    ? []
    : [
        ...result.gained.map((c) => ({ kind: "gained" as const, label: changeLabel(c), tier: masteryTier(c), glyph: changeGlyph(c), detail: changeDetail(c.badge, locale) })),
        ...result.lost.map((c) => ({ kind: "lost" as const, label: changeLabel(c), tier: null, glyph: changeGlyph(c) })),
      ];
  const held = [...snapshot.values()].filter((v) => v !== null).length;
  if (result.first && held > 0) items.push({ kind: "start", label: `${held} badges`, tier: null });
  return items.length ? <Celebration items={items} /> : null;
}
