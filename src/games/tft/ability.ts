// Reads the English text of a champion's ability (wiki) and turns it into effects the simulator can play: damage (with its
// scaling and its targets), shield, heal, stun and short self buffs. It is a reading of prose, so what it cannot read is left out
// (summons, transformations, stacking marks...) and the simulator says which spells it could not model.

export type Amount = { ad: number; ap: number; maxHp: number; flat: number };
export type Hit = {
  type: "physical" | "magic" | "true";
  amount: Amount;
  /** Number of times it lands (missiles, bullets...). */
  count: number;
  /** Radius in hexes around the target (0: the target only), or around the caster when `adjacent`. */
  radius: number;
  adjacent: boolean;
  /** Number of nearest enemies hit, when the text says so. */
  targets: number;
  allEnemies: boolean;
};
export type AbilityFx = {
  hits: Hit[];
  shield: { amount: Amount; seconds: number } | null;
  heal: Amount | null;
  /** Seconds of stun (or knock-up) on the enemies the damage reaches. */
  stun: number;
  /** Self buffs: attack speed in %, durability in %, omnivamp in %, for `seconds` (0: until the end). */
  buff: { as: number; durability: number; omnivamp: number; seconds: number } | null;
};

const NUM = String.raw`\d+(?:\.\d+)?`;
const GROUP = String.raw`${NUM}(?:\/${NUM})*`;

/** "28/42/400" at 1, 2 or 3 stars. The wiki fills the 3-star column of some champions with placeholders (999, 9999...): it is then
 *  capped at 1.5x the 2-star value, the usual step. A fourth value is kept when it is not a placeholder. */
export function starValue(group: string, star: number): number {
  const v = group.split("/").map(Number);
  if (v.length === 1) return v[0];
  const i = Math.min(Math.max(star, 1), v.length) - 1;
  const raw = v[i];
  if (star >= 3 && v.length >= 3 && v[1] > 0) {
    const cap = v[1] * (star === 3 ? 1.5 : 2.2);
    if (raw > cap) return Math.round(cap * 100) / 100;
  }
  return raw;
}

const empty = (): Amount => ({ ad: 0, ap: 0, maxHp: 0, flat: 0 });
const isEmpty = (a: Amount) => !a.ad && !a.ap && !a.maxHp && !a.flat;

/** Terms like "70/105/5000% AD + 10/15/999% AP" or "10% max HP + 275/325/375% AP", for one star. */
export function parseAmount(text: string, star: number): Amount {
  const out = empty();
  const re = new RegExp(String.raw`(${GROUP})\s*%?\s*(AD|AP|max HP|max Health|HP|bonus AD|bonus AP)?`, "gi");
  for (const m of text.matchAll(re)) {
    const label = (m[2] ?? "").toLowerCase();
    const v = starValue(m[1], star);
    if (!Number.isFinite(v)) continue;
    if (/ad/.test(label) && !/max/.test(label)) out.ad += v;
    else if (/ap/.test(label)) out.ap += v;
    else if (/hp|health/.test(label)) out.maxHp += v;
    else if (m[0].includes("%")) continue;
    else if (v > 20) out.flat += v;
  }
  return out;
}

const sentences = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-Z(])/);

const PROJECTILE = String.raw`(?:missiles?|bullets?|fox-fires?|bolts?|daggers?|arrows?|shots?|projectiles?|orbs?|blades?|stars?|knives)`;

/** Number of projectiles of a spell whose damage is "each", when the count is not in the same sentence ("Start combat with 6 fox-fires",
 *  "fire (16 + 1 per 35% bonus AS) missiles": the base count, bonuses from stats are left out). 1 when none is found. */
function projectileCount(text: string, sentence: string): number {
  for (const src of [sentence, text]) {
    const base = src.match(new RegExp(String.raw`\((\d+)\s*\+[^)]*\)\s+${PROJECTILE}`, "i"));
    if (base) return Math.min(40, Number(base[1]));
    const plain = src.match(new RegExp(String.raw`(?:with|fire|launch|throw|shoot|release|summon)s?\s+(?:up to\s+)?(\d+)\s+${PROJECTILE}`, "i"));
    if (plain) return Math.min(40, Number(plain[1]));
  }
  return 1;
}

