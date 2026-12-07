// @pkmn/mods ships types its package.json "exports" does not point to: the tables are read as the simulator's ModData.
declare module "@pkmn/mods/champions" {
  export const Abilities: unknown;
  export const Conditions: unknown;
  export const Formats: unknown[];
  export const FormatsData: unknown;
  export const Items: unknown;
  export const Learnsets: unknown;
  export const Moves: unknown;
  export const Rulesets: unknown;
  export const Scripts: unknown;
}
