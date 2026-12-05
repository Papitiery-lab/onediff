import { LolSubnav } from "@/games/lol/components/subnav";

export default function LolLayout({ children }: LayoutProps<"/[locale]/lol">) {
  return (
    <>
      <div className="-mt-10 mb-8 mx-[calc(50%-50vw)]">
        <LolSubnav />
      </div>
      {children}
    </>
  );
}
