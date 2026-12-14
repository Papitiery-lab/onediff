// The game plan told the way a teammate would: who does what at each age, what is coming from the
// other team and who answers it, and what to take on the map. Every line names the player (civ) it
// is for. Pure: lines are message keys (namespace Aoe4Teams.brief) with values the caller formats.

import type { Age, Ref, UnitPick } from "./armies";
import { CIV_PROFILES, type PlayerPlan, type Role } from "./teams";

/** A value of a line: text, number, civs to list, units to list (with a count), or "civ with unit" pairs. */
export type BriefValue = string | number | { civs: string[] } | { units: Ref[]; count?: number } | { answers: { civ: string; unit: Ref }[] };
/** `against`: the enemy civs a threat line is about, to group them per enemy. */
export type BriefLine = { key: string; values: Record<string, BriefValue>; against?: string[] };
export type AgeCell = { civ: string; line: BriefLine; units: UnitPick[] };
export type AgePlan = { age: Age; cells: AgeCell[]; together: BriefLine[] };
export type Briefing = { ages: AgePlan[]; threats: BriefLine[]; actions: BriefLine[] };

/** What the briefing needs from the map sheet (maps/maps.ts). */
export type BriefMap = {
  sacredSites: string;
  tradePosts: string;
  features: string[];
  kind: string;
  openness: string;
  gold: { exposure: string };
};

const EARLY = new Set<Role>(["rush", "pressure"]);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const armyAt = (p: PlayerPlan, age: Age) => p.armies.find((a) => a.age === age)?.units ?? [];
const refs = (p: PlayerPlan, units: UnitPick[]) => units.map((u) => ({ civ: p.civ, id: u.id }));
/** When the player reaches an age, from their plan's timings. */
function reach(p: PlayerPlan, age: 2 | 3): number | null {
  const t = p.timings.find((x) => x.key === (age === 2 ? "feudal" : "castle"));
  return t ? t.from : null;
}
/** When the first hit of an enemy lands: rush units around 2 min, a Feudal push a minute after Feudal. */
const hitAt = (p: PlayerPlan) => (p.role === "rush" ? 120 : (reach(p, 2) ?? 300) + 30);

/** Civs good at monks: they take sacred sites and relics. */
const MONK_CIVS = new Set(["holy_roman_empire", "abbasid_dynasty", "delhi_sultanate", "rus", "ayyubids", "byzantines", "order_of_the_dragon"]);

