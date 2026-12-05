import { io } from "next/cache";
import { currentUser } from "@/core/account/current";
import { syncBadges } from "@/core/gamification/store";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { loadMasteries, loadMetaGames, loadStartTimes, loadStyleProgress } from "@/games/aoe4/gamification/load";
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
export async function BadgeSync({ profileIds, week, weekId }: { profileIds: number[]; week: WeekProgress; weekId: string }) {
  const me = await currentUser();
  if (!me || profileIds.length === 0) return null;
  const [mastered, style, rhythm, players, metaLoad] = await Promise.all([
    loadMasteries(profileIds),
    loadStyleProgress(profileIds, true),
    loadStartTimes(profileIds),
    Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null))),
    loadMetaGames(profileIds),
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
        ...result.gained.map((c) => ({ kind: "gained" as const, label: changeLabel(c), tier: masteryTier(c), glyph: changeGlyph(c) })),
        ...result.lost.map((c) => ({ kind: "lost" as const, label: changeLabel(c), tier: null, glyph: changeGlyph(c) })),
      ];
  const held = [...snapshot.values()].filter((v) => v !== null).length;
  if (result.first && held > 0) items.push({ kind: "start", label: `${held} badges`, tier: null });
  return items.length ? <Celebration items={items} /> : null;
}
