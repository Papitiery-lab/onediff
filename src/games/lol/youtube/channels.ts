/**
 * LoL channels whose latest videos 1DIFF shows (public RSS feeds, no key). Channel ids read on each
 * channel's YouTube page on 2026-12-07. French channels come first, then the official and coaching ones.
 */
export interface LolChannel {
  id: string;
  name: string;
  lang: "fr" | "en";
}

export const LOL_CHANNELS: LolChannel[] = [
  { id: "UCU-l1ajszDLFd6lWyCs1_GA", name: "League of Legends France", lang: "fr" },
  { id: "UCSNDRe79IQ9zm_kJjyBEWNA", name: "Drututt", lang: "fr" },
  { id: "UCvqRdlKsE5Q8mf8YXbdIJLw", name: "LoL Esports", lang: "en" },
  { id: "UCw1DsweY9b2AKGjV4kGJP1A", name: "LCK", lang: "en" },
  { id: "UCOFiUtKui6-x4T-J7_DgCag", name: "Caedrel", lang: "en" },
  { id: "UCcoZq8yFAAX7TtdRaHhJlZg", name: "Coach Curtis", lang: "en" },
  { id: "UC8dFL-V-R34S-Appj1o7vWA", name: "Tolkin", lang: "en" },
];
