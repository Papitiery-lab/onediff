import type { Battle, Pokemon, Side } from "@pkmn/sim";

/**
 * The site's opponent: a scripted player, not an AI. It reads the battle the way a decent player does and follows
 * simple rules: bring the Pokémon that match up best against the team it sees, hit with the attack that does the most
 * (type, STAB, stats, accuracy, spread), open with Fake Out, set Tailwind or Trick Room early, protect now and then,
 * and switch out when it is badly threatened and has nothing useful to do. A pinch of chance keeps it from being
 * predictable.
 */

type Rand = () => number;
type MoveData = ReturnType<Battle["dex"]["moves"]["get"]>;

const PROTECT = new Set(["protect", "detect", "spikyshield", "kingsshield", "banefulbunker", "silktrap", "burningbulwark", "obstruct", "maxguard"]);
const REDIRECT = new Set(["followme", "ragepowder", "spotlight"]);
const STATUSING: Record<string, string> = { spore: "slp", sleeppowder: "slp", hypnosis: "slp", yawn: "slp", thunderwave: "par", glare: "par", stunspore: "par", nuzzle: "par", willowisp: "brn", toxic: "tox", poisonpowder: "psn" };
/** Abilities that make a Pokémon immune to a type (the sim knows them all; these are the common ones). */
const ABSORB: Record<string, string[]> = {
  Ground: ["levitate", "eartheater"],
  Fire: ["flashfire", "wellbakedbody"],
  Water: ["waterabsorb", "stormdrain", "dryskin"],
  Electric: ["voltabsorb", "lightningrod", "motordrive"],
  Grass: ["sapsipper"],
};

const alive = (p: Pokemon | null | undefined): p is Pokemon => !!p && !p.fainted && p.hp > 0;
const foesOf = (side: Side) => side.foe.active.filter(alive);

function hitsFor(move: MoveData) {
  const m = move.multihit;
  return Array.isArray(m) ? (m[0] + m[1]) / 2 : typeof m === "number" ? m : 1;
}

/** Share of the target's remaining HP the attack should take (0 = useless), using the real stats of both. */
export function damageShare(battle: Battle, user: Pokemon, move: MoveData, target: Pokemon): number {
  if (move.category === "Status" || !alive(target)) return 0;
  const type = move.type;
  if (!battle.dex.getImmunity(type, target.getTypes())) return 0;
  if ((ABSORB[type] ?? []).includes(target.ability)) return 0;
  if (type === "Ground" && target.hasItem("airballoon")) return 0;
  const eff = 2 ** battle.dex.getEffectiveness(type, target);
  const stab = user.hasType(type) ? 1.5 : 1;
  const physical = move.category === "Physical";
  const atk = user.getStat(physical ? "atk" : "spa", false, true);
  const def = target.getStat(physical ? "def" : "spd", false, true);
  const bp = move.basePower || (move.damage === "level" ? 0 : 60);
  if (move.damage === "level") return Math.min(1, user.level / target.hp);
  if (move.ohko) return 0.3;
  const acc = move.accuracy === true ? 1 : move.accuracy / 100;
  const dmg = ((((2 * user.level) / 5 + 2) * bp * atk) / def / 50 + 2) * stab * eff * acc * hitsFor(move) * 0.93;
  return dmg / target.hp;
}

/** How well a Pokémon fares against the foes: the best hit it can land minus the worst it can take (types only). */
export function matchup(battle: Battle, mon: Pokemon, foes: Pokemon[]): number {
  if (!foes.length) return 0;
  const moves = mon.moveSlots.map((s) => battle.dex.moves.get(s.id)).filter((m) => m.category !== "Status");
  let score = 0;
  for (const foe of foes) {
    const offense = Math.max(0, ...moves.map((m) => (battle.dex.getImmunity(m.type, foe.getTypes()) ? 2 ** battle.dex.getEffectiveness(m.type, foe) : 0) * (mon.hasType(m.type) ? 1.5 : 1)));
    const defense = Math.max(...foe.getTypes().map((t) => (battle.dex.getImmunity(t, mon.getTypes()) ? 2 ** battle.dex.getEffectiveness(t, mon) : 0)));
    score += Math.log2(offense + 0.25) - Math.log2(defense + 0.25);
  }
  return score / foes.length;
}

