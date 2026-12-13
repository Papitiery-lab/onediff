import { FilterLinks, withParams } from "@/components/common/filter-links";
import { bracketLabel, rankLevelLabel, type levelFilter } from "@/games/aoe4/aoe4world/stats";
import { RankBadge } from "@/games/aoe4/components/rank-badge";

/**
 * Level filter of the stats pages: leagues with their badge in ranked modes (Bronze to Conqueror),
 * Elo brackets in quick match (no leagues there).
 */
export function LevelFilter({
  filter,
  path,
  base,
  lang,
  labels,
  plus,
}: {
  filter: ReturnType<typeof levelFilter>;
  path: string;
  /** The page's other params (mode, map…), without the level ones. */
  base: Record<string, string | undefined>;
  lang: "fr" | "en";
  labels: { rank: string; allRanks: string; elo: string; allElo: string };
  /** "{rank} and above" (tier lists): the options read as cumulative and the first one is "Bronze and above". */
  plus?: (rank: string) => string;
}) {
  const at = (value?: string) => withParams(path, { ...base, rang: undefined, elo: undefined }, { [filter.param]: value });
  return (
    <FilterLinks
      label={filter.ranks ? labels.rank : labels.elo}
      current={filter.value ?? "all"}
      items={[
        // With "and above", "all ranks" is "Bronze +": it takes the Bronze badge and the Bronze option is not repeated.
        {
          value: "all",
          label: filter.ranks ? labels.allRanks : labels.allElo,
          href: at(undefined),
          ...(plus && filter.ranks ? { icon: <RankBadge level={filter.options[0]} size={20} label={false} /> } : {}),
        },
        ...filter.options.filter((o, i) => !(plus && filter.ranks && i === 0)).map((o) =>
          filter.ranks
            ? { value: o, label: plus ? plus(rankLevelLabel(o, lang) ?? o) : (rankLevelLabel(o, lang) ?? o), href: at(o), icon: <RankBadge level={o} size={20} label={false} /> }
            : { value: o, label: bracketLabel(o, lang), href: at(o) },
        ),
      ]}
    />
  );
}
