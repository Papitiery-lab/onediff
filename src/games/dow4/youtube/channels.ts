import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Dawn of War IV creators: Martin's list of 2026-12-10 plus the channels found by searching YouTube from his Chrome on 2026-12-11.
 * Ids ("UC…") were read from the channels themselves. `only` keeps the channels that cover several games to their Dawn of War titles.
 * Tao and Tavu are left out until their channel can be found (the guessed handle for Tao matched nothing, Tavu's feed is empty).
 */
const DOW = "dawn of war|dow ?4|dow ?iv|warhammer|space marines?|necrons?|orks?|mechanicus";
export const DOW4_CHANNELS: CreatorChannel[] = [
  // French
  { id: "UCN7LZHB74mnjrNs4Ut8H5OA", name: "Bidal", lang: "fr", only: DOW },
  { id: "UCEdtOcwxGX9viDs4G9AAHeg", name: "AlphaCast", lang: "fr", only: DOW },
  { id: "UCHheEmSTX_NaAHSq2uwmlMg", name: "Marinelord", lang: "fr", only: "dawn of war|dow ?4|dow ?iv" },
  { id: "UCEz9yrLj1MwP-yCTgQa7nsA", name: "uThermal 2", lang: "fr", only: DOW },
  { id: "UCNDJiDFJWaiKktyUBmVzGYA", name: "Turin", lang: "fr", only: DOW },
  { id: "UCtGX4FlsY17jn4qXynaUzsg", name: "zuka", lang: "fr", only: DOW },
  { id: "UCOyk-jDf1g3DXH6J0ik0Hmw", name: "Grim Tactica", lang: "fr", only: DOW },
  { id: "UC4YuCMvjAW8tvrh-rf9CpwQ", name: "Noob Nath", lang: "fr", only: DOW },
  { id: "UCfCB4WfZjv6qxcCRfNCImtw", name: "WreakingHavoc", lang: "fr", only: DOW },
  { id: "UCq_qHrX4tXU9G03-9ARbfAw", name: "ThySlayGaming", lang: "fr", only: DOW },
  // English
  { handle: "BlueInferno", name: "Blue Inferno", expect: "blueinferno", lang: "en", only: DOW },
  { id: "UCUDEG19jVNUV8aCTd248_qQ", name: "Dawn of War Central", lang: "en" },
  { handle: "SwaggyProfessor", name: "Swaggy Professor", expect: "swaggyprofessor", lang: "en", only: DOW },
  { id: "UC1m8BmiDVmKFCZ663LxgOvQ", name: "WintergamingTV", lang: "en", only: DOW },
  { id: "UC9O3A3TjLK0Vkv7ta8nCFrA", name: "The Salty Scarab", lang: "en", only: DOW },
  { id: "UCzv_k_SHufkfkXF6RfFTFTQ", name: "Faraam", lang: "en", only: DOW },
  { id: "UC1LCVjLNgDkT6lFeVW3ph9g", name: "singletrack", lang: "en", only: DOW },
  { id: "UCdOnAU7RhWpjiQmy-HNkCvg", name: "RektbyProtoss", lang: "en", only: DOW },
  { id: "UC2ABNWaztd7qNQ7Rh0BwMrg", name: "Frenzy Herald", lang: "en", only: DOW },
  { handle: "RTS_Papercut", name: "RTS Papercut", expect: "papercut", lang: "en", only: DOW },
  // Spanish
  { id: "UCuFAQV53-7gowUauWCWQmNA", name: "VortiX DOW4", lang: "es" },
];
