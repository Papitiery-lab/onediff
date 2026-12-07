import type { GameNav } from "@/components/common/game-tabs";

/** Pokémon Champions tabs. Labels and descriptions are keys of the "Nav" messages. */
export const POKEMON_NAV: GameNav = {
  game: "Pokémon Champions",
  short: "PKM",
  colorClass: "text-game-pkm-text",
  tabs: [
    { label: "home", href: "/pokemon-champions", exact: true, icon: "home" },
    { label: "meta", href: "/pokemon-champions/meta", icon: "meta", links: [{ href: "/pokemon-champions/meta", label: "pkmMeta", desc: "pkmMetaDesc" }] },
    {
      label: "pokedex",
      href: "/pokemon-champions/pokemon",
      icon: "guides",
      links: [
        { href: "/pokemon-champions/pokemon", label: "pokemonList", desc: "pokemonListDesc" },
        { href: "/pokemon-champions/attaques", label: "attacks", desc: "attacksDesc" },
        { href: "/pokemon-champions/objets", label: "items", desc: "pkmItemsDesc" },
      ],
    },
    {
      label: "pkmTeams",
      href: "/pokemon-champions/equipes",
      icon: "tools",
      links: [
        { href: "/pokemon-champions/equipes", label: "replicaTeams", desc: "replicaTeamsDesc" },
        { href: "/pokemon-champions/constructeur", label: "teamBuilder", desc: "teamBuilderDesc" },
        { href: "/pokemon-champions/simulateur", label: "pkmSimulator", desc: "pkmSimulatorDesc" },
      ],
    },
    { label: "competition", href: "/pokemon-champions/esport", icon: "competition", links: [
        { href: "/pokemon-champions/esport", label: "tournaments", desc: "pkmTournamentsDesc" },
        { href: "/pronostics", label: "predictions", desc: "predictionsDesc" },
      ],
    },
    { label: "myResults", href: "/pokemon-champions/joueur", icon: "me" },
  ],
};
