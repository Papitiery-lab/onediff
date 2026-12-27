import { creatorVideos } from "@/core/youtube/channel-feed";
import type { Video } from "@/games/aoe4/youtube/feed";
import { DOFUS_CHANNELS } from "./channels";
import { NOT_DOFUS } from "./classes";

/** Latest uploads of every followed Dofus PvP channel. A channel whose feed fails is left out; Dofus Touch, Retro and Wakfu are dropped. */
export const dofusVideos = async (): Promise<Video[]> => (await creatorVideos(DOFUS_CHANNELS)).filter((v) => !NOT_DOFUS.test(`${v.title} ${v.description ?? ""}`));
