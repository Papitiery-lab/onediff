import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Dofus PvP creators. Identifiers read on YouTube itself (vidIQ search, 27/12) and kept only when the channel makes Dofus videos;
 * `topic` still leaves a channel out whole if none of its recent uploads speaks of the game. Channels that also cover PvM keep only
 * the titles about fights, builds and tournaments. Dofus Touch, Retro and Wakfu videos are dropped in client.ts.
 * Not followed yet (no channel found or not checked): Fufu, Samisampince, Barry, Kathar, Oiseau-Ivoire, LeThousand, Dashup!, Isedith, Drunge, AnkamaLive, Pioucartou, Ozygonne, Solary Dofus.
 */
const PVP = "pvp|koli|kolizeum|1v1|3v3|2v2|duel|tournoi|tournament|kta|championship|masters|world cup|théorycraft|theorycraft|build|stuff|meta|méta|top 1|top ladder|ladder";
const TOPIC = "dofus";

export const DOFUS_CHANNELS: CreatorChannel[] = [
  { id: "UCsjnDkBeOieIhB8QuIr1_Qw", name: "Tetrapleg-Hic", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCTrqBBphFJbhqPlqjJqsflA", name: "Khon-Vinci", lang: "fr", topic: TOPIC },
  { id: "UCAGgA3lIO5LYp-qKss9W2hA", name: "Spitfire le sacrieur", lang: "fr", topic: TOPIC },
  { id: "UCHYOLjqvns74fGOxosbZFkg", name: "Eylips", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UClTaTsOdHo6UNSCYAPN1YNQ", name: "Timtoobias", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCfiz6K1L_AcWnA7rFb1D0PQ", name: "Himala", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCyKOojleV_8UmjMhSfbss5A", name: "Tarkan", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCXJ7JJJenFaFDt4ERbwjShw", name: "SAPEUH", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCMSpw0Em23x5dmb-vgSU-3w", name: "INFI", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCIwBmoGxLQPKvJwlmaIZXSw", name: "GOATESQUE", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCJIBwLWxtdrVCwuX-F3W9bA", name: "Barbe Douce", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UC1V7IxmG6-RuPwptbOUTVRQ", name: "Bluster", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCVtXSnMnG-H8oSjsE79t4ZQ", name: "Begetto", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCZi39j0dWAcnA5hf_D-UKXQ", name: "Ixdey", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCw70k1StpFEVjLPj8sRdSOA", name: "Dofus - Xelor - Escargot", lang: "fr", topic: TOPIC },
  { id: "UCEhuo6LtMpYEIEcXiNZILkA", name: "Astrikia", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCsHzHhY9LssJWwKCrgCv18A", name: "Quichwin", lang: "fr", topic: TOPIC, only: PVP },
  { id: "UCX6aAQygl_2As3G3BXDa0Vw", name: "KTA Dofus", lang: "fr", topic: TOPIC, category: "competition" },
];
