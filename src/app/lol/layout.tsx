import { LolSubnav } from "@/games/lol/components/subnav";

export default function LolLayout({ children }: LayoutProps<"/lol">) {
  return (
    <>
      <LolSubnav />
      {children}
    </>
  );
}
