/**
 * The games still to come. Each one already has a home page marked "Bientôt" at its own address,
 * with the sections planned for it. When a game opens, it gets its own module (src/games/<id>)
 * and leaves this list.
 *
 * Colours: `rail` is the muted square of the game rail, `glow` the light behind its tile and its home.
 */
export type SoonSection = "tierList" | "guides" | "players" | "esport" | "videos";

export type SoonGame = {
  /** Key of the "SoonGame" messages and path of its home page (/tft…). */
  id: "tft" | "wow" | "cs2" | "valorant" | "sc2" | "pokemon-champions" | "hots";
  name: string;
  short: string;
  rail: string;
  glow: string;
  sections: SoonSection[];
};

export const SOON_GAMES: SoonGame[] = [
  { id: "tft", name: "Teamfight Tactics", short: "TFT", rail: "#6b4fa8", glow: "#9b6bff", sections: ["tierList", "guides", "players", "esport", "videos"] },
  { id: "wow", name: "World of Warcraft", short: "WoW", rail: "#3f5f9e", glow: "#3d8bff", sections: ["tierList", "guides", "players", "esport", "videos"] },
  { id: "cs2", name: "Counter-Strike 2", short: "CS2", rail: "#8a7650", glow: "#de9b35", sections: ["guides", "players", "esport", "videos"] },
  { id: "valorant", name: "Valorant", short: "VAL", rail: "#9a3f48", glow: "#ff4655", sections: ["tierList", "guides", "players", "esport", "videos"] },
  { id: "sc2", name: "StarCraft II", short: "SC2", rail: "#4b6478", glow: "#6fa8dc", sections: ["guides", "tierList", "players", "esport", "videos"] },
  {
    id: "pokemon-champions",
    name: "Pokémon Champions",
    short: "PKM",
    rail: "#a34d8f",
    glow: "#ff6fb5",
    sections: ["tierList", "guides", "players", "esport", "videos"],
  },
  { id: "hots", name: "Heroes of the Storm", short: "HotS", rail: "#1f7f8a", glow: "#35d0e0", sections: ["tierList", "guides", "players", "esport", "videos"] },
];

export const soonGame = (id: string) => SOON_GAMES.find((g) => g.id === id);

/** The coming game whose pages hold this path, if any. */
export const soonGameAt = (path: string) => SOON_GAMES.find((g) => path === `/${g.id}` || path.startsWith(`/${g.id}/`));
