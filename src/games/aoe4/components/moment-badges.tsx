import { setAnalysisLang } from "@/i18n/analysis-lang";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { pillarBadge, progressBadge, type WeekProgress } from "@/games/aoe4/gamification/moment";
import { BadgeGrid } from "./badge-grid";
import { getLocale } from "next-intl/server";


/** Progrès (earned again each week) and Pilier (same league season after season). */
export async function MomentBadges({ profileIds, week }: { profileIds: number[]; week: WeekProgress }) {
  const players = await Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null)));
  const locale = await getLocale();
  setAnalysisLang(locale);
  const ladders = players.flatMap((p) => (p ? [p.modes.rm_team, p.modes.rm_solo] : []));
  return <BadgeGrid badges={[progressBadge(week), pillarBadge(ladders)]} />;
}
