import { getTranslations } from "next-intl/server";
import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { PageSources } from "@/components/common/page-sources";
import { PokemonSubnav } from "@/games/pokemon/components/subnav";

function SourceLink({ href, children }: { href: string; children?: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
      {children}
    </a>
  );
}

export default async function PokemonLayout({ children }: LayoutProps<"/[locale]/pokemon-champions">) {
  const t = await getTranslations("Pokemon");
  return (
    <>
      <HomeOnlyDecor />
      <PokemonSubnav />
      {children}
      <PageSources>
        {t.rich("sourcesNote", {
          limitless: (chunks) => <SourceLink href="https://limitlesstcg.com">{chunks}</SourceLink>,
          smogon: (chunks) => <SourceLink href="https://www.smogon.com/stats/">{chunks}</SourceLink>,
          showdown: (chunks) => <SourceLink href="https://pokemonshowdown.com">{chunks}</SourceLink>,
          vr: (chunks) => <SourceLink href="https://victoryroad.pro">{chunks}</SourceLink>,
        })}
      </PageSources>
    </>
  );
}
