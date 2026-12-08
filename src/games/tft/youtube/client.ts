import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { TFT_CHANNELS } from "./channels";

/** Latest uploads of every followed TFT channel (shorts and reactions left out). A channel whose feed fails is left out. */
export const tftVideos = (): Promise<Video[]> => creatorVideos(TFT_CHANNELS);
