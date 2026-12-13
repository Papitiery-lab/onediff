import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { HotsSubnav } from "@/games/hots/components/subnav";

export default function HotsLayout({ children }: LayoutProps<"/[locale]/hots">) {
  return (
    <>
      <HomeOnlyDecor />
      <HotsSubnav />
      {children}
    </>
  );
}
