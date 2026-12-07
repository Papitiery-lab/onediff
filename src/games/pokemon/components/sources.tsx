import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { LIMITLESS } from "../limitless/client";
import { VICTORY_ROAD_REPLICA } from "../replica/victoryroad";

const a = (href: string) =>
  function Link(chunks: React.ReactNode) {
    return (
      <a className="underline underline-offset-2" href={href}>
        {chunks}
      </a>
    );
  };

/** Where the data comes from: Showdown (MIT) for the game data, Smogon for usage, Limitless for tournaments, Victory Road for replica teams. */
export async function PokemonSources({ showdown = true, smogon = false, limitless = false, replica = false }: { showdown?: boolean; smogon?: boolean; limitless?: boolean; replica?: boolean }) {
  const t = await getTranslations("Pokemon");
  const rows = [
    showdown && t.rich("sourcesShowdown", { link: a("https://github.com/smogon/pokemon-showdown"), pokeapi: a("https://github.com/PokeAPI/pokeapi") }),
    smogon && t.rich("sourcesSmogon", { link: a("https://www.smogon.com/stats/") }),
    limitless && t.rich("sourcesLimitless", { link: a(LIMITLESS) }),
    replica && t.rich("sourcesReplica", { link: a(VICTORY_ROAD_REPLICA) }),
    t("sourcesDisclaimer"),
  ].filter(Boolean);
  return (
    <PageSources>
      {rows.map((r, i) => (
        <span key={i} className="block">
          {r}
        </span>
      ))}
    </PageSources>
  );
}
