// Combat simulator: a simple, deterministic estimate of a TFT fight from the champions' base stats.
// No traits, items, positions or star levels: melee champions need a moment to reach the fight, everyone hits the front-most
// enemy still standing, mana fills with each attack and the ability is a single hit worth three times the attack damage.

export type SimUnit = { id: string; name: string; icon: string; ability: string | null; hp: number; armor: number; mr: number; ad: number; as: number; range: number; mana: number; startMana: number };
export type SimEvent = { t: number; kind: "cast" | "death"; unit: number };
export type SimResult = {
  /** Health of every unit (team A first, then team B), every 0.5 s. */
  frames: { t: number; hp: number[]; mana: number[] }[];
  events: SimEvent[];
  winner: "a" | "b" | "draw";
  survivors: number;
  seconds: number;
};

const TICK = 0.1;
const MAX_SECONDS = 60;
const MANA_PER_ATTACK = 10;
const reduce = (dmg: number, resist: number) => (dmg * 100) / (100 + Math.max(0, resist));

export function simulate(a: SimUnit[], b: SimUnit[]): SimResult {
  const units = [...a, ...b];
  const side = (i: number) => (i < a.length ? 0 : 1);
  const hp = units.map((u) => u.hp);
  const mana = units.map((u) => u.startMana);
  const next = units.map((u) => (u.range <= 1 ? 1.5 : 0.5) + 0.5 / Math.max(u.as, 0.1));
  const events: SimEvent[] = [];
  const frames: SimResult["frames"] = [{ t: 0, hp: [...hp], mana: [...mana] }];
  const alive = (i: number) => hp[i] > 0;
  const target = (i: number) => units.findIndex((_, j) => side(j) !== side(i) && alive(j));

  let t = 0;
  while (t < MAX_SECONDS && a.some((_, i) => alive(i)) && b.some((_, i) => alive(a.length + i))) {
    t = Math.round((t + TICK) * 10) / 10;
    const damage = new Array<number>(units.length).fill(0);
    units.forEach((u, i) => {
      if (!alive(i) || next[i] > t) return;
      const j = target(i);
      if (j < 0) return;
      const cast = u.mana > 0 && mana[i] >= u.mana;
      if (cast) {
        damage[j] += reduce(u.ad * 3, units[j].mr);
        mana[i] = 0;
        events.push({ t, kind: "cast", unit: i });
      } else {
        damage[j] += reduce(u.ad, units[j].armor);
        mana[i] += MANA_PER_ATTACK;
      }
      next[i] = t + 1 / Math.max(u.as, 0.1);
    });
    units.forEach((_, i) => {
      if (damage[i] <= 0 || !alive(i)) return;
      hp[i] = Math.max(0, hp[i] - damage[i]);
      if (hp[i] === 0) events.push({ t, kind: "death", unit: i });
    });
    if (Math.round(t * 10) % 5 === 0) frames.push({ t, hp: hp.map((x) => Math.round(x)), mana: [...mana] });
  }
  const left = [a.filter((_, i) => alive(i)).length, b.filter((_, i) => alive(a.length + i)).length];
  if (frames[frames.length - 1].t !== t) frames.push({ t, hp: hp.map((x) => Math.round(x)), mana: [...mana] });
  return {
    frames,
    events,
    winner: left[0] > 0 && left[1] === 0 ? "a" : left[1] > 0 && left[0] === 0 ? "b" : "draw",
    survivors: Math.max(left[0], left[1]),
    seconds: t,
  };
}

/** A simulator unit from a champion's stats; missing stats fall back to a plain 1-cost body. */
export function toSimUnit(c: { id: string; name: string; icon: string; ability: string | null; stats: { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number } | null }): SimUnit {
  const s = c.stats ?? {};
  return { id: c.id, name: c.name, icon: c.icon, ability: c.ability, hp: s.hp ?? 500, armor: s.armor ?? 20, mr: s.magicResist ?? 20, ad: s.damage ?? 50, as: s.attackSpeed ?? 0.7, range: s.range ?? 1, mana: s.mana ?? 0, startMana: s.initialMana ?? 0 };
}
