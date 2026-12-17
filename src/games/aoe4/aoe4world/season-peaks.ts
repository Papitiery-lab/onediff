/**
 * Highest rating reached in each past season, as aoe4world shows it on a player's page ("Highest: 1002 points").
 * The public API only gives the final rating of a season, so these figures are read from the page, cached
 * for hours (getSeasonPeaks in client.ts). Pure parser.
 */
export type SeasonPeaks = Partial<Record<"rm_solo" | "rm_team", Record<number, number>>>;

const LADDER: Record<string, keyof SeasonPeaks> = { "Solo Ranked": "rm_solo", "Team Ranked": "rm_team" };

export function parseSeasonPeaks(html: string): SeasonPeaks {
  const out: SeasonPeaks = {};
  // Every section heading counts, so the rows of a later table (e.g. "Ranked Matchmaking Elo") are not filed
  // under the ladder above it.
  const heads = [...html.matchAll(/<h4[^>]*>\s*([^<]*?)\s*<\/h4>/g)].map((m) => ({ at: m.index ?? 0, key: LADDER[m[1]] }));
  for (const row of html.matchAll(/<tr[^>]*>(?:(?!<\/tr>)[\s\S])*?<\/tr>/g)) {
    const season = row[0].match(/>\s*S(\d+)\s*<\/div>/);
    const high = row[0].match(/title="Highest: (\d+) points"/);
    if (!season || !high) continue;
    const key = heads.filter((h) => h.at < (row.index ?? 0)).at(-1)?.key;
    if (!key) continue;
    (out[key] ??= {})[Number(season[1])] = Number(high[1]);
  }
  return out;
}
