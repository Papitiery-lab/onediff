import { OPEN } from "@/core/site/features";
import type { GameNav } from "@/components/common/game-tabs";

/** TFT tabs. Labels and descriptions are keys of the "Nav" messages. Méta and Mon profil wait for the Riot key. */
export const TFT_NAV: GameNav = {
  game: "Teamfight Tactics",
  short: "TFT",
  colorClass: "text-game-tft-text",
  tabs: [
    { label: "home", href: "/tft", exact: true, icon: "home" },
    { label: "myProfile", href: "/tft/joueurs", icon: "me", soon: !OPEN.tftPlayers },
    { label: "meta", href: "/tft/meta", icon: "meta", soon: !OPEN.tft },
    {
      label: "learn",
      href: "/tft/champions",
      icon: "learn",
      links: [
        { href: "/tft/champions", label: "champions", desc: "tftChampionsDesc" },
        { href: "/tft/traits", label: "traits", desc: "tftTraitsDesc" },
        { href: "/tft/objets", label: "items", desc: "tftItemsDesc" },
        { href: "/tft/augments", label: "augments", desc: "tftAugmentsDesc" },
        { href: "/tft/videos", label: "videos", desc: "videosDesc" },
        { href: "/tft/regarder", label: "watch", desc: "tftWatchDesc" },
      ],
    },
    {
      label: "tools",
      href: "/tft/equipes",
      icon: "tools",
      links: [
        { href: "/tft/equipes", label: "teamBuilder", desc: "tftTeamBuilderDesc" },
        { href: "/tft/simulateur", label: "tftSimulator", desc: "tftSimulatorDesc" },
      ],
    },
    { label: "competition", href: "/tft/esport", icon: "competition" },
  ],
};
