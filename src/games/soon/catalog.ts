/**
 * The games still to come. Each one already has a home page marked "Bientôt" at its own address,
 * with the sections planned for it. When a game opens, it gets its own module (src/games/<id>)
 * and leaves this list.
 *
 * Colours: `rail` is the muted square of the game rail, `glow` the light behind its tile and its home.
 */
export type SoonSection =
  | "tierList"
  | "guides"
  | "players"
  | "esport"
  | "videos";

export type SoonGame = {
  /** Key of the "SoonGame" messages and path of its home page (/tft…). */
  id: "cs2" | "valorant" | "sc2" | "hots";
  name: string;
  short: string;
  rail: string;
  glow: string;
  sections: SoonSection[];
  /** Sections already open as a real page (their tab becomes a link). */
  live?: Partial<Record<SoonSection, string>>;
  /** Official art from the publisher's own site or store page (Steam, Blizzard, Riot, The Pokémon Company), for the home tile. */
  art: { src: string; position?: string };
};

export const SOON_GAMES: SoonGame[] = [
  {
    id: "cs2",
    name: "Counter-Strike 2",
    short: "CS2",
    rail: "#8a7650",
    glow: "#de9b35",
    sections: ["guides", "players", "esport", "videos"],
    art: {
      src: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/library_hero.jpg",
      position: "78% 35%",
    },
  },
  {
    id: "valorant",
    name: "Valorant",
    short: "VAL",
    rail: "#9a3f48",
    glow: "#ff4655",
    sections: ["tierList", "guides", "players", "esport", "videos"],
    art: {
      src: "https://cmsassets.rgpub.io/sanity/images/dsfx7636/news_live/9167b57d3c081d04e75abe28387d87a27bb83953-3440x1020.jpg",
      position: "62% 30%",
    },
  },
  {
    id: "hots",
    name: "Heroes of the Storm",
    short: "HotS",
    rail: "#1f7f8a",
    glow: "#35d0e0",
    sections: ["tierList", "guides", "players", "esport", "videos"],
    art: {
      src: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/bltdaf8d0eab94a22e1/69653d79872f3dadf5c611d5/heroes_background_2600.webp",
      position: "72% 25%",
    },
  },
];

export const soonGame = (id: string) => SOON_GAMES.find((g) => g.id === id);

/** The coming game whose pages hold this path, if any. */
export const soonGameAt = (path: string) =>
  SOON_GAMES.find((g) => path === `/${g.id}` || path.startsWith(`/${g.id}/`));
