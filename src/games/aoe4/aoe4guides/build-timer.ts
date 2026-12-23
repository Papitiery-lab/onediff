import { parseRichText } from "./rich-text";
import { parseTime, type TimerStep } from "./timer-core";
import type { BuildOrder } from "./types";

export { parseTime, stepAt, type TimerStep } from "./timer-core";

export const plainText = (html?: string) =>
  parseRichText(html)
    .map((t) => (t.kind === "text" ? t.text : t.kind === "icon" ? ` ${t.alt} ` : ". "))
    .join("")
    .replace(/\s+/g, " ")
    // Only the full stop and the comma are pulled back: French keeps its space before ":", ";", "!" and "?" (23/12).
    .replace(/\s+([.,])/g, "$1")
    .trim();

/** The steps of a build in order, ready for the timer: steps without text and without time are dropped. */
export function timerSteps(b: Pick<BuildOrder, "steps">): TimerStep[] {
  const out: TimerStep[] = [];
  for (const sec of b.steps) {
    for (const st of sec.steps) {
      const text = plainText(st.description) || plainText(st.gameplan);
      if (!text) continue;
      out.push({
        at: parseTime(st.time),
        text,
        food: st.food?.trim() ?? "",
        wood: st.wood?.trim() ?? "",
        gold: st.gold?.trim() ?? "",
        stone: st.stone?.trim() ?? "",
        age: sec.age ?? null,
      });
    }
  }
  return out;
}

