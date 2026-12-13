import { HomeDecor } from "@/components/common/home-decor";
import { Aoe4Subnav } from "@/games/aoe4/components/subnav";

export default function Aoe4Layout({ children }: LayoutProps<"/[locale]/aoe4">) {
  return (
    <>
      {/* The home's small pixel "1"s and sparkles on every game page too (Martin, 06/12). */}
      <HomeDecor sides />
      <Aoe4Subnav />
      {children}
    </>
  );
}
