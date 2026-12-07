import { HomeDecor } from "@/components/common/home-decor";
import { PokemonSubnav } from "@/games/pokemon/components/subnav";

export default function PokemonLayout({ children }: LayoutProps<"/[locale]/pokemon-champions">) {
  return (
    <>
      <HomeDecor sides />
      <PokemonSubnav />
      {children}
    </>
  );
}
