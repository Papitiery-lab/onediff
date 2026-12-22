import { cn } from "@/lib/utils";
import type { League, Race } from "@/games/sc2/pulse/model";

/** Race colours: Terran blue, Protoss gold, Zerg pink (site tokens, readable day and night). */
export const RACE_TEXT: Record<Race, string> = {
  terran: "text-info-text",
  protoss: "text-mustard-text",
  zerg: "text-pink-text",
  random: "text-muted-foreground",
};
export const RACE_BG: Record<Race, string> = {
  terran: "bg-info/15 ring-info/40",
  protoss: "bg-mustard/15 ring-mustard/40",
  zerg: "bg-pink/15 ring-pink/40",
  random: "bg-muted ring-border",
};

/** 1DIFF's own race glyphs (24x24): Terran bastion, Protoss crystal, Zerg fang, Random die. Not the game logos. */
function RaceGlyph({ race }: { race: Race }) {
  switch (race) {
    case "terran":
      return (
        <>
          <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "protoss":
      return (
        <>
          <path d="M12 2 20 12 12 22 4 12z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 7.5 16 12 12 16.5 8 12z" fill="currentColor" />
        </>
      );
    case "zerg":
      return (
        <>
          <path d="M3.5 20.5C4.5 12 8 6 12 2.5c4 3.5 7.5 9.5 8.5 18-2.5-3.5-5-5-8.5-5s-6 1.5-8.5 5Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 8.5v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" />
          <circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        </>
      );
  }
}

/** A race as its own glyph in a coloured square, with the full name as tooltip. */
export function RaceMark({ race, label, className }: { race: Race | null; label: string; className?: string }) {
  if (!race) return null;
  return (
    <span
      title={label || undefined}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn("inline-grid size-6 shrink-0 place-items-center rounded-md ring-1", RACE_BG[race], RACE_TEXT[race], className)}
    >
      <svg viewBox="0 0 24 24" className="size-[68%]" aria-hidden>
        <RaceGlyph race={race} />
      </svg>
    </span>
  );
}

const LEAGUES: League[] = ["bronze", "silver", "gold", "platinum", "diamond", "master", "grandmaster"];
/** Medal colours: [rim, face, highlight]. */
const MEDAL: Record<League, [string, string, string]> = {
  bronze: ["#7a4a28", "#c08452", "#e3ab7c"],
  silver: ["#6f7a85", "#aab4bd", "#dde3e8"],
  gold: ["#b07a10", "#f6b52a", "#ffdf7a"],
  platinum: ["#0e8f84", "#14c4b4", "#7ff0e4"],
  diamond: ["#1f5fcf", "#3d8bff", "#a9ccff"],
  master: ["#b3154f", "#ff2f7d", "#ff9ec0"],
  grandmaster: ["#a8300f", "#ff6a2a", "#ffc08a"],
};

/** A ladder league as a medal: a ring, a face and one to three chevrons that grow with the league (the label is the tooltip). */
export function LeagueBadge({ league, label, className }: { league: League | null; label: string; className?: string }) {
  if (!league) return null;
  const [rim, face, light] = MEDAL[league];
  const n = LEAGUES.indexOf(league);
  const chevrons = n < 4 ? 1 : n < 6 ? 2 : 3;
  const id = `lg-${league}`;
  return (
    <span title={label} role="img" aria-label={label} className={cn("inline-grid size-8 shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 32 32" className="size-full drop-shadow-sm" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={face} />
          </linearGradient>
        </defs>
        <path d="M16 1.5 28 7v10c0 7-5 11.5-12 14C9 28.5 4 24 4 17V7z" fill={rim} />
        <path d="M16 4 25.5 8.2V17c0 5.5-3.8 9.2-9.5 11.4C10.3 26.2 6.5 22.5 6.5 17V8.2z" fill={`url(#${id})`} />
        {Array.from({ length: chevrons }, (_, i) => {
          const y = chevrons === 1 ? 13 : chevrons === 2 ? 11 + i * 5 : 9.5 + i * 4.5;
          return <path key={i} d={`M11 ${y + 4.5} 16 ${y} 21 ${y + 4.5}`} fill="none" stroke={rim} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />;
        })}
      </svg>
    </span>
  );
}
