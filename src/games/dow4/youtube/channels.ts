import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Dawn of War IV creators (Martin's list of 2026-12-10, from the channels watched for the knowledge base).
 * The cloud can't reach YouTube: handles are looked up once in production and checked against the channel's name (`expect`).
 * `only` keeps channels that cover several games to their Dawn of War titles.
 */
const DOW = "dawn of war|dow ?4|dow ?iv|warhammer";
export const DOW4_CHANNELS: CreatorChannel[] = [
  { handle: "Bidal", name: "Bidal", lang: "fr", only: DOW },
  { handle: "BlueInferno", name: "Blue Inferno", expect: "blueinferno", lang: "en", only: DOW },
  { handle: "TaoRTS", name: "Tao", expect: "tao", lang: "en", only: DOW },
  { handle: "DawnofWarCentral", name: "Dawn of War Central", expect: "dawnofwarcentral", lang: "en" },
  { handle: "SwaggyProfessor", name: "Swaggy Professor", expect: "swaggyprofessor", lang: "en", only: DOW },
  { handle: "AlphaCast", name: "AlphaCast", expect: "alphacast", lang: "en", only: DOW },
  { handle: "MarineLorD", name: "MarineLorD", expect: "marinelord", lang: "en", only: DOW },
  { handle: "Tavu", name: "Tavu", expect: "tavu", lang: "en", only: DOW },
];
