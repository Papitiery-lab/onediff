import { MembersGate } from "@/components/common/members-gate";
import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { LolSubnav } from "@/games/lol/components/subnav";

export default function LolLayout({ children }: LayoutProps<"/[locale]/lol">) {
  return (
    <div className="accent-lol">
      {/* The home's small pixel "1"s and sparkles on every game page too (Martin, 06/12). */}
      <HomeOnlyDecor />
      <LolSubnav />
      <MembersGate game="lol">{children}</MembersGate>
    </div>
  );
}