export function briefing(players: PlayerPlan[], enemies: PlayerPlan[], map?: BriefMap | null): Briefing {
  const early = players.filter((p) => EARLY.has(p.role)).sort((a, b) => hitAt(a) - hitAt(b));
  const greedy = players.filter((p) => !EARLY.has(p.role));

  // Imperial siege: one player brings it, the one who booms or rushes the Castle, else the last one.
  const siegeBy = greedy.find((p) => p.position === "pocket") ?? greedy[0] ?? players[players.length - 1];
  const theirRanged = enemies.flatMap((e) => armyAt(e, 3)).filter((u) => u.kind === "ranged").length;
  const theirAll = enemies.flatMap((e) => armyAt(e, 3)).length || 1;
  const siege = theirRanged / theirAll >= 0.4 ? "mangonel" : "bombard";

  const ages: AgePlan[] = ([2, 3, 4] as Age[]).map((age) => {
    const cells = players.map((p): AgeCell => {
      const units = armyAt(p, age);
      const main = refs(p, units.slice(0, 2));
      if (age === 4) return { civ: p.civ, units, line: { key: p === siegeBy ? "imperialSiege" : "imperial", values: { units: { units: main }, siege } } };
      const time = clock(age === 2 ? (p.role === "rush" ? 60 : (reach(p, 2) ?? 300)) : (reach(p, 3) ?? 660));
      return { civ: p.civ, units, line: { key: `age${age}`, values: { role: p.role, time, feudal: clock(reach(p, 2) ?? 300), units: { units: main } } } };
    });
    // Together: the melee line, the shots behind, the cavalry on the flanks.
    const together: BriefLine[] = [];
    for (const kind of ["front", "ranged", "cav"] as const) {
      const list = players.flatMap((p) => refs(p, armyAt(p, age).filter((u) => (u.kind ?? "front") === kind)));
      if (list.length) together.push({ key: `together.${kind}`, values: { units: { units: list } } });
    }
    return { age, cells, together };
  });

  const threats: BriefLine[] = [];
  if (enemies.length) {
    // 1. Their early hit, and what each of us has ready before it lands.
    const hitters = enemies.filter((e) => EARLY.has(e.role)).sort((a, b) => hitAt(a) - hitAt(b));
    if (hitters.length) {
      const first = hitAt(hitters[0]);
      const their = hitters.flatMap((e) => refs(e, armyAt(e, 2).slice(0, 1)));
      const hitCivs = hitters.map((e) => e.civ);
      threats.push({ key: "earlyHit", against: hitCivs, values: { civs: { civs: hitters.map((e) => e.civ) }, role: hitters[0].role, time: clock(first), units: { units: their } } });
      for (const p of players) {
        const army = armyAt(p, 2);
        const answer = army.find((u) => u.against.some((r) => hitters.some((e) => e.civ === r.civ))) ?? army.find((u) => u.why !== "core") ?? army[0];
        if (!answer) continue;
        const ready = clock(Math.max(60, first - 30));
        threats.push({ key: EARLY.has(p.role) ? "earlyMeet" : "earlyHold", against: hitCivs, values: { civ: p.civ, units: { units: refs(p, [answer]), count: 5 }, time: ready } });
      }
    }
    // 2. Their greedy players: our earliest player punishes them.
    const theirGreedy = enemies.filter((e) => !EARLY.has(e.role));
    if (theirGreedy.length) {
      const plan = theirGreedy.some((e) => e.role === "boom") ? "boom" : "fastCastle";
      const hunter = early[0];
      if (hunter)
        threats.push({
          key: "punish",
          against: theirGreedy.map((e) => e.civ),
          values: { civs: { civs: theirGreedy.map((e) => e.civ) }, plan, civ: hunter.civ, time: clock((reach(hunter, 2) ?? 300) + 30), units: { units: refs(hunter, armyAt(hunter, 2).slice(0, 2)) } },
        });
      else threats.push({ key: "punishNone", against: theirGreedy.map((e) => e.civ), values: { civs: { civs: theirGreedy.map((e) => e.civ) }, plan } });
    }
    // 3. Each enemy's Castle army, and which of us answers it with what.
    const castle: { civs: string[]; units: Ref[]; answers: { civ: string; unit: Ref }[] }[] = [];
    for (const e of enemies) {
      const core = armyAt(e, 3)[0];
      if (!core) continue;
      const answers = players.flatMap((p) => {
        const u = armyAt(p, 3).find((x) => x.against.some((r) => r.civ === e.civ && r.id === core.id));
        return u ? [{ civ: p.civ, unit: { civ: p.civ, id: u.id } }] : [];
      });
      if (!answers.length) continue;
      // Same answer to two civs (lancers against French and Ottoman cavalry): one line.
      const same = castle.find((c) => JSON.stringify(c.answers) === JSON.stringify(answers));
      if (same) {
        same.civs.push(e.civ);
        same.units.push({ civ: e.civ, id: core.id });
      } else castle.push({ civs: [e.civ], units: [{ civ: e.civ, id: core.id }], answers });
    }
    for (const c of castle) threats.push({ key: "castleArmy", against: [...c.civs], values: { civs: { civs: c.civs }, units: { units: c.units }, answers: { answers: c.answers } } });
    // 4. Their trade: our cavalry raids it.
    const traders = enemies.filter((e) => CIV_PROFILES[e.civ]?.trade);
    const raider = players.map((p) => ({ p, u: armyAt(p, 3).find((u) => u.kind === "cav") })).find((x) => x.u);
    if (traders.length && raider && (!map || !map.features.includes("noTrade")))
      threats.push({ key: "raidTrade", against: traders.map((e) => e.civ), values: { civs: { civs: traders.map((e) => e.civ) }, civ: raider.p.civ, units: { units: refs(raider.p, [raider.u!]) } } });
  }

  const actions: BriefLine[] = [];
  if (map) {
    const taken = new Set<string>();
    const pickPlayer = (prefer: (p: PlayerPlan) => boolean) => players.find((p) => prefer(p) && !taken.has(p.civ)) ?? players.find((p) => !taken.has(p.civ)) ?? players[0];
    // Map control: the earliest player.
    if (early[0]) {
      actions.push({ key: map.gold.exposure === "exposed" ? "controlGold" : "control", values: { civ: early[0].civ } });
      taken.add(early[0].civ);
    }
    // The boomer secures their economy (and is busy with it).
    for (const p of players.filter((x) => x.role === "boom")) {
      actions.push({ key: map.gold.exposure === "exposed" ? "boomTower" : "boomSafe", values: { civ: p.civ } });
      if (players.length > 1) taken.add(p.civ);
    }
    // Sacred sites and relics: a monk civ, else the Castle player, else the pocket.
    const sites = Number.parseInt(map.sacredSites, 10);
    {
      const monk = pickPlayer((p) => MONK_CIVS.has(p.civ) || p.role === "fastCastle" || p.position === "pocket");
      actions.push({ key: sites > 0 ? "sacred" : "relics", values: { civ: monk.civ, n: sites > 0 ? sites : 0 } });
      taken.add(monk.civ);
    }
    // Trade, in team games, when the map has posts.
    const posts = Number.parseInt(map.tradePosts, 10);
    if (players.length >= 2 && posts > 0 && !map.features.includes("noTrade")) {
      // The pocket trades (safe behind the flanks), a trade civ first.
      const trader =
        players.find((p) => CIV_PROFILES[p.civ]?.trade && p.position === "pocket") ??
        players.find((p) => p.position === "pocket") ??
        players.find((p) => CIV_PROFILES[p.civ]?.trade && !EARLY.has(p.role)) ??
        players.find((p) => CIV_PROFILES[p.civ]?.trade);
      if (trader) actions.push({ key: "trade", values: { civ: trader.civ, n: posts } });
    }
    if (map.kind !== "land" && map.features.includes("naval")) actions.push({ key: "water", values: { civ: (greedy[0] ?? players[0]).civ } });
    if (map.openness === "open") {
      const raider = players.map((p) => ({ p, u: armyAt(p, 2).find((u) => u.kind === "cav") })).find((x) => x.u);
      if (raider) actions.push({ key: "openRaid", values: { civ: raider.p.civ, units: { units: refs(raider.p, [raider.u!]) } } });
    }
  }
  return { ages, threats, actions: actions.slice(0, 6) };
}