/** Effects of an ability at a star level. `fx.hits` is empty when no damage could be read. */
export function parseAbility(text: string | null | undefined, star: number): AbilityFx {
  const fx: AbilityFx = { hits: [], shield: null, heal: null, stun: 0, buff: null };
  if (!text) return fx;
  for (const s of sentences(text)) {
    // "If in the flow, instead launch a heart...": an alternative to the main effect, not an addition.
    if (/\binstead\b/i.test(s) && /^(?:If|Every \d+(?:st|nd|rd|th))\b/i.test(s.trim())) continue;
    // "Every 3rd cast, ...": it happens once in N casts, so one Nth of a hit on average.
    const nth = s.trim().match(/^Every (\d+)(?:st|nd|rd|th) cast\b/i);
    const damageStart = fx.hits.length;
    const damage = [...s.matchAll(/(magic|physical|true)\s+(?:bonus\s+)?damage/gi)];
    let from = 0;
    for (const d of damage) {
      const before = s.slice(from, d.index);
      const verb = Math.max(before.lastIndexOf("deal"), before.lastIndexOf("Deal"));
      const window = verb >= 0 ? before.slice(verb) : before;
      from = (d.index ?? 0) + d[0].length;
      const amount = parseAmount(window.replace(/^deal(?:s|ing)?/i, ""), star);
      if (isEmpty(amount)) continue;
      const type = d[1].toLowerCase() as Hit["type"];
      const each = /each/i.test(s);
      const countM = each ? s.match(new RegExp(String.raw`(?:^|[\s(])(${GROUP})(?:-part)?\s+(?:bonus\s+)?(?:[a-z-]+\s+)?([a-z-]+s)\b`, "i")) : null;
      const noun = countM?.[2]?.toLowerCase() ?? "";
      const read = countM && !/^(hexes|seconds|enemies|allies|attacks|casts|stacks|times)$/.test(noun) ? Math.min(40, Math.max(1, Math.round(starValue(countM[1], star)))) : 0;
      const count = read || (each ? projectileCount(text, s) : 1);
      const within = s.match(/within (\d+) hex/i) ?? s.match(/in an? (\d+) hex (?:area|radius|circle|zone)/i) ?? s.match(/in a (\d+) hex/i);
      const near = s.match(/(\d+) (?:nearest|closest|nearby)(?: \w+)? enem/i) ?? s.match(/up to (\d+) (?:nearby|nearest)? ?enem/i);
      const bounce = s.match(/bouncing until damaging enemies (\d+) times, reducing its damage by (\d+)% each hit(?: \(Minimum damage: (\d+)%\))?/i) ?? text.match(/bouncing until damaging enemies (\d+) times, reducing its damage by (\d+)% each hit(?: \(Minimum damage: (\d+)%\))?/i);
      let bounced = count;
      if (bounce && count === 1) {
        // A ricochet that loses a share of its damage on each hit: the sum of the damage of every hit, in first-hit units.
        const keep = 1 - Number(bounce[2]) / 100;
        const floor = Number(bounce[3] ?? 0) / 100;
        bounced = 0;
        for (let k = 0; k < Number(bounce[1]); k++) bounced += Math.max(floor, keep ** k);
        bounced = Math.round(bounced * 100) / 100;
      }
      fx.hits.push({
        type,
        amount,
        count: bounced,
        radius: within ? Number(within[1]) : /adjacent/i.test(s) ? 1 : 0,
        adjacent: /adjacent/i.test(s),
        targets: near ? Number(near[1]) : 1,
        allEnemies: /all enemies|every enemy/i.test(s) && !/within|adjacent/i.test(s),
      });
    }
    if (nth && Number(nth[1]) > 1) for (const h of fx.hits.slice(damageStart)) h.count /= Number(nth[1]);
    const shield = s.match(/(?:gain|grant)s?\s+([^.]*?)\s*(?:as\s+)?shield(?:\s+for\s+(\d+(?:\.\d+)?)\s*seconds?)?/i);
    if (shield && !fx.shield) {
      const amount = parseAmount(shield[1], star);
      if (!isEmpty(amount)) fx.shield = { amount, seconds: shield[2] ? Number(shield[2]) : 4 };
    }
    const heal = s.match(/\bheal(?:s|ing)?\s+(?:for\s+)?([^.,]*?)\s*(?:\bhealth\b|\bover\b|\band\b|,|\.|$)/i);
    if (heal && !fx.heal && !/allies|ally/i.test(heal[0])) {
      const amount = parseAmount(heal[1], star);
      if (!isEmpty(amount)) fx.heal = amount;
    }
    const stun = s.match(/(?:stun(?:ning)?|knock(?:ing)? up|knocks up)[^.]*?(?:for\s+)?(\d+(?:\.\d+)?)\s*seconds?/i);
    if (stun && !fx.stun) fx.stun = Math.min(3, Number(stun[1]));
    const as = s.match(/gain\s+(\d+(?:\.\d+)?)%\s+attack speed(?:\s+for\s+(?:the next\s+)?(\d+)\s*seconds?)?/i);
    const dur = s.match(/gain\s+(\d+(?:\.\d+)?)%\s+durability(?:\s+for\s+(\d+)\s*seconds?)?/i);
    const omni = s.match(/gain\s+(\d+(?:\.\d+)?)%\s+omnivamp/i);
    if (as || dur || omni) {
      const secs = Number(as?.[2] ?? dur?.[2] ?? 0);
      fx.buff = { as: Number(as?.[1] ?? 0) + (fx.buff?.as ?? 0), durability: Number(dur?.[1] ?? 0) + (fx.buff?.durability ?? 0), omnivamp: Number(omni?.[1] ?? 0) + (fx.buff?.omnivamp ?? 0), seconds: fx.buff?.seconds ?? secs };
    }
  }
  return fx;
}

/** Value of an amount for a caster. Ability power counts from a base of 100. */
export function evalAmount(a: Amount, c: { ad: number; ap: number; maxHp: number }): number {
  return (a.ad / 100) * c.ad + (a.ap / 100) * (100 + c.ap) + (a.maxHp / 100) * c.maxHp + a.flat;
}

/**
 * Seconds between two casts for champions that cast on a timer instead of filling mana ("Cannot attack, instead every 3 seconds",
 * "Every 4 seconds, cast", "Every second, zap"). Null for the others.
 */
export function castPeriod(text: string | null | undefined, mana: number): number | null {
  if (!text) return null;
  const noAttack = /cannot attack/i.test(text);
  if (!noAttack && mana >= 10) return null;
  const m = text.match(/every (\d+(?:\.\d+)?|second)\s*(?:seconds?)?\s*,?\s*(?:instead\s*,?\s*)?(?:cast|zap|gain|deal|fire)/i) ?? text.match(/instead every (\d+(?:\.\d+)?) seconds/i);
  if (!m) return null;
  const v = m[1] === "second" ? 1 : Number(m[1]);
  return v > 0 && v <= 10 ? v : null;
}
