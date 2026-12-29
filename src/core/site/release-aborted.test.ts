import v8 from "node:v8";
import vm from "node:vm";
import { expect, it } from "vitest";
import { releaseAbortedVisits } from "./release-aborted";

v8.setFlagsFromString("--expose-gc");
const gc = vm.runInNewContext("gc") as () => void;

/** A visit whose own method creates the abort error: V8 keeps the visit inside the error until its stack is read. */
class Visit {
  page = new Array(1000).fill("x");
  reason() {
    return new Error("visitor left");
  }
}
function abortedVisit(): { signal: AbortSignal; visit: WeakRef<Visit> } {
  const visit = new Visit();
  const c = new AbortController();
  c.abort(visit.reason());
  return { signal: c.signal, visit: new WeakRef(visit) };
}
const settle = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((r) => setTimeout(r, 5));
    gc();
  }
};

it("frees a visit once it is aborted, even while its abort signal is still held", async () => {
  const before = abortedVisit();
  await settle();
  // What V8 does on its own: the day this fails, the patch is no longer needed.
  expect(before.visit.deref()).toBeDefined();

  releaseAbortedVisits();
  releaseAbortedVisits();
  const after = abortedVisit();
  await settle();
  expect(after.visit.deref()).toBeUndefined();
  expect((after.signal.reason as Error).message).toBe("visitor left");
  expect((after.signal.reason as Error).stack).toContain("visitor left");
});

it("keeps abort() working as before with any reason", () => {
  releaseAbortedVisits();
  const plain = new AbortController();
  plain.abort();
  expect(plain.signal.reason.name).toBe("AbortError");
  const text = new AbortController();
  let heard: unknown;
  text.signal.addEventListener("abort", () => (heard = text.signal.reason));
  text.abort("bye");
  expect(heard).toBe("bye");
  const trap = new AbortController();
  trap.abort({ get stack() { throw new Error("no"); } });
  expect(trap.signal.aborted).toBe(true);
});
