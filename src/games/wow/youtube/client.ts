import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { WOW_CHANNELS } from "./channels";

/** Latest uploads of every followed channel. A channel whose feed fails is left out. */
export const wowVideos = (): Promise<Video[]> => creatorVideos(WOW_CHANNELS);
