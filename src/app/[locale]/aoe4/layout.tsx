import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { Aoe4Subnav } from "@/games/aoe4/components/subnav";

export default function Aoe4Layout({ children }: LayoutProps<"/[locale]/aoe4">) {
  return (
    <>
      {/* The small pixel "1"s and sparkles, on the game home only since the UI/UX review (13/12). */}
      <HomeOnlyDecor />
      <Aoe4Subnav />
      {children}
    </>
  );
}
