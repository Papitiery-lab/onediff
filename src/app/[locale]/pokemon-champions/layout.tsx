import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { PokemonSubnav } from "@/games/pokemon/components/subnav";

export default function PokemonLayout({ children }: LayoutProps<"/[locale]/pokemon-champions">) {
  return (
    <>
      <HomeOnlyDecor />
      <PokemonSubnav />
      {children}
    </>
  );
}
