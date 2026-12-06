import { cn } from "@/lib/utils";
import type { League, Race } from "@/games/sc2/pulse/model";

/** Race colours: Terran blue, Protoss gold, Zerg pink (site tokens, readable day and night). */
export const RACE_TEXT: Record<Race, string> = {
  terran: "text-info-text",
  protoss: "text-mustard",
  zerg: "text-pink-text",
  random: "text-muted-foreground",
};
const RACE_BG: Record<Race, string> = {
  terran: "bg-info/15 ring-info/40",
  protoss: "bg-mustard/15 ring-mustard/40",
  zerg: "bg-pink/15 ring-pink/40",
  random: "bg-muted ring-border",
};
const RACE_LETTER: Record<Race, string> = { terran: "T", protoss: "P", zerg: "Z", random: "R" };

/** A race as its letter in a coloured square ("Z"), with the full name as tooltip. */
export function RaceMark({ race, label, className }: { race: Race | null; label: string; className?: string }) {
  if (!race) return null;
  return (
    <span
      title={label}
      aria-label={label}
      className={cn("inline-grid size-6 shrink-0 place-items-center rounded-md font-mono text-xs font-bold ring-1", RACE_BG[race], RACE_TEXT[race], className)}
    >
      {RACE_LETTER[race]}
    </span>
  );
}

const LEAGUE_STYLE: Record<League, string> = {
  bronze: "bg-[#8a5a35]/20 text-[#c08452] ring-[#c08452]/40",
  silver: "bg-[#9aa4ad]/20 text-[#9aa4ad] ring-[#9aa4ad]/40",
  gold: "bg-mustard/15 text-mustard ring-mustard/40",
  platinum: "bg-teal/15 text-teal ring-teal/40",
  diamond: "bg-info/15 text-info-text ring-info/40",
  master: "bg-pink/15 text-pink-text ring-pink/40",
  grandmaster: "bg-brand/15 text-brand-text ring-brand/50",
};

/** A ladder league as a coloured pill ("Grand Master"). */
export function LeagueBadge({ league, label, className }: { league: League | null; label: string; className?: string }) {
  if (!league) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", LEAGUE_STYLE[league], className)}>
      {label}
    </span>
  );
}