type Option = { choice: string; score: number };

function statusScore(battle: Battle, side: Side, user: Pokemon, move: MoveData, target: Pokemon | null, doubles: boolean, rand: Rand): number {
  const id = move.id;
  const ally = doubles ? side.active.find((p) => alive(p) && p !== user) : undefined;
  if (PROTECT.has(id)) {
    if (user.lastMove && PROTECT.has(user.lastMove.id)) return 0;
    return doubles ? (user.hp < user.maxhp / 2 ? 0.45 : 0.22) * rand() * 2 : 0.08;
  }
  if (REDIRECT.has(id)) return ally ? 0.35 : 0;
  if (id === "helpinghand") return ally ? 0.3 : 0;
  if (id === "tailwind") return side.sideConditions.tailwind ? 0 : 0.75;
  if (id === "trickroom") {
    if (battle.field.pseudoWeather.trickroom) return 0;
    const mine = side.pokemon.filter(alive).map((p) => p.getStat("spe", true, true));
    const theirs = side.foe.pokemon.filter(alive).map((p) => p.getStat("spe", true, true));
    const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    return avg(mine) < avg(theirs) ? 0.85 : 0.05;
  }
  if (id in STATUSING) {
    if (!target || target.status || target.volatiles.substitute) return 0;
    if (STATUSING[id] === "slp" && battle.field.isTerrain("electricterrain")) return 0;
    if (!battle.dex.getImmunity(move.type, target.getTypes()) && move.type !== "Normal") return 0;
    return 0.5;
  }
  if (move.boosts && move.target === "self") {
    const raised = Object.keys(move.boosts).map((k) => user.boosts[k as keyof typeof user.boosts] ?? 0);
    return user.hp > user.maxhp * 0.7 && Math.max(...raised) < 2 ? 0.42 : 0.02;
  }
  if (move.heal || ["recover", "roost", "slackoff", "moonlight", "morningsun", "synthesis", "softboiled", "milkdrink", "shoreup", "strengthsap"].includes(id)) {
    return user.hp < user.maxhp / 2 ? 0.6 : 0.02;
  }
  if (id === "partingshot") return 0.3;
  if (["reflect", "lightscreen", "auroraveil"].includes(id)) return side.sideConditions[id] ? 0 : 0.4;
  return 0.12;
}

/** The targets a move can be aimed at in doubles: 1/2 = foes, -1/-2 = own side, 0 = no target to give. */
function targetsFor(move: { target?: string }, doubles: boolean): number[] {
  if (!doubles) return [0];
  switch (move.target) {
    case "normal":
    case "any":
    case "adjacentFoe":
      return [1, 2];
    case "adjacentAlly":
      return [-1, -2];
    case "adjacentAllyOrSelf":
      return [-1, -2];
    default:
      return [0];
  }
}

