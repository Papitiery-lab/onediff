import { creatorVideos } from "@/core/youtube/channel-feed";
import { AOE4_TOPIC, CHANNELS } from "./channels";
import type { Video } from "./feed";

/** Latest AoE IV uploads of every followed channel (shorts and reactions left out). A channel whose feed fails is left out. */
export const aoe4Videos = (): Promise<Video[]> => creatorVideos(CHANNELS.map((c) => ({ ...c, topic: AOE4_TOPIC, keep: c.keep === "all" ? undefined : c.keep })));
