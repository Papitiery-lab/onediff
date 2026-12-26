import { MembersGate } from "@/components/common/members-gate";
import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { TftSubnav } from "@/games/tft/components/subnav";

export default function TftLayout({ children }: LayoutProps<"/[locale]/tft">) {
  return (
    <>
      <HomeOnlyDecor />
      <TftSubnav />
      <MembersGate game="tft">{children}</MembersGate>
    </>
  );
}
