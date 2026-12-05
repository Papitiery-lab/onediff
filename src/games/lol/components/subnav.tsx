import { Suspense } from "react";
import { GameSubnav, GameSubnavLinks, type SubnavItem } from "@/components/common/game-subnav";

const ITEMS: SubnavItem[] = [
  { href: "/lol", label: "Vue d'ensemble", exact: true },
  { href: "/lol/joueurs", label: "Joueurs" },
  { href: "/lol/champions", label: "Champions" },
  { href: "/lol/objets", label: "Objets" },
  { href: "/lol/runes", label: "Runes" },
  { href: "/lol/patchs", label: "Patchs" },
];

const BAR = { game: "League of Legends", short: "LoL", colorClass: "text-game-lol-text", items: ITEMS };

export function LolSubnav() {
  return (
    <Suspense fallback={<GameSubnavLinks {...BAR} path="" />}>
      <GameSubnav {...BAR} />
    </Suspense>
  );
}
