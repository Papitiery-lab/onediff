import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { POKEMON_CHANNELS } from "./channels";

/** Latest uploads of every followed channel. A channel whose feed fails is left out. */
export const pokemonVideos = (): Promise<Video[]> => creatorVideos(POKEMON_CHANNELS);
