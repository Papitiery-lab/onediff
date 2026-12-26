import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { DOFUS_CHANNELS } from "./channels";

/** Latest uploads of every followed Dofus PvP channel. A channel whose feed fails is left out. */
export const dofusVideos = (): Promise<Video[]> => creatorVideos(DOFUS_CHANNELS);
