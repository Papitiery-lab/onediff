import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { Sc2Subnav } from "@/games/sc2/components/subnav";

export default function Sc2Layout({ children }: LayoutProps<"/[locale]/sc2">) {
  return (
    <>
      {/* The home's small pixel "1"s and sparkles on every game page too (Martin, 06/12). */}
      <HomeOnlyDecor />
      <Sc2Subnav />
      {children}
    </>
  );
}
