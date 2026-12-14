import { FilterLinks } from "@/components/common/filter-links";
import { PLUS_LEVELS, plusBadge, plusLabel, type PlusLevel } from "@/games/aoe4/aoe4world/stats";
import { RankBadge } from "@/games/aoe4/components/rank-badge";

/**
 * The one rank filter of the AoE IV pages (Martin, 14/12): Bronze + … Conqueror +, then Conqueror IV alone,
 * each with its badge. `href(undefined)` is Bronze + (everyone).
 */
export function LevelFilter({ level, href, lang, label }: { level: PlusLevel; href: (value: PlusLevel | undefined) => string; lang: "fr" | "en"; label: string }) {
  return (
    <FilterLinks
      label={label}
      current={level}
      items={PLUS_LEVELS.map((l) => ({
        value: l,
        label: plusLabel(l, lang),
        href: href(l === "bronze" ? undefined : l),
        icon: <RankBadge level={plusBadge(l)} size={20} label={false} />,
      }))}
    />
  );
}
