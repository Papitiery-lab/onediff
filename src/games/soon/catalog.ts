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
  id: "tft" | "wow" | "cs2" | "valorant" | "sc2" | "pokemon-champions" | "hots";
  name: string;
  short: string;
  rail: string;
  glow: string;
  sections: SoonSection[];
  /** Official art from the publisher's own site or store page (Steam, Blizzard, Riot, The Pokémon Company), for the home tile. */
  art: { src: string; position?: string };
};

export const SOON_GAMES: SoonGame[] = [
  {
    id: "tft",
    name: "Teamfight Tactics",
    short: "TFT",
    rail: "#6b4fa8",
    glow: "#9b6bff",
    sections: ["tierList", "guides", "players", "esport", "videos"],
    art: {
      src: "https://cmsassets.rgpub.io/sanity/images/dsfx7636/news_live/2d4421dccbeccae802de94be809a4d8a19ce1859-1920x1080.jpg",
      position: "50% 35%",
    },
  },
  {
    id: "wow",
    name: "World of Warcraft",
    short: "WoW",
    rail: "#3f5f9e",
    glow: "#3d8bff",
    sections: ["tierList", "guides", "players", "esport", "videos"],
    art: {
      src: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/blt95337a370ecaa8b8/6ab1bdcb4b66aa5dac91d54b/BG_Masthead_3_2600.jpg",
      position: "25% 40%",
    },
  },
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
    id: "sc2",
    name: "StarCraft II",
    short: "SC2",
    rail: "#4b6478",
    glow: "#6fa8dc",
    sections: ["guides", "tierList", "players", "esport", "videos"],
    art: {
      src: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/bltbe2068a317e02d9f/6966bac0fb2fd910dbda4a26/og_image.webp",
      position: "50% 30%",
    },
  },
  {
    id: "pokemon-champions",
    name: "Pokémon Champions",
    short: "PKM",
    rail: "#a34d8f",
    glow: "#ff6fb5",
    sections: ["tierList", "guides", "players", "esport", "videos"],
    art: {
      src: "https://champions.pokemon.com/images/meta/share-fb.jpg",
      position: "50% 40%",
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
