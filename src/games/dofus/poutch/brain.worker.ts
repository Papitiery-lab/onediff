import { think, type Act } from "./brain";
import type { Duel } from "./duel";

/** The computer thinks here, away from the page: the screen never freezes while it does. */
export type Question = { id: number; duel: Duel; ms: number; skill: number; /** See `think`. */ alone?: boolean };
export type Answer = { id: number; acts: Act[] };

const scope = self as unknown as { postMessage: (m: Answer) => void; onmessage: ((e: MessageEvent<Question>) => void) | null };
scope.onmessage = ({ data }) => scope.postMessage({ id: data.id, acts: think(data.duel, data) });
