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
  { name: "Jeando", profileId: 3388442, twitch: "jeandotv", youtube: "@jeandogaming", youtubeChannelId: "UCz3evO094jn96uz8aGAw53Q", lang: "fr" },
  { name: "MarineLorD", profileId: 1102458, twitch: "marinelord", youtubeChannelId: "UCHheEmSTX_NaAHSq2uwmlMg", lang: "fr" },
  { name: "VortiX", profileId: 60328, twitch: "vortix93", youtube: "@VortiX93", youtubeChannelId: "UCYk9AH19xF7dtzM9OY7obmA", lang: "es" },
  { name: "DeMu", profileId: 6943917, twitch: "demu", youtube: "@DemuYoutube", youtubeChannelId: "UCkQOO6_iQkPxqK2j4MBUznw", lang: "en" },
  { name: "Swaggy Professor", profileId: 387963, twitch: "swaggy_professor", youtube: "@SwaggyProfessor", youtubeChannelId: "UCwDsz-RDLgt-O5Pw2FucZHA", lang: "en" },
  { name: "Beastyqt", profileId: 1270139, twitch: "beastyqt", youtube: "@Beastyqt", youtubeChannelId: "UCo4EukJcKyZL6oXoLfsWxfA", lang: "en" },
  { name: "Chuckfrancis", profileId: 520130, twitch: "chuckfrancis_", youtube: "@Chuckfrancis-aoe", lang: "fr" },
  { name: "Elyona", profileId: 15218890, twitch: "elyona_sc2", youtube: "@Elyona_aoe", youtubeChannelId: "UC5t4uiC5T6sLI_nYMSH_6IQ", lang: "fr" },
  { name: "Papercut", profileId: 8779715, twitch: "rts_papercut", youtube: "@RTS_Papercut-bo7qt", lang: "en" },
  { name: "Kurovsky", profileId: 19807625, twitch: "ikurovsky", lang: "es" },
  { name: "Bexder", profileId: 773023, twitch: "bexderr", lang: "en" },
  { name: "Realt1ger", profileId: 18504557, twitch: "realt1ger", lang: "en" },
  { name: "3D!Scatter", profileId: 8130680, twitch: "scatterbrainedl", lang: "en" },
  { name: "VES Myriad", profileId: 769187, twitch: "myriad7", lang: "en" },
  { name: "faye-chan", profileId: 1036727, twitch: "itsfayebae", lang: "en" },
  { name: "LaSh", profileId: 3877183, twitch: "ix_lash", lang: "en" },
  { name: "FünfmalViereck", profileId: 8183755, twitch: "funfmalviereck", lang: "en" },
  { name: "Scapolocaldo667", profileId: 16507261, twitch: "scapolocaldo667", lang: "en" },
  { name: "GiveUAnxiety", profileId: 3553830, twitch: "giveuanxiety", lang: "en" },
  { name: "warlord the GREAT", profileId: 18057680, twitch: "warlord25279", lang: "en" },
  { name: "Bucephale", profileId: 8275065, twitch: "bucephals", lang: "fr" },
  { name: "Engines Of Creation", profileId: 6924135, twitch: "corviinus1", youtubeChannelId: "UC08uPtQCLfw-BmH5BF4yXGA", lang: "en" },
  { name: "MrEggoWaffles", profileId: 19869372, twitch: "themreggowaffles", lang: "en" },
  { name: "Starflark", profileId: 4703134, twitch: "starflark", lang: "en" },
  { name: "Bitcousin", profileId: 8304908, twitch: "bitcousin", lang: "en" },
  { name: "VES Anotand", profileId: 8432378, twitch: "anotand", lang: "en" },
  { name: "Sirius123", profileId: 5891864, twitch: "siriusop", lang: "en" },
  { name: "Muhodo", profileId: 10999320, twitch: "muhodo1", lang: "en" },
  { name: "bakmogoon", profileId: 1492832, twitch: "saramgoon", lang: "en" },
  { name: "tobradex", profileId: 20658555, twitch: "tobradex_", lang: "en" },
  { name: "VES Msn.bodog", profileId: 7614140, twitch: "msn_dk", lang: "en" },
  { name: "yak_aoe", profileId: 11872910, twitch: "yak_aoe", lang: "en" },
  { name: "Cateran", profileId: 10367333, twitch: "sas_y", lang: "en" },
];
