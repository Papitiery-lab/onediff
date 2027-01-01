import { playOut, type Bout } from "./odds";

/** Whole fights are played here, several workers at once, away from the page. */
export type OddsQuestion = { id: number; bout: Bout };
export type OddsAnswer = { id: number; won: boolean };

const scope = self as unknown as { postMessage: (m: OddsAnswer) => void; onmessage: ((e: MessageEvent<OddsQuestion>) => void) | null };
scope.onmessage = ({ data: { id, bout } }) => scope.postMessage({ id, won: playOut(bout) });
