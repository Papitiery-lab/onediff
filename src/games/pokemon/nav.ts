import type { GameNav } from "@/components/common/game-tabs";

/** Pokémon Champions tabs. Labels and descriptions are keys of the "Nav" messages. */
export const POKEMON_NAV: GameNav = {
  game: "Pokémon Champions",
  short: "PKM",
  colorClass: "text-game-pkm-text",
  tabs: [
    { label: "home", href: "/pokemon-champions", exact: true, icon: "home" },
    { label: "myProfile", href: "/pokemon-champions/joueur", icon: "me", except: ["/pokemon-champions/constructeur"], links: [
        { href: "/pokemon-champions/joueur", label: "myResults", desc: "myResultsDesc" },
        { href: "/pokemon-champions/constructeur#mes-equipes", label: "myTeams", desc: "myTeamsDesc" },
      ],
    },
    { label: "meta", href: "/pokemon-champions/meta", icon: "meta", links: [
        { href: "/pokemon-champions/meta", label: "pkmMeta", desc: "pkmMetaDesc" },
        { href: "/pokemon-champions/tier-list", label: "tierList", desc: "pkmTierListDesc" },
        // Tournament teams are data, next to the meta (menus regrouped, Martin 14/12).
        { href: "/pokemon-champions/equipes", label: "replicaTeams", desc: "replicaTeamsDesc" },
        { href: "/pokemon-champions/styles", label: "pkmStyles", desc: "pkmStylesDesc" },
      ],
    },
    {
      label: "learn",
      href: "/pokemon-champions/pokemon",
      icon: "learn",
      links: [
        { href: "/pokemon-champions/pokemon", label: "pokemonList", desc: "pokemonListDesc" },
        { href: "/pokemon-champions/attaques", label: "attacks", desc: "attacksDesc" },
        { href: "/pokemon-champions/objets", label: "items", desc: "pkmItemsDesc" },
        { href: "/pokemon-champions/videos", label: "videos" },
      ],
    },
    {
      label: "tools",
      href: "/pokemon-champions/constructeur",
      icon: "tools",
      links: [
        { href: "/pokemon-champions/constructeur", label: "teamBuilder", desc: "teamBuilderDesc" },
        { href: "/pokemon-champions/simulateur", label: "pkmSimulator", desc: "pkmSimulatorDesc" },
        { href: "/pokemon-champions/vitesses", label: "pkmSpeed", desc: "pkmSpeedDesc" },
        { href: "/pokemon-champions/combat", label: "pkmArena", desc: "pkmArenaDesc" },
      ],
    },
    { label: "competition", href: "/pokemon-champions/esport", icon: "competition", links: [
        { href: "/pokemon-champions/esport", label: "tournaments", desc: "pkmTournamentsDesc" },
        { href: "/pronostics?jeu=pokemon-champions", label: "predictions", desc: "predictionsDesc" },
      ],
    },
  ],
};
