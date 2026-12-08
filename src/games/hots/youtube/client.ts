import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { HOTS_CHANNELS } from "./channels";

/** Latest uploads of every followed Heroes of the Storm channel. A channel whose feed fails is left out. */
export const hotsVideos = (): Promise<Video[]> => creatorVideos(HOTS_CHANNELS);
