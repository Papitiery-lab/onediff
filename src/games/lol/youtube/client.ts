import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { LOL_CHANNELS } from "./channels";

/** Latest uploads of every followed LoL channel. A channel whose feed fails is left out. */
export const lolVideos = (): Promise<Video[]> => creatorVideos(LOL_CHANNELS);
