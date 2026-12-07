// Hand-written PandaScore shapes (lol/matches and lol/tournaments), trimmed to the fields 1DIFF reads.
const T = (id: number, name: string, acr: string) => ({ id, name, acronym: acr, image_url: `http://cdn.pandascore.co/t${id}.png` });
const league = { name: "LEC" };
const serie = { full_name: "Winter 2027" };
const tournament = { id: 900, name: "Playoffs", tier: "s" };

export const RAW_MATCHES = [
  {
    id: 1, name: "Grand final: A vs B", status: "finished", scheduled_at: "2026-12-06T16:00:00Z", number_of_games: 5, winner_id: 11,
    opponents: [{ opponent: T(11, "Team Alpha", "ALP") }, { opponent: T(12, "Team Beta", "BET") }],
    results: [{ team_id: 11, score: 3 }, { team_id: 12, score: 1 }],
    streams_list: [{ raw_url: "https://www.twitch.tv/lec", main: true, language: "en" }], tournament, league, serie,
  },
  {
    id: 2, name: "Match 4", status: "not_started", scheduled_at: "2026-12-09T16:00:00Z", number_of_games: 3, winner_id: null,
    opponents: [{ opponent: T(13, "Team Gamma", "GAM") }, { opponent: T(14, "Team Delta", "DEL") }],
    results: [{ team_id: 13, score: 0 }, { team_id: 14, score: 0 }], streams_list: [], tournament, league, serie,
  },
  { id: 3, name: "Semifinal 1", status: "canceled", scheduled_at: "2026-12-05T16:00:00Z", opponents: [], tournament, league, serie },
];
export const RAW_TOURNAMENT = {
  id: 900, name: "Playoffs", tier: "s", begin_at: "2026-12-01T10:00:00Z", end_at: "2026-12-06T20:00:00Z", winner_id: 11, winner_type: "Team",
  league, serie, teams: [T(11, "Team Alpha", "ALP"), T(12, "Team Beta", "BET")],
};
