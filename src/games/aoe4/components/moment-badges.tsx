import { Landmark, TrendingUp } from "lucide-react";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { pillarBadge, progressBadge, type WeekProgress } from "@/games/aoe4/gamification/moment";
import { BadgeGrid } from "./badge-grid";

const ICONS = { progress: TrendingUp, pillar: Landmark };

/** Progrès (earned again each week) and Pilier (same league season after season). */
export async function MomentBadges({ profileIds, week }: { profileIds: number[]; week: WeekProgress }) {
  const players = await Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null)));
  const ladders = players.flatMap((p) => (p ? [p.modes.rm_team, p.modes.rm_solo] : []));
  return <BadgeGrid badges={[progressBadge(week), pillarBadge(ladders)]} icons={ICONS} />;
}
