/**
 * Messages between the team battle screen and the engine that runs Pokémon Showdown's simulator (with the Champions
 * rules) in a Web Worker, plus the picture of the battle the screen draws.
 */
import type { Mode } from "../components/my-data";

/** One team member as the engine needs it (our ids: "garchomp", "choicescarf", "earthquake"). */
export type ArenaSet = {
  species: string;
  item: string;
  ability: string;
  nature: string;
  moves: string[];
  points: Record<"hp" | "atk" | "def" | "spa" | "spd" | "spe", number>;
};

export type ArenaStart = { mode: Mode; p1: { name: string; sets: ArenaSet[] }; p2: { name: string; sets: ArenaSet[] } };

export type MonView = {
  /** Our species id (the current form: a Méga after evolving). */
  species: string;
  /** The name the battle log uses for it ("Charizard", even once Méga-evolved). */
  name: string;
  /** Position in the request's team: what "switch N" uses (1-based). */
  slot: number;
  hp: number;
  maxhp: number;
  status: string;
  fainted: boolean;
  /** Active position (0 = left, 1 = right) or -1 on the bench. */
  active: number;
  boosts: Record<string, number>;
  item: string;
  ability: string;
  moves: string[];
  /** Brought to the battle (team preview done) and already seen on the field. */
  brought: boolean;
  seen: boolean;
  types: string[];
};
export type SideView = { name: string; mons: MonView[]; conditions: string[] };
export type Snapshot = {
  doubles: boolean;
  turn: number;
  weather: string;
  terrain: string;
  pseudo: string[];
  sides: [SideView, SideView];
  ended: boolean;
  /** "p1", "p2" or "" (draw or still going). */
  winner: string;
};

/** What the player must answer, as Showdown sends it (`|request|`). */
export type ArenaRequest = {
  wait?: boolean;
  teamPreview?: boolean;
  maxChosenTeamSize?: number;
  forceSwitch?: boolean[];
  active?: {
    moves: { move: string; id: string; pp?: number; maxpp?: number; target?: string; disabled?: string | boolean }[];
    trapped?: boolean;
    maybeTrapped?: boolean;
    canMegaEvo?: boolean;
  }[];
  side: { pokemon: { ident: string; details: string; condition: string; active: boolean; item: string; moves: string[] }[] };
};

/**
 * Bumped whenever the messages or the picture change shape: a page that gets an update from an engine of another
 * version (an old copy kept by the browser) reloads instead of drawing it wrong.
 */
export const ARENA_VERSION = 3;

export type ToEngine = { t: "start"; start: ArenaStart } | { t: "choose"; choice: string } | { t: "forfeit" };
export type FromEngine =
  | { t: "update"; v?: number; lines: string[]; snap: Snapshot; request: ArenaRequest | null; error?: string }
  | { t: "fail"; message: string };
