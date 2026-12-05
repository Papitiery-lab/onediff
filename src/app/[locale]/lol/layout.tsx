import { LolSubnav } from "@/games/lol/components/subnav";

export default function LolLayout({ children }: LayoutProps<"/[locale]/lol">) {
  return (
    <>
      <LolSubnav />
      {children}
    </>
  );
}
