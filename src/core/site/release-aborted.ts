const DONE = Symbol.for("1diff.release-aborted");

/**
 * Lets the server forget a visit that was cut short (page left, crawler timeout).
 *
 * Next aborts its page rendering with an Error. Until somebody reads `error.stack`, V8 keeps in that error the objects of the calls
 * that led to it, here Node's internal timers, which are chained to those of the other visits. A few errors still in use then
 * held hundreds of finished visits: 200 visits cut short cost about 150 MB that never came back (29/12, Next 16.5.0 and 16.5.3).
 * Reading the stack once turns it into text and drops those objects. Nothing changes for visitors or for the logs.
 */
export function releaseAbortedVisits() {
  const proto = AbortController.prototype as AbortController & { [DONE]?: true };
  if (proto[DONE]) return;
  const abort = proto.abort;
  proto.abort = function (this: AbortController, reason?: unknown) {
    abort.call(this, reason);
    try {
      void (this.signal.reason as Error | undefined)?.stack;
    } catch {
      // A reason whose stack cannot be read holds nothing for us to free.
    }
  };
  Object.defineProperty(proto, DONE, { value: true });
}
