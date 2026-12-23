import { tl, lz } from "@/i18n/analysis-lang";
import type { BadgeChange, BadgeSnapshot } from "@/core/gamification/store";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { stepLabel } from "@/core/gamification/tiers";
import { MASTERY_LADDER, type CivMastery } from "./mastery";
import type { HabitReading } from "@/core/gamification/habits";
import type { HabitKey } from "./habits";
import type { MomentBadge } from "./moment";
import type { MetaBadge } from "./meta";
import type { RhythmBadge } from "./rhythm";
import { STYLE_LADDER, type StyleBadge, type TieredStyle } from "./styles";

/**
 * Every AoE IV badge as one snapshot for the account (see core/gamification/store):
 * masteries never go back, the other badges come and go.
 */
export function aoe4Snapshot(input: {
  masteries: CivMastery[];
  styles: StyleBadge[];
  /** Style badges with tiers (Bronze → Conquérant), only when their counts loaded in full. */
  tiered?: TieredStyle[];
  /** Best league of each ranked ladder ("league:rm_solo" → "platinum-2"), see leagues.ts. */
  leagues?: Map<string, string>;
  /** Game habits (production gaps, villagers lost…), kept at the best tier reached. */
  habits?: HabitReading<HabitKey>[];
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
  // Tiered styles have their own keys (style:* was the on/off version): a tier reached is kept.
  for (const b of input.tiered ?? []) if (b.tier) s.set(`tier:${b.key}`, `${b.tier.key}-${b.level}`);
  for (const [badge, step] of input.leagues ?? []) s.set(badge, step);
  for (const h of input.habits ?? []) if (h.tier) s.set(`habit:${h.key}`, `${h.tier}-1`);
  for (const b of input.styles)
    if (b.key === "one_trick") s.set("style:one_trick", b.earned ? (input.mainCiv ?? "on") : null);
  for (const b of input.rhythm) s.set(`rhythm:${b.key}`, b.earned ? "on" : null);
  for (const b of input.meta ?? []) s.set(`meta:${b.key}`, b.earned ? "on" : null);
  for (const b of input.moment) {
    if (b.key === "progress") s.set("week:progress", b.earned ? input.weekId : null);
    if (b.key === "pillar") s.set("season:pillar", b.earned ? (input.pillarLeague ?? "on") : null);
  }
  return s;
}

const NAMES: Record<string, string> = lz(() => ({
  "style:boomer": "2 TC Boomer",
  "style:fast_castle": "Fast Castle Enjoyer",
  "style:rusher": "Rush Enjoyer",
  "style:setup": "Setup & Strike",
  "style:cav": "Cav Enjoyer",
  "style:cow": "Cow Enjoyer",
  "rhythm:no_life": "No Life",
  "rhythm:casual": "Casual",
  "rhythm:daddy": "Daddy Player",
  "rhythm:night_owl": tl("Couche-tard", "Night owl"),
  "rhythm:weekend_warrior": "Weekend Warrior",
  "week:progress": tl("Progrès", "Progress"),
  "meta:killer": "Metaslave Killer",
  "meta:slave": "Metaslave",
  "meta:exotic": tl("Exotique", "Exotic"),
  "meta:out_meta": "Out Meta",
}));

const LADDER_NAMES: Record<string, string> = lz(() => ({ rm_solo: tl("en classé solo", "in ranked solo"), rm_team: tl("en classé équipe", "in ranked team") }));
const HABIT_NAMES: Record<string, string> = lz(() => ({
  "habit:production": tl("Production sans trous", "Gapless production"),
  "habit:pace": tl("Villageois à l'heure", "Villagers on time"),
  "habit:safe": tl("Villageois protégés", "Villagers protected"),
  "habit:pressure": tl("Pression en début de partie", "Early pressure"),
  "habit:start": tl("Départ rapide", "Fast start"),
}));

/** Short name of a badge at a step: "Or en Dynastie Jin", "Cav Enjoyer Or", "Pilier du Platine". */
export function changeLabel(c: Pick<BadgeChange, "badge" | "step">): string {
  if (c.badge.startsWith("league:")) {
    const [league, n] = c.step.split("-");
    return `${rankLevelLabel(`${league}_${n}`) ?? c.step} ${LADDER_NAMES[c.badge.slice(7)] ?? ""}`.trim();
  }
  if (c.badge.startsWith("habit:")) {
    const [key, level] = c.step.split("-");
    return `${HABIT_NAMES[c.badge] ?? c.badge} ${stepLabel(MASTERY_LADDER, key, Number(level) || 1)}`;
  }
  if (c.badge.startsWith("tier:")) {
    const [key, level] = c.step.split("-");
    return `${NAMES[`style:${c.badge.slice(5)}`] ?? c.badge} ${stepLabel(STYLE_LADDER, key, Number(level) || 1)}`;
  }
  if (c.badge.startsWith("mastery:")) {
    const [key, level] = c.step.split("-");
    return `${stepLabel(MASTERY_LADDER, key, Number(level) || 1)} en ${civLabel(c.badge.slice("mastery:".length))}`;
  }
  if (c.badge === "style:one_trick") return tl(`One Trick ${c.step === "on" ? "" : civLabel(c.step)}`, `One Trick ${c.step === "on" ? "" : civLabel(c.step)}`).trim();
  if (c.badge === "season:pillar") {
    const league = rankLevelLabel(c.step) ?? c.step;
    return tl(`Pilier ${/^[AEIOU]/.test(league) ? `de l'${league}` : `du ${league}`}`, `Pillar ${/^[AEIOU]/.test(league) ? `de l'${league}` : `du ${league}`}`);
  }
  return NAMES[c.badge] ?? c.badge;
}

/** Tier key of a change with tiers (mastery or style), or null for other badges. */
export const masteryTier = (c: Pick<BadgeChange, "badge" | "step">) =>
  /^(mastery|tier|league|habit):/.test(c.badge) ? c.step.split("-")[0] : null;

/** Glyph of the badge's emblem, or null for a mastery (it has its medal). */
export function changeGlyph(c: Pick<BadgeChange, "badge">): string | null {
  if (c.badge.startsWith("mastery:")) return null;
  if (c.badge === "season:pillar") return "pillar";
  if (c.badge.startsWith("league:")) return "league";
  return c.badge.split(":")[1] ?? null;
}
