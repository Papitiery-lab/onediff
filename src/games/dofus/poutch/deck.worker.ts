import { deckOf, type Deck, type Goal, type Mate } from "./deck";
import type { Sheet } from "./sheet";

/** The deck is worked out here, away from the page. */
export type DeckQuestion = { id: number; cls: number; sheet: Sheet; goal: Goal; mate: Mate | null };
export type DeckAnswer = { id: number; deck: Deck };

const scope = self as unknown as { postMessage: (m: DeckAnswer) => void; onmessage: ((e: MessageEvent<DeckQuestion>) => void) | null };
scope.onmessage = ({ data: { id, cls, sheet, goal, mate } }) => scope.postMessage({ id, deck: deckOf(cls, sheet, goal, mate) });
