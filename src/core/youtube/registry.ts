import type { CreatorChannel } from "./channel-feed";
import { AOE4_TOPIC, CHANNELS } from "@/games/aoe4/youtube/channels";
import { DOW4_CHANNELS } from "@/games/dow4/youtube/channels";
import { HOTS_CHANNELS } from "@/games/hots/youtube/channels";
import { LOL_CHANNELS } from "@/games/lol/youtube/channels";
import { SC2_CHANNELS } from "@/games/sc2/youtube/channels";
import { POKEMON_CHANNELS } from "@/games/pokemon/youtube/channels";
import { TFT_CHANNELS } from "@/games/tft/youtube/channels";
import { WOW_CHANNELS } from "@/games/wow/youtube/channels";
import { isPausedGame } from "@/core/site/features";

/** Every game whose videos come from followed channels, with its videos page. */
const ALL_FOLLOWED: { game: string; label: string; href: string; channels: CreatorChannel[] }[] = [
  { game: "aoe4", label: "Age of Empires IV", href: "/aoe4/videos", channels: CHANNELS.map((c) => ({ ...c, topic: AOE4_TOPIC, keep: c.keep === "all" ? undefined : c.keep })) },
  { game: "sc2", label: "StarCraft II", href: "/sc2/videos", channels: SC2_CHANNELS },
  { game: "hots", label: "Heroes of the Storm", href: "/hots/videos", channels: HOTS_CHANNELS },
  { game: "dow4", label: "Dawn of War IV", href: "/dow4/videos", channels: DOW4_CHANNELS },
  { game: "lol", label: "League of Legends", href: "/lol/videos", channels: LOL_CHANNELS },
  { game: "tft", label: "Teamfight Tactics", href: "/tft/videos", channels: TFT_CHANNELS },
  { game: "wow", label: "World of Warcraft", href: "/wow/videos", channels: WOW_CHANNELS },
  { game: "pokemon", label: "Pokémon Champions", href: "/pokemon-champions/videos", channels: POKEMON_CHANNELS },
];

/** Games on pause (PAUSED_GAMES) are left out; their channel lists stay in src/games/<id>/youtube. */
export const FOLLOWED = ALL_FOLLOWED.filter((g) => !isPausedGame(g.game));
