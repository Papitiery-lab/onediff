import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * LoL channels whose latest videos 1DIFF shows (public RSS feeds, no key). Channel ids read on each
 * channel's YouTube page on 2026-12-07. French channels come first, then the official and coaching ones.
 */
export const LOL_CHANNELS: CreatorChannel[] = [
  { id: "UCU-l1ajszDLFd6lWyCs1_GA", name: "League of Legends France", lang: "fr" },
  { id: "UCSNDRe79IQ9zm_kJjyBEWNA", name: "Drututt", lang: "fr" },
  { id: "UCvqRdlKsE5Q8mf8YXbdIJLw", name: "LoL Esports", lang: "en" },
  { id: "UCw1DsweY9b2AKGjV4kGJP1A", name: "LCK", lang: "en" },
  { id: "UCOFiUtKui6-x4T-J7_DgCag", name: "Caedrel", lang: "en" },
  { id: "UCcoZq8yFAAX7TtdRaHhJlZg", name: "Coach Curtis", lang: "en" },
  { id: "UC8dFL-V-R34S-Appj1o7vWA", name: "Tolkin", lang: "en" },
  // Added 07/12 from Martin's subscriptions: guides, tier lists and patches.
  { id: "UCFl1mGlf5j0Qno1Kxnyv6FA", name: "Skill Capped", lang: "en" },
  { id: "UCLrwY-46wPor7pjCaDz2NgA", name: "Coach Kirei", lang: "en" },
  { id: "UCpckeTB3GjRus0eqU-1lnRQ", name: "Hybradge", lang: "en" },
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
];
