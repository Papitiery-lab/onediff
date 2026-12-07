import { it } from "vitest";
import { writeFileSync } from "node:fs";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import a from "./__fixtures__/game-263552145-summary.json";
import b from "./__fixtures__/game-263557723-summary.json";
import c from "./__fixtures__/game-263845103-summary.json";
import { analyzeGame } from "./aoe4";
import { analyzeWholeGame } from "./game";
import { playerTitles, ageRace, scoreLeaders, detectOpening } from "./insights";
import { gameVerdict } from "./verdict";
import { matchupReport } from "./matchup";
import { economyReport } from "./economy";
import { oneDiffRatings } from "./rating";
import { mvp } from "./mvp";
import { defenseReadings } from "./defense";
import { compositionsByPhase } from "./compositions";
import { unitChoiceReadings } from "./choices";
import { levelFor } from "@/games/aoe4/coach/coach";

const FR = /[éèêàùçôîâ]|\b(le|la|les|des|du|une|pour|avec|sur|dans|est|pas|ton|ta|tes|vous|tu|ses|son|aux|par|contre|face|jusqu|mais|sans|plus|de|à|en)\b/i;
const strings = (o: unknown, out: Set<string>, d = 0) => {
  if (d > 8 || o == null) return;
  if (typeof o === "string") { out.add(o); return; }
  if (typeof o === "object") for (const v of Object.values(o as object)) strings(v, out, d + 1);
};
it("dump", () => {
  const bad = new Set<string>();
  for (const s of [a, b, c] as unknown as GameSummary[]) {
    for (const p of s.players) {
      const id = Number(p.profileId);
      const out = new Set<string>();
      setAnalysisLang("en"); strings(analyzeGame(s, id), out);
      setAnalysisLang("en"); strings(analyzeWholeGame(s, id), out);
      setAnalysisLang("en"); strings(detectOpening(p), out);
      setAnalysisLang("en"); const v = gameVerdict(s, id); strings(v, out);
      setAnalysisLang("en"); const m = matchupReport(s, id); strings(m, out);
      setAnalysisLang("en"); strings(economyReport(s, id, m?.fights ?? []), out);
      setAnalysisLang("en"); strings(defenseReadings(s, id, m?.fights ?? [], m?.villagerDeaths.mine), out);
      setAnalysisLang("en"); const ph = compositionsByPhase(s, [], id); strings(ph, out);
      setAnalysisLang("en"); strings(oneDiffRatings(s, ph), out);
      for (const x of out) if (FR.test(x)) bad.add(x);
    }
    setAnalysisLang("en"); const o = new Set<string>(); strings([...playerTitles(s).values()], o); strings(ageRace(s), o); strings(scoreLeaders(s), o); strings(mvp(s), o);
    for (const x of o) if (FR.test(x)) bad.add(x);
  }
  writeFileSync("/tmp/fr-left.txt", [...bad].join("\n"));
});
