import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { DOW4_CHANNELS } from "./channels";

/** Latest uploads of every followed Dawn of War IV channel. A channel whose feed fails is left out. */
export const dow4Videos = (): Promise<Video[]> => creatorVideos(DOW4_CHANNELS);
