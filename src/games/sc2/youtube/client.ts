import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { SC2_CHANNELS } from "./channels";

/** Latest uploads of every followed StarCraft II channel (shorts and reactions left out). A channel whose feed fails is left out. */
export const sc2Videos = (): Promise<Video[]> => creatorVideos(SC2_CHANNELS);
