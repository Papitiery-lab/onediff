import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Dofus PvP creators (names from the Doflinks directory and Martin's study, 26/12). The cloud cannot reach YouTube, so no id was read:
 * handles are guesses, resolved once in production and checked against the channel's name (`expect`) and the game's words (`topic`):
 * a wrong handle leaves the channel out instead of showing someone else's videos. Check them on /dofus/videos after the first deploy.
 * Channels that also cover PvM keep only the titles about fights, builds and tournaments.
 */
const PVP = "pvp|koli|kolizeum|1v1|3v3|2v2|duel|tournoi|tournament|kta|championship|masters|world cup|théorycraft|theorycraft|build|stuff|meta|méta";
const TOPIC = "dofus";

export const DOFUS_CHANNELS: CreatorChannel[] = [
  { handle: "Tarkan", name: "Tarkan", lang: "fr", topic: TOPIC },
  { handle: "Sapeuh", name: "Sapeuh", lang: "fr", topic: TOPIC },
  { handle: "Skyzio", name: "Skyzio", lang: "fr", topic: TOPIC, only: PVP },
  { handle: "Goatesque", name: "Goatesque", lang: "fr", topic: TOPIC, only: PVP },
  { handle: "KTArena", name: "KTArena", lang: "fr", topic: TOPIC, category: "competition" },
  { handle: "Laniyelle", name: "Laniyelle", lang: "fr", topic: TOPIC, only: PVP },
];
