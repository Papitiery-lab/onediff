import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { completeNav, localizeNav } from "@/components/common/game-nav";
import { POKEMON_NAV } from "@/games/pokemon/nav";

export function PokemonSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(completeNav(POKEMON_NAV), t)} />;
}
