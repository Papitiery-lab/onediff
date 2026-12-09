// Large-scale audit of the AoE IV game analysis (08/12). Runs the site's own analysis code over a
// folder of cached aoe4world summaries and writes one JSON line per player and game.
// Not a unit test: run with `AUDIT_DIR=<dir> npx vitest run --config scripts/aoe4-audit/vitest.audit.config.ts`
// (<dir> holds picked.json and summaries/*.json.gz, see scripts/aoe4-audit/collect.mjs).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { expect, test, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "@/games/aoe4/analysis/aoe4";
import { compositionsByPhase } from "@/games/aoe4/analysis/compositions";
import { economyReport, unitCosts } from "@/games/aoe4/analysis/economy";
import { itemKey } from "@/games/aoe4/analysis/game";
import { matchupReport } from "@/games/aoe4/analysis/matchup";
import { townCenterIdle } from "@/games/aoe4/analysis/missed";
import { forcedStops } from "@/games/aoe4/analysis/pressure";
import { defenseReadings } from "@/games/aoe4/analysis/defense";
import { guardedDefenseReadings, reflexReadings } from "@/games/aoe4/analysis/reflexes";
import { topPriorities } from "@/games/aoe4/analysis/priorities";
import { playerMarks } from "@/games/aoe4/analysis/pro-benchmarks";
import { townCenterSummary, villagerTimes } from "@/games/aoe4/analysis/villagers";
import { isMilitary } from "@/games/aoe4/analysis/army";
import { getUnits } from "@/games/aoe4/data/counters";
import { setAnalysisLang } from "@/i18n/analysis-lang";

const dir = process.env.AUDIT_DIR ?? "";
const VILL = /^(mounted_|gilded_)?villager$/;

type Picked = { mode: string; bracket: string; gameId: number; rating: number; map: string; teams: { player: { profile_id: number; rating: number | null; mmr: number | null } }[][] };

const by = (L: number[], t: number) => L.filter((x) => x > 0 && x <= t).length;

function villagerDeaths(p: SummaryPlayer): number[] {
  return p.buildOrder.filter((b) => b.type === "Unit" && VILL.test(itemKey(b.icon))).flatMap((b) => b.destroyed).sort((a, b) => a - b);
}

