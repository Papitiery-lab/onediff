import { HomeDecor } from "@/components/common/home-decor";
import { LolSubnav } from "@/games/lol/components/subnav";

export default function LolLayout({ children }: LayoutProps<"/[locale]/lol">) {
  return (
    <div className="accent-lol">
      {/* The home's small pixel "1"s and sparkles on every game page too (Martin, 06/12). */}
      <HomeDecor sides />
      <LolSubnav />
      {children}
    </div>
  );
}
