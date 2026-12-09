/**
 * Highest rating reached in each past season, as aoe4world shows it on a player's page ("Highest: 1002 points").
 * The public API only gives the final rating of a season, so we read these figures from the page, cached for hours.
 * Pure parser: the fetch lives in client.ts (getSeasonPeaks).
 */
export type SeasonPeaks = Partial<Record<"rm_solo" | "rm_team", Record<number, number>>>;

export function parseSeasonPeaks(html: string): SeasonPeaks {
  const out: SeasonPeaks = {};
  const heads = [...html.matchAll(/<h4[^>]*>\s*(Solo Ranked|Team Ranked)\s*<\/h4>/g)].map((m) => ({ at: m.index ?? 0, key: m[1] === "Solo Ranked" ? ("rm_solo" as const) : ("rm_team" as const) }));
  for (const row of html.matchAll(/<tr[^>]*>(?:(?!<\/tr>)[\s\S])*?<\/tr>/g)) {
    const season = row[0].match(/>\s*S(\d+)\s*<\/div>/);
    const high = row[0].match(/title="Highest: (\d+) points"/);
    if (!season || !high) continue;
    const head = [...heads].reverse().find((h) => h.at < (row.index ?? 0));
    if (!head) continue;
    (out[head.key] ??= {})[Number(season[1])] = Number(high[1]);
  }
  return out;
}
