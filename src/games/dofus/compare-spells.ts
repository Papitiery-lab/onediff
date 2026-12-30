/** Spell by spell, what two builds deal: the same formula as the Poutch, critical hits counted for their chance. */
import type { Catalog } from "./catalog-lite";
import { SLOT_IDS, type Build } from "./model";
import { passivesFor } from "./passives";
import { elementOf, spellHit, type Element, type Target } from "./poutch/damage";
import { sheetOf } from "./poutch/sheet";
import { spellsOf, weaponOf, type SimSpell } from "./poutch/spells";
import { takenBy } from "./poutch/variants";

export type SpellRow = { spell: SimSpell; el: Element; /** Damage of a cast, null for a build that cannot cast it. */ a: number | null; b: number | null };
type Side = { of: (s: SimSpell) => number; taken: SimSpell[]; weapon: SimSpell | null; el: (s: SimSpell) => Element };

export const targetAt = (pct: number): Target => ({ resistPct: { neutral: pct, earth: pct, fire: pct, water: pct, air: pct }, resistFlat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 } });
const counts = (s: SimSpell) => s.hits.length > 0 && !s.trap && s.ap > 0;

function sideOf(b: Build, cat: Catalog, target: Target, passives: boolean): Side {
  const items = SLOT_IDS.flatMap((s) => cat.itemById.get(b.slots[s] ?? -1) ?? []);
  const sheet = sheetOf(b, cat, passives ? passivesFor(items, { dofus: true, legendary: true, stacks: {} }) : undefined);
  const arm = b.slots.weapon != null ? weaponOf(cat.itemById.get(b.slots.weapon), b.forged) : null;
  const deal = (s: SimSpell, crit: boolean) => spellHit(crit ? s.crit : s.hits, s.status === "random", sheet.atk, target, { melee: s.range.max <= 1, weapon: !!s.weapon, crit })?.avg ?? 0;
  return {
    el: (s) => elementOf(s.hits[0].el, sheet.atk.chars),
    of: (s) => { const chance = s.crit.length ? Math.max(0, Math.min(100, s.critChance + sheet.crit)) / 100 : 0; return Math.round(deal(s, false) * (1 - chance) + (chance ? deal(s, true) * chance : 0)); },
    taken: takenBy(spellsOf(cat.classBySlug.get(b.cls)?.i ?? 0), b, b.cls, sheet).filter((s) => counts(s) && !s.common),
    weapon: arm && counts(arm) ? arm : null,
  };
}

/** The spells either build takes, the hardest hits first for their AP. Builds of the same class are read on the same spells, even a variant that only one of them chose. */
export function spellRows(a: Build, b: Build, cat: Catalog, o: { resist: number; passives: boolean }): { rows: SpellRow[]; weapons: SpellRow[]; /** How much more the second one deals on average, in %, on what both can cast. */ gap: number | null } {
  const [l, r] = [a, b].map((x) => sideOf(x, cat, targetAt(o.resist), o.passives));
  const same = a.cls === b.cls;
  const list = [...new Map([...l.taken, ...r.taken].map((s) => [s.id, s])).values()];
  const rows = list.map((spell): SpellRow => {
    const [mine, theirs] = [l, r].map((x, i) => (spell.level <= (i ? b : a).level && (same || x.taken.some((s) => s.id === spell.id)) ? x.of(spell) : null));
    return { spell, el: (mine === null ? r : l).el(spell), a: mine, b: theirs };
  }).sort((x, y) => Math.max(y.a ?? 0, y.b ?? 0) / y.spell.ap - Math.max(x.a ?? 0, x.b ?? 0) / x.spell.ap);
  const weapons = l.weapon?.id === r.weapon?.id && l.weapon ? [{ spell: l.weapon, el: l.el(l.weapon), a: l.of(l.weapon), b: r.of(r.weapon!) }]
    : [...(l.weapon ? [{ spell: l.weapon, el: l.el(l.weapon), a: l.of(l.weapon), b: null }] : []), ...(r.weapon ? [{ spell: r.weapon, el: r.el(r.weapon), a: null, b: r.of(r.weapon) }] : [])];
  const both = rows.filter((x) => x.a !== null && x.b !== null);
  const sum = (k: "a" | "b") => both.reduce((n, x) => n + x[k]! / x.spell.ap, 0);
  return { rows, weapons, gap: both.length && sum("a") > 0 ? Math.round((sum("b") / sum("a") - 1) * 100) : null };
}
