import { Arena } from "./engine";
import type { FromEngine, ToEngine } from "./types";

/**
 * The battle runs here, away from the page: the simulator and its data weigh about 1 MB compressed and only load
 * when a battle starts, and its work never freezes the screen.
 */
const scope = self as unknown as { postMessage: (m: FromEngine) => void; onmessage: ((e: MessageEvent<ToEngine>) => void) | null };
let arena: Arena | null = null;

scope.onmessage = (e) => {
  try {
    if (e.data.t === "start") {
      arena = new Arena((m) => scope.postMessage(m));
      arena.start(e.data.start);
    } else if (e.data.t === "choose") arena?.choose(e.data.choice);
    else if (e.data.t === "forfeit") arena?.forfeit();
  } catch (err) {
    scope.postMessage({ t: "fail", message: err instanceof Error ? err.message : String(err) });
  }
};
