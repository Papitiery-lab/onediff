import type { BadgeChange, BadgeSnapshot } from "@/core/gamification/store";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { stepLabel } from "@/core/gamification/tiers";
import { MASTERY_LADDER, type CivMastery } from "./mastery";
import type { MomentBadge } from "./moment";
import type { MetaBadge } from "./meta";
import type { RhythmBadge } from "./rhythm";
import type { StyleBadge } from "./styles";

/**
 * Every AoE IV badge as one snapshot for the account (see core/gamification/store):
 * masteries never go back, the other badges come and go.
 */
export function aoe4Snapshot(input: {
  masteries: CivMastery[];
  styles: StyleBadge[];
  mainCiv: string | null;
  rhythm: RhythmBadge[];
  /** Meta badges, only when their sources loaded in full. */
  meta?: MetaBadge[];
  moment: MomentBadge[];
  /** Monday of the current week, "2026-11-30": Progrès is celebrated again each week. */
  weekId: string;
  /** League of the Pilier badge ("platinum"), when earned. */
  pillarLeague: string | null;
}): BadgeSnapshot {
  const s: BadgeSnapshot = new Map();
  for (const m of input.masteries) if (m.tier) s.set(`mastery:${m.civilization}`, `${m.tier.key}-${m.level}`);
  for (const b of input.styles) s.set(`style:${b.key}`, b.earned ? (b.key === "one_trick" ? (input.mainCiv ?? "on") : "on") : null);
  for (const b of input.rhythm) s.set(`rhythm:${b.key}`, b.earned ? "on" : null);
  for (const b of input.meta ?? []) s.set(`meta:${b.key}`, b.earned ? "on" : null);
  for (const b of input.moment) {
    if (b.key === "progress") s.set("week:progress", b.earned ? input.weekId : null);
    if (b.key === "pillar") s.set("season:pillar", b.earned ? (input.pillarLeague ?? "on") : null);
  }
  return s;
}

const NAMES: Record<string, string> = {
  "style:boomer": "2 TC Boomer",
  "style:fast_castle": "Fast Castle Enjoyer",
  "style:rusher": "Rush Enjoyer",
  "style:cav": "Cav Enjoyer",
  "style:cow": "Cow Enjoyer",
  "rhythm:no_life": "No Life",
  "rhythm:casual": "Casual",
  "rhythm:daddy": "Daddy Player",
  "rhythm:night_owl": "Couche-tard",
  "rhythm:weekend_warrior": "Weekend Warrior",
  "week:progress": "Progrès",
  "meta:killer": "Metaslave Killer",
  "meta:slave": "Metaslave",
  "meta:exotic": "Exotique",
  "meta:out_meta": "Out Meta",
};

/** Short name of a badge at a step: "Or en Dynastie Jin", "Cav Enjoyer", "Pilier du Platine". */
export function changeLabel(c: Pick<BadgeChange, "badge" | "step">): string {
  if (c.badge.startsWith("mastery:")) {
    const [key, level] = c.step.split("-");
    return `${stepLabel(MASTERY_LADDER, key, Number(level) || 1)} en ${civLabel(c.badge.slice("mastery:".length))}`;
  }
  if (c.badge === "style:one_trick") return `One Trick ${c.step === "on" ? "" : civLabel(c.step)}`.trim();
  if (c.badge === "season:pillar") {
    const league = rankLevelLabel(c.step) ?? c.step;
    return `Pilier ${/^[AEIOU]/.test(league) ? `de l'${league}` : `du ${league}`}`;
  }
  return NAMES[c.badge] ?? c.badge;
}

/** Tier key of a mastery change (for its medal), or null for other badges. */
export const masteryTier = (c: Pick<BadgeChange, "badge" | "step">) => (c.badge.startsWith("mastery:") ? c.step.split("-")[0] : null);
