// Reflex audit (09/12): every player facing heavy cavalry in Feudal Age or a tower rush, answered or not.
// AUDIT_DIR=<dir> npx vitest run --config scripts/aoe4-audit/vitest.audit.config.ts scripts/aoe4-audit/reflex.audit.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { test, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { reflexReadings } from "@/games/aoe4/analysis/reflexes";

const dir = process.env.AUDIT_DIR ?? "";

test("reflexes", { timeout: 3_600_000 }, () => {
  const lines: string[] = [];
  for (const f of readdirSync(join(dir, "summaries")).filter((x) => x.endsWith(".json.gz"))) {
    let s: GameSummary;
    try {
      s = JSON.parse(gunzipSync(readFileSync(join(dir, "summaries", f))).toString());
    } catch {
      continue;
    }
    if (!Array.isArray(s.players)) continue;
    for (const p of s.players)
      for (const r of reflexReadings(s, Number(p.profileId), true))
        lines.push(JSON.stringify({ gameId: s.gameId, profileId: Number(p.profileId), civ: p.civilization, result: p.result, team: s.players.length > 2, key: r.key, good: r.good, lost: r.villagersLost, title: r.title }));
  }
  writeFileSync(join(dir, "reflexes.jsonl"), lines.join("\n"));
});