function moveOptions(battle: Battle, side: Side, slot: number, req: NonNullable<Side["activeRequest"]>, rand: Rand): Option[] {
  const doubles = side.active.length > 1;
  const user = side.active[slot];
  const data = "active" in req && req.active ? req.active[slot] : undefined;
  if (!alive(user) || !data) return [{ choice: "pass", score: 0 }];
  const out: Option[] = [];
  const mega = data.canMegaEvo ? " mega" : "";
  data.moves.forEach((m, i) => {
    if (m.disabled || m.pp === 0) return;
    const move = battle.dex.moves.get(m.id);
    for (const tgt of targetsFor(m, doubles)) {
      const allyPos = tgt < 0 ? -tgt - 1 : -1;
      if (allyPos === slot) continue;
      if (allyPos >= 0 && !alive(side.active[allyPos])) continue;
      const foes = foesOf(side);
      const target = tgt > 0 ? side.foe.active[tgt - 1] : !doubles ? foes[0] : null;
      if (tgt > 0 && !alive(target)) continue;
      let score: number;
      if (move.category === "Status") {
        score = statusScore(battle, side, user, move, target ?? foes[0] ?? null, doubles, rand);
      } else if (move.id === "fakeout" || move.id === "firstimpression") {
        score = user.activeTurns <= 1 && target && !target.hasType("Ghost") && target.ability !== "innerfocus" ? 0.95 : 0;
      } else {
        let share = 0;
        if (target) share = damageShare(battle, user, move, target);
        else if (move.target === "allAdjacentFoes" || move.target === "allAdjacent" || move.target === "all") {
          const spread = doubles && foes.length > 1 ? 0.75 : 1;
          share = foes.reduce((a, f) => a + Math.min(1.2, damageShare(battle, user, move, f) * spread), 0);
          if (move.target === "allAdjacent") {
            const ally = side.active.find((p) => alive(p) && p !== user);
            if (ally) share -= 1.5 * Math.min(1, damageShare(battle, user, move, ally) * spread);
          }
        } else if (foes[0]) share = damageShare(battle, user, move, foes[0]);
        const ko = target ? share >= 1 : false;
        score = Math.min(1.2, share) + (ko ? 0.4 + (move.priority > 0 ? 0.3 : 0) : 0);
        if (move.selfdestruct) score *= 0.4;
        if (move.self?.boosts && Object.values(move.self.boosts).some((v) => (v ?? 0) < 0)) score *= 0.9;
        if (move.flags.charge && !user.hasItem("powerherb")) score *= 0.5;
      }
      out.push({ choice: `move ${i + 1}${tgt ? ` ${tgt}` : ""}${mega}`, score: score * (0.88 + rand() * 0.24) });
    }
  });
  if (!out.length) out.push({ choice: `move 1${mega}`, score: 0.01 });

  // Out with a Pokémon that can do nothing useful and is threatened, when a teammate fares better.
  if (!data.trapped && !data.maybeTrapped) {
    const best = Math.max(...out.map((o) => o.score));
    const foes = foesOf(side);
    const here = matchup(battle, user, foes);
    if (best < 0.3 && here < -0.5) {
      for (const [i, p] of side.pokemon.entries()) {
        if (!alive(p) || p.isActive) continue;
        const there = matchup(battle, p, foes);
        if (there > here + 1) out.push({ choice: `switch ${i + 1}`, score: 0.3 + (there - here) * 0.1 });
      }
    }
  }
  return out;
}

/** Bench Pokémon (1-based request positions) sorted by matchup against the foes on the field. */
function bestSwitches(battle: Battle, side: Side, taken: Set<number>): number[] {
  const foes = foesOf(side);
  return side.pokemon
    .map((p, i) => ({ p, i: i + 1 }))
    .filter(({ p, i }) => alive(p) && !p.isActive && !taken.has(i))
    .sort((a, b) => matchup(battle, b.p, foes) - matchup(battle, a.p, foes))
    .map(({ i }) => i);
}

/** The choice of the scripted player for its current request, as Showdown's command ("move 1 2, switch 3"). */
export function chooseFor(battle: Battle, side: Side, rand: Rand = Math.random): string {
  const req = side.activeRequest;
  if (!req || req.wait) return "";
  if (req.teamPreview) {
    const size = req.maxChosenTeamSize ?? side.pokemon.length;
    const foes = side.foe.pokemon;
    const ranked = side.pokemon
      .map((p, i) => ({ i: i + 1, s: matchup(battle, p, foes) + rand() * 0.6 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, size)
      .map((x) => x.i);
    return `team ${ranked.join("")}`;
  }
  if (req.forceSwitch) {
    const taken = new Set<number>();
    return req.forceSwitch
      .map((must) => {
        if (!must) return "pass";
        const pick = bestSwitches(battle, side, taken)[0];
        if (!pick) return "pass";
        taken.add(pick);
        return `switch ${pick}`;
      })
      .join(", ");
  }
  const taken = new Set<number>();
  let megaUsed = false;
  return side.active
    .map((_, slot) => {
      const opts = moveOptions(battle, side, slot, req, rand).sort((a, b) => b.score - a.score);
      let pick = opts.find((o) => {
        const sw = /^switch (\d)/.exec(o.choice);
        return !sw || !taken.has(Number(sw[1]));
      }) ?? { choice: "move 1", score: 0 };
      if (pick.choice.endsWith(" mega")) {
        if (megaUsed) pick = { ...pick, choice: pick.choice.replace(/ mega$/, "") };
        megaUsed = true;
      }
      const sw = /^switch (\d)/.exec(pick.choice);
      if (sw) taken.add(Number(sw[1]));
      return pick.choice;
    })
    .join(", ");
}
