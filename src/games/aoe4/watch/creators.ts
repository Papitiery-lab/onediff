/**
 * Content creators whose games the "Regarder" page lists. Each one has an aoe4world account (checked on
 * 2026-12-06 from aoe4world's own `social` field, which names their Twitch and YouTube channels).
 * `youtubeChannelId` is set when the channel is one of the followed ones (youtube/channels.ts): its feed
 * gives the stream replays. Twitch replays need a Twitch app key (see twitch.ts).
 */
export interface Creator {
  name: string;
  profileId: number;
  twitch?: string;
  youtube?: string;
  youtubeChannelId?: string;
  lang: "fr" | "en" | "es";
}

export const CREATORS: Creator[] = [
  { name: "Valdy", profileId: 2942077, twitch: "valdy", youtube: "@Valdemar1902", youtubeChannelId: "UCyzgM7IMV8AXN8suRSyNhiQ", lang: "en" },
  { name: "Jeando", profileId: 3388442, twitch: "jeandotv", youtube: "@jeandogaming", lang: "fr" },
  { name: "MarineLorD", profileId: 1102458, twitch: "marinelord", lang: "fr" },
  { name: "VortiX", profileId: 60328, twitch: "vortix93", youtube: "@VortiX93", youtubeChannelId: "UCYk9AH19xF7dtzM9OY7obmA", lang: "es" },
  { name: "DeMu", profileId: 6943917, twitch: "demu", youtube: "@DemuYoutube", lang: "en" },
  { name: "Swaggy Professor", profileId: 387963, twitch: "swaggy_professor", youtube: "@SwaggyProfessor", youtubeChannelId: "UCwDsz-RDLgt-O5Pw2FucZHA", lang: "en" },
  { name: "Beastyqt", profileId: 1270139, twitch: "beastyqt", youtube: "@Beastyqt", lang: "en" },
  { name: "Chuckfrancis", profileId: 520130, twitch: "chuckfrancis_", youtube: "@Chuckfrancis-aoe", lang: "fr" },
  { name: "Elyona", profileId: 15218890, twitch: "elyona_sc2", youtube: "@Elyona_aoe", lang: "fr" },
  { name: "Papercut", profileId: 8779715, twitch: "rts_papercut", youtube: "@RTS_Papercut-bo7qt", lang: "en" },
];
