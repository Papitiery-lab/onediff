import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * LoL channels whose latest videos 1DIFF shows (public RSS feeds, no key). Channel ids read on each
 * channel's YouTube page on 2026-12-07. French channels come first, then the official and coaching ones.
 */
const RAW: CreatorChannel[] = [
  { id: "UCU-l1ajszDLFd6lWyCs1_GA", name: "League of Legends France", lang: "fr" },
  { id: "UCSNDRe79IQ9zm_kJjyBEWNA", name: "Drututt", lang: "fr" },
  { id: "UCvqRdlKsE5Q8mf8YXbdIJLw", name: "LoL Esports", lang: "en", category: "competition" },
  { id: "UCw1DsweY9b2AKGjV4kGJP1A", name: "LCK", lang: "en", category: "competition" },
  { id: "UCOFiUtKui6-x4T-J7_DgCag", name: "Caedrel", lang: "en" },
  { id: "UCcoZq8yFAAX7TtdRaHhJlZg", name: "Coach Curtis", lang: "en" },
  { id: "UC8dFL-V-R34S-Appj1o7vWA", name: "Tolkin", lang: "en" },
  // Added 07/12 from Martin's subscriptions: guides, tier lists and patches.
  { id: "UCFl1mGlf5j0Qno1Kxnyv6FA", name: "Skill Capped Challenger LoL Guides", expect: "skillcapped", lang: "en" },
  { id: "UCLrwY-46wPor7pjCaDz2NgA", name: "Coach Kirei", lang: "en" },
  { id: "UCi_CgJh7KQTg0wsa5oKrFKw", name: "Coach K", lang: "en" },
  { id: "UCmAB8nAI6BbuwBiGkYIc5Xw", name: "Santorin", lang: "en" },
  { id: "UCYuf8JfT8paugnW-wKxBGaA", name: "Neon", lang: "en" },
  { id: "UCgMQOWfdZaiZdgOiKlBH0Nw", name: "Sawyer Jungle", lang: "en" },
  { id: "UCRE9cpOPYEBMx4V6vTzfOWQ", name: "Sixen", lang: "fr" },
  { id: "UCfl5hER45ci1_WtLs1NeBnQ", name: "OTP", lang: "fr" },
  { id: "UCZVWVu_cpVfUzm12BMJ2eBg", name: "Chamallow San", lang: "fr" },
  { id: "UChVkro0nlEK2_DtJdGq19yw", name: "Bibou", lang: "fr" },
  { id: "UCUFxQTVia0I1h7z_1Do_9bg", name: "Splinter", lang: "fr" },
  { id: "UCvomEDp1CkzaL9A3UGHazJw", name: "Charles LoL", lang: "fr" },
  { id: "UCIZCb0Lhl2Waat2B8nHwHEw", name: "Amiral", lang: "fr" },
  { id: "UCNLTFDLglK_OO1b-mzY0gWQ", name: "Wakz", lang: "fr" },
  { id: "UCVogQts7mkCaSQEfOjjgkwA", name: "EXYT", lang: "fr" },
  { id: "UCWj6vG1RtPDb3rwXf9sbNhA", name: "Kazewalol", lang: "fr" },
  { id: "UCz89hBiXXcVkCv7Nwjwg_uQ", name: "Breakflip", lang: "fr", skip: "tft|set ?\\d{2}|augments?" },
  // 08/12: the rest of Martin's list (handles guessed, checked against the channel name at runtime).
  { id: "UClQd49nuN0RyD6Dgr0LF2dQ", name: "Fresh.LoL", lang: "fr", skip: "tft|set ?\\d{2}|augments?" },
  { id: "UCPhab209KEicqPJFAk9IZEA", name: "Onivia", lang: "en" },
  { id: "UCWIfnDrWU_Cvc1a8qZribhA", name: "LS", lang: "en" },
  { handle: "AloisNL", name: "AloisNL", lang: "en" },
  { id: "UC6mWuX4R9Yn5y0fWCwzqiSg", name: "Midbeast", lang: "en" },
  { id: "UCuIBqCNr-kQwalr5BjsFT6Q", name: "Jankos", lang: "en" },
  { id: "UCFyVu1Z4Lrk-_1AvF7kH28A", name: "TraYtoN", lang: "fr" },
  { id: "UC8g5sJFyraYb4Xl_lRHW-Jg", name: "Skyyart", lang: "fr" },
  { id: "UCpVsoxEpnrTBlpPuBuj7ZQg", name: "SKYYART Gaming", lang: "fr" },
  { id: "UCxLdRA_ZOiUxKe592BUt8zA", name: "Chreak", lang: "fr" },
  { id: "UCNzEGWoLgGVmvFlAVIdJt4g", name: "Gaëthan", lang: "fr" },
  { id: "UCDyuCvMB7IFjU-qNVjRHqYg", name: "Adam", lang: "fr" },
  { id: "UCQHwykOqDhJbsGz8S5epMIg", name: "Chap", lang: "fr" },
  { id: "UCsv-MIc7OAGbl6PbOtSz_1A", name: "Hiro lol", lang: "fr" },
];

/** LoL's own words: a followed channel none of whose recent uploads uses one is not shown (a wrong id or handle). */
export const LOL_TOPIC =
  "\\b(?:league of legends|lol|soloq|solo ?queue|jungle|junglers?|toplane|midlane|botlane|adc|support|unranked|emerald|diamond|master|challenger|grandmaster|lck|lec|lpl|lfl|worlds|msi|faker|runes?|patch|champions?|gank\\w*|smurf\\w*|elo|ranked|riot|rift|faille|laning|lane)\\b";

export const LOL_CHANNELS: CreatorChannel[] = RAW.map((c) => ({ topic: LOL_TOPIC, ...c }));

