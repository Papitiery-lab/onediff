import { cacheLife } from "next/cache";
import { cargo, fileKey, fileUrls, sql, type Row } from "@/games/lol/leaguepedia/cargo";
import { pandaEnabled } from "@/esport/pandascore/client";
import { pandaOverview, pandaTournament } from "./panda";
import { parseMatches, parseTournament, teamsOf, withWinner, type EsMatch, type EsTeam, type EsTournament, type EsTournamentCard } from "./model";

// Pro play from Leaguepedia (CC BY-SA), a few requests refreshed every quarter hour. Null when the wiki doesn't answer.

const TOURNAMENT_FIELDS = "Name,OverviewPage,DateStart,Date,League,Region,Country,Prizepool,IsPlayoffs";
const MATCH_FIELDS = "Team1,Team2,Team1Score,Team2Score,Winner,DateTime_UTC,BestOf,Tab,N_MatchInPage,OverviewPage,MatchId,Stream,VodHighlights,IsNullified,HasTime";

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const inList = (xs: string[]) => xs.map(sql).join(", ");

/** Logos and short names of teams, from the wiki's team pages. A team without a logo keeps its name. */
export async function getTeams(names: string[]): Promise<Record<string, EsTeam>> {
  "use cache: remote";
  cacheLife("days");
  const out: Record<string, EsTeam> = Object.fromEntries(names.map((n) => [n, { name: n, short: null, logo: null }]));
  try {
    const rows: Row[] = [];
    for (let i = 0; i < names.length; i += 40) {
      rows.push(...(await cargo({ tables: "Teams", fields: "Name,Short,Image", where: `Name IN (${inList(names.slice(i, i + 40))})` })));
    }
    const urls = await fileUrls(rows.map((r) => r.Image));
    for (const r of rows) out[r.Name] = { name: r.Name, short: r.Short || null, logo: urls.get(fileKey(r.Image)) ?? null };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
  }
  return out;
}

export type Overview = {
  tournaments: EsTournamentCard[];
  /** Matches from ten days ago to two weeks ahead, in date order. */
  matches: EsMatch[];
  teams: Record<string, EsTeam>;
};

/** The big leagues and international events of the last months and the coming ones, with their winners. */
export async function getOverview(): Promise<Overview | null> {
  "use cache: remote";
  if (pandaEnabled()) {
    const p = await pandaOverview();
    if (p && p.tournaments.length > 0) {
      cacheLife({ stale: 120, revalidate: 300, expire: 3600 });
      return p;
    }
  }
  try {
    const rows = await cargo({
      tables: "Tournaments",
      fields: TOURNAMENT_FIELDS,
      where: `TournamentLevel="Primary" AND IsQualifier="0" AND Date>="${day(-120)}" AND DateStart<="${day(60)}"`,
      order_by: "DateStart DESC",
    });
    const tournaments = rows.map(parseTournament);
    if (tournaments.length === 0) throw new Error("Leaguepedia : aucun tournoi");
    const pages = tournaments.map((t) => t.page);
    // Winners: the last played match of each tournament, when it is a final.
    const last = await cargo({
      tables: "MatchSchedule",
      fields: "OverviewPage,MAX(N_MatchInPage)=MaxN",
      where: `OverviewPage IN (${inList(pages)}) AND Winner IN (1,2)`,
      group_by: "OverviewPage",
    });
    const finals = last.length
      ? parseMatches(
          await cargo({
            tables: "MatchSchedule",
            fields: MATCH_FIELDS,
            where: last.map((r) => `(OverviewPage=${sql(r.OverviewPage)} AND N_MatchInPage=${Number(r.MaxN)})`).join(" OR "),
          }),
        )
      : [];
    const window = parseMatches(
      await cargo(
        {
          tables: "MatchSchedule",
          fields: MATCH_FIELDS,
          where: `OverviewPage IN (${inList(pages)}) AND DateTime_UTC>="${day(-10)} 00:00:00" AND DateTime_UTC<="${day(14)} 23:59:59"`,
          order_by: "DateTime_UTC",
        },
        1000,
      ),
    );
    const cards = tournaments.map((t) => withWinner(t, finals.filter((m) => m.tournament === t.page)));
    const names = [...new Set([...teamsOf(window), ...cards.flatMap((c) => [c.winner, c.runnerUp]).filter((n): n is string => n !== null)])].sort();
    cacheLife({ stale: 300, revalidate: 900, expire: 86_400 });
    return { tournaments: cards, matches: window, teams: await getTeams(names) };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type TournamentData = { tournament: EsTournamentCard; matches: EsMatch[]; teams: Record<string, EsTeam> };

/** One tournament, by its wiki page ("LEC/2026 Season/Summer Season"): every match of it. Null if unreachable, "missing" if unknown. */
export async function getTournament(page: string): Promise<TournamentData | "missing" | null> {
  "use cache: remote";
  // Numbers are PandaScore tournaments, anything else is a Leaguepedia page.
  if (/^\d+$/.test(page)) {
    cacheLife({ stale: 120, revalidate: 300, expire: 3600 });
    return pandaTournament(page);
  }
  try {
    const rows = await cargo({ tables: "Tournaments", fields: TOURNAMENT_FIELDS, where: `OverviewPage=${sql(page)}`, limit: "1" });
    if (rows.length === 0) {
      cacheLife("hours");
      return "missing";
    }
    const t: EsTournament = parseTournament(rows[0]);
    const matches = parseMatches(
      await cargo({ tables: "MatchSchedule", fields: MATCH_FIELDS, where: `OverviewPage=${sql(page)}`, order_by: "DateTime_UTC" }, 2000),
    );
    cacheLife({ stale: 300, revalidate: 900, expire: 86_400 });
    return { tournament: withWinner(t, matches), matches, teams: await getTeams(teamsOf(matches).sort()) };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
