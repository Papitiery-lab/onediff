import { writeFileSync } from "node:fs";
import { test } from "vitest";
import DATA from "@/games/aoe4/data/video-insights.json";
import { tagTip, type TipSource } from "@/games/aoe4/tips/tags";

test("tips audit", () => {
  const src = (DATA as unknown as { insights: TipSource[] }).insights;
  const tips = src.map(tagTip);
  const count = (f: (t: (typeof tips)[0]) => string[]) => {
    const c: Record<string, number> = {};
    for (const t of tips) for (const k of f(t).length ? f(t) : ["(none)"]) c[k] = (c[k] ?? 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  };
  const out = {
    total: tips.length,
    withCiv: tips.filter((t) => t.civs.length).length,
    withVs: tips.filter((t) => t.vs.length).length,
    withAny: tips.filter((t) => t.civs.length || t.vs.length).length,
    civs: count((t) => t.civs), vs: count((t) => t.vs), ages: count((t) => t.ages.map(String)),
    units: count((t) => t.units), themes: count((t) => t.themes),
  };
  console.log(JSON.stringify(out));
  writeFileSync(process.env.OUT ?? "/tmp/tips-tagged.json", JSON.stringify(tips.map((t, i) => ({ ...t, oc: src[i].civs, ov: src[i].vs, topics: src[i].topics }))));
});