test("extract", { timeout: 3_600_000 }, async () => {
  expect(existsSync(join(dir, "picked.json"))).toBe(true);
  setAnalysisLang("fr");
  const units = await getUnits();
  const cost = unitCosts(units as never);
  const picked: Picked[] = JSON.parse(readFileSync(join(dir, "picked.json"), "utf8"));
  const meta = new Map(picked.map((p) => [p.gameId, p]));
  const files = readdirSync(join(dir, "summaries")).filter((f) => f.endsWith(".json.gz"));
  const lines: string[] = [];
  let errors = 0;
  for (const f of files) {
    const gameId = Number(f.split(".")[0]);
    const m = meta.get(gameId);
    if (!m) continue;
    const s: GameSummary = JSON.parse(gunzipSync(readFileSync(join(dir, "summaries", f))).toString());
    if (!Array.isArray(s.players) || s.players.length < 2) continue;
    const ratingOf = new Map(m.teams.flat().map((t) => [t.player.profile_id, t.player.rating ?? t.player.mmr]));
    const stops = forcedStops(s);
    for (const me of s.players) {
      try {
        const id = Number(me.profileId);
        const facts = computeFacts(me);
        const phases = compositionsByPhase(s, units as never, id);
        const mu = matchupReport(s, id);
        const eco = economyReport(s, id, mu?.fights ?? [], cost);
        const myEco = eco?.players.find((p) => p.profileId === id);
        const reflexes = reflexReadings(s, id);
        const readings = [...(mu?.readings ?? []), ...guardedDefenseReadings(defenseReadings(s, id, mu?.fights ?? [], mu?.villagerDeaths.mine ?? []), reflexes)];
        const { top, strengths } = topPriorities({ summary: s, me, facts, economy: eco, ages: [], timings: [], income10: myEco?.income10 ?? null, phases, cost, readings });
        const vil = villagerTimes(me);
        const vdead = villagerDeaths(me);
        const alive = (t: number) => by(vil, t) + vil.filter((x) => x === 0).length - vdead.filter((x) => x <= t).length;
        const idle100 = townCenterIdle(me, s.duration, 100);
        const denied = stops.filter((x) => x.victim === id).reduce((n, x) => n + x.denied, 0);
        const marks = playerMarks(me, s.duration);
        const mil: Record<string, number> = {};
        for (const b of me.buildOrder) {
          if (b.type !== "Unit") continue;
          const key = itemKey(b.icon);
          if (VILL.test(key) || !isMilitary(key)) continue;
          const n = b.finished.filter((t) => t > 0).length;
          if (n) mil[key] = (mil[key] ?? 0) + n;
        }
        const myTeam = Number(me.team);
        const mates = s.players.filter((p) => Number(p.team) === myTeam);
        const foes = s.players.filter((p) => Number(p.team) !== myTeam);
        const teamLost = eco?.players.filter((p) => Number(p.team) === myTeam).reduce((n, p) => n + p.lostValue, 0) ?? null;
        const foeLost = eco?.players.filter((p) => Number(p.team) !== myTeam).reduce((n, p) => n + p.lostValue, 0) ?? null;
        const choice = phases
          .map((ph) => {
            const side = ph.sides.find((x) => x.players.some((p) => p.name === me.name));
            const mine = side?.players.find((p) => p.name === me.name);
            return mine && mine.score !== null ? { age: ph.age, score: mine.score } : null;
          })
          .filter(Boolean);
        lines.push(
          JSON.stringify({
            gameId, mode: m.mode, bracket: m.bracket, gameRating: m.rating, map: s.mapName, duration: s.duration, winReason: s.winReason,
            profileId: id, rating: ratingOf.get(id) ?? null, civ: me.civilization, result: me.result, teamSize: mates.length,
            mates: mates.filter((p) => p !== me).map((p) => p.civilization), foes: foes.map((p) => p.civilization),
            feudal: facts.feudalAt, castle: facts.castleAt, imperial: facts.imperialAt,
            vBuiltFacts: facts.villagersBuilt, vBuilt: by(vil, 1e9), vStart: vil.filter((x) => x === 0).length,
            v5: by(vil, 300), v8: by(vil, 480), v10: by(vil, 600), v15: by(vil, 900), v20: by(vil, 1200), v25: by(vil, 1500),
            alive10: alive(600), alive15: alive(900), alive20: alive(1200), alive25: alive(1500), alive30: alive(1800),
            peakAlive: Math.max(0, ...[...vil.filter((x) => x > 0), ...vdead].map((t) => alive(t))),
            mounted: me.buildOrder.filter((b) => b.type === "Unit" && itemKey(b.icon) === "mounted_villager").reduce((n, b) => n + b.finished.filter((t) => t > 0).length, 0),
            gilded: me.buildOrder.filter((b) => b.type === "Unit" && itemKey(b.icon) === "gilded_villager").reduce((n, b) => n + b.finished.filter((t) => t > 0).length, 0),
            v100At: vil.filter((x) => x > 0)[99] ?? null,
            vLost: vdead.length, vLost10: vdead.filter((x) => x <= 600).length, vLost20: vdead.filter((x) => x <= 1200).length,
            gap: facts.longestVillagerGap ? facts.longestVillagerGap.to - facts.longestVillagerGap.from : null,
            bank: facts.averageBank, rawBank: facts.rawBank,
            kills: facts.kills, losses: facts.losses, apm: facts.apm,
            income10: myEco?.income10 ?? null, lostValue: myEco?.lostValue ?? null, teamLost, foeLost,
            idle: idle100 && { window: idle100.window, idle: idle100.idle, missed: idle100.missedResources, tcs: idle100.townCenters },
            denied,
            tcMax: townCenterSummary(me).max, secondTc: marks.secondTc ?? null, firstArmy: marks.firstArmy ?? null, army7: marks.army7 ?? null, army10: marks.army10 ?? null,
            choice, mil, reflexes: reflexes.map((r) => ({ key: r.key, good: r.good, lost: r.villagersLost })),
            top: top.map((p) => ({ id: p.id, impact: p.impact, ...(process.env.AUDIT_TEXT ? { title: p.title, why: p.why, fix: p.fix } : {}) })), strengths: strengths.length, strengthsAll: strengths,
            ...(process.env.AUDIT_TEXT ? { strengthsText: strengths, name: me.name } : {}),
            scores: me.scores, gathered: me.totalResourcesGathered, spent: me.totalResourcesSpent,
          }),
        );
      } catch (e) {
        errors++;
        if (errors < 5) console.error(gameId, me.profileId, e);
      }
    }
  }
  writeFileSync(join(dir, "players.jsonl"), lines.join("\n"));
  console.log(`players: ${lines.length}, errors: ${errors}, games: ${files.length}`);
});
