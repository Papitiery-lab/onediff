"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BrickWall, Footprints, Move, RotateCcw, Swords, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { SectionTitle } from "@/components/common/section-title";
import starters from "../data/starters.json";
import { className as classLabel, type Catalog } from "../catalog-lite";
import type { GalleryBuild } from "../gallery";
import { computeBuild, itemIcon, SLOT_IDS, type Build, type SlotId } from "../model";
import { elementOf, spellHit, type Attacker, type Element, type PerElement, type Range3, type Target } from "../poutch/damage";
import { at, dist, inZone, key, reach, same, walk, zoneKnown, type Cell, type Reach } from "../poutch/grid";
import { isUsable, limitOf, spellsOf, weaponOf, type Cast, type SimSpell } from "../poutch/spells";
import { range as span, type Buff, type Hit } from "../spell-damage";
import { useBuilds } from "./my-data";
import { EffectList, EL_COLOR, EL_STAT, StatIcon, StatText } from "./stat-icon";
import { PoutchBoard, type Fx, type Tint } from "./poutch-board";
import { ClassChip, ClassPicker } from "./ui";
import { officialArt } from "../look";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";
type Tool = "play" | "dummy" | "wall";
type Active = { stat: Buff["stat"]; value: number; turns: number; spell: number };
/** A spell cast. `bonus` = the bonuses active at that moment, to play the same hit again with another build. */
type Shot = Cast & { kind: "cast"; n: number; name: string; img: string; ap: number; range: Range3 | null; crit: Range3 | null; color: string | null; el: Element | null; edge: boolean; melee: boolean; bonus: Active[]; gave: Active[]; swapped: boolean; from: Cell; aim: Cell; to: Cell };
/** One line of the fight journal: everything done, newest first. */
type Line = Shot | { kind: "walk"; n: number; turn: number; mp: number } | { kind: "dummy"; n: number; turn: number };
/** The fight as it stood before an action, to take it back. */
type Fight = { me: Cell; dummy: Cell; turn: number; spent: { ap: number; mp: number }; active: Active[]; log: Line[] };
type Sheet = { atk: Attacker; ap: number; mp: number; range: number; crit: number };

const OFFICIAL = starters as unknown as GalleryBuild[];
const ELS: Element[] = ["neutral", "earth", "fire", "water", "air"];
const CHAR_STAT: Partial<Record<Buff["stat"], Element[]>> = { str: ["neutral", "earth"], int: ["fire"], cha: ["water"], agi: ["air"] };
const FIELD_CLS = "h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground tabular-nums";
const per = (f: (e: Element) => number): PerElement => ({ neutral: f("neutral"), earth: f("earth"), fire: f("fire"), water: f("water"), air: f("air") });
const START_ME = at(2, 10);
// Four cells away in a straight line, to the right: neither hides the other.
const START_DUMMY: Cell = { x: START_ME.x + 4, y: START_ME.y };

/** Totals of the build. computeBuild already caps what the gear gives; passives come on top. */
function sheetOf(b: Pick<Build, "level" | "roll" | "slots" | "points" | "scrolls" | "cls"> | null, cat: Catalog): Sheet {
  const build = { id: "p", at: "", name: "", note: "", ...(b ?? { cls: "", level: 200, roll: "max" as const, scrolls: false, slots: {}, points: { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 } }) };
  const s = computeBuild(build, cat.itemById, cat.setById, cat.classBySlug.get(build.cls)).stats;
  return {
    ap: s.ap, mp: s.mp, range: s.range, crit: s.crit,
    atk: {
      chars: { neutral: s.str, earth: s.str, fire: s.int, water: s.cha, air: s.agi }, power: s.power, damage: s.dmg,
      elementDamage: { neutral: s.dmgNeutral, earth: s.dmgEarth, fire: s.dmgFire, water: s.dmgWater, air: s.dmgAir },
      critDamage: s.critDmg, spellPct: s.spellDmg, weaponPct: s.weaponDmg, meleePct: s.meleeDmg, rangedPct: s.rangedDmg, finalPct: s.finalDmg,
    },
  };
}

/** The attacker with the bonuses cast during the fight. */
function boosted(a: Attacker, bonus: Active[]): Attacker {
  const sum = (stat: Buff["stat"]) => bonus.filter((b) => b.stat === stat).reduce((n, b) => n + b.value, 0);
  return { ...a, power: a.power + sum("power"), damage: a.damage + sum("dmg"), chars: per((e) => a.chars[e] + (Object.keys(CHAR_STAT) as Buff["stat"][]).reduce((n, k) => n + (CHAR_STAT[k]?.includes(e) ? sum(k) : 0), 0)) };
}

/** The Poutch: a training dummy on a fight board, hit with the spells of any class and the gear of a build. Damage is provisional until the formula is calibrated. */
export function PoutchUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const en = lang === "en" ? 1 : 0;
  const cat = useCatalog();
  const [saved, , ready] = useBuilds();
  const [cls, setCls] = useState("sacrieur");
  const [buildId, setBuildId] = useState("");
  const [rival, setRival] = useState("");
  const [classOpen, setClassOpen] = useState(false);
  const [tab, setTab] = useState<"class" | "common">("class");
  const [showAll, setShowAll] = useState(false);
  const [tool, setTool] = useState<Tool>("play");
  const [me, setMe] = useState<Cell>(START_ME);
  const [dummy, setDummy] = useState<Cell>(START_DUMMY);
  const [walls, setWalls] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<number | null>(null);
  const [turn, setTurn] = useState(1);
  const [spent, setSpent] = useState({ ap: 0, mp: 0 });
  const [active, setActive] = useState<Active[]>([]);
  const [log, setLog] = useState<Line[]>([]);
  const [hpMax, setHpMax] = useState(5000);
  const [res, setRes] = useState({ pct: per(() => 0), flat: per(() => 0) });
  const [fx, setFx] = useState<Fx | null>(null);
  const [aimed, setAimed] = useState<Cell | null>(null);
  const [past, setPast] = useState<Fight[]>([]);
  // The address already read. The page stays alive when the player moves to another one: coming back with a new address must open the new build.
  const started = useRef<string | null>(null);

  const builds = useMemo(() => new Map<string, Build | GalleryBuild>([...OFFICIAL.map((b) => [b.id, b] as const), ...saved.map((b) => [b.id, b] as const)]), [saved]);
  // The build named in the address (from the character sheet), else the last saved one, else one of ours.
  useEffect(() => {
    if (started.current === window.location.search || !ready || !cat) return;
    const asked = new URLSearchParams(window.location.search).get("b");
    // Saved on another device: the account's list comes a moment after the browser's, this runs again when it does.
    started.current = !asked || builds.has(asked) ? window.location.search : null;
    const first = (asked && builds.get(asked)) || saved[0] || OFFICIAL[0];
    setBuildId(first.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (first.cls) setCls(first.cls);
    // Sent here from a build: ready to hit, with its weapon if it reaches the dummy, else with the first spell that does.
    if (asked && first.id === asked) {
      const own = spellsOf(cat.classBySlug.get(first.cls || "sacrieur")?.i ?? 0).filter((s) => !s.common && s.level <= first.level);
      const arm = first.slots.weapon != null ? weaponOf(cat.itemById.get(first.slots.weapon)) : null;
      const go = [...(arm ? [arm] : []), ...own].find((s) => s.hits.length > 0 && s.firstTurn === 0 && reach(s.range, START_ME, START_DUMMY, new Set()) === "ok");
      if (go) setSel(go.id);
    }
  }, [ready, cat, builds, saved]);

  const build = builds.get(buildId) ?? null;
  const sheet = useMemo(() => (cat ? sheetOf(build, cat) : null), [build, cat]);
  const other = builds.get(rival) ?? null;
  const otherSheet = useMemo(() => (cat && other ? sheetOf(other, cat) : null), [other, cat]);
  const info = cat?.classBySlug.get(cls);
  const spells = useMemo(() => (info ? spellsOf(info.i) : []), [info]);
  const weaponIn = (b: Build | GalleryBuild | null) => (cat && b?.slots.weapon != null ? weaponOf(cat.itemById.get(b.slots.weapon)) : null);
  const weapon = weaponIn(build);
  const otherWeapon = weaponIn(other);
  const spellById = useMemo(() => new Map(spells.map((s) => [s.id, s])), [spells]);
  const byId = { get: (id: number) => (id < 0 ? (weapon?.id === id ? weapon : undefined) : spellById.get(id)) };
  const icons = useMemo(() => {
    if (!cat || !build) return {};
    return Object.fromEntries(SLOT_IDS.flatMap((s) => { const it = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number); return it ? [[s, itemIcon(it.ic).replace("-64.png", "-128.png")]] : []; })) as Partial<Record<SlotId, string>>;
  }, [cat, build]);
  const tgt: Target = useMemo(() => ({ resistPct: res.pct, resistFlat: res.flat }), [res]);

  if (!cat || !sheet) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;

  const gained = (k: "ap" | "mp") => active.filter((a) => a.stat === k).reduce((n, a) => n + a.value, 0);
  const ap = sheet.ap + gained("ap") - spent.ap;
  const mp = sheet.mp + gained("mp") - spent.mp;
  const atk = boosted(sheet.atk, active);
  const po = sheet.range + active.filter((a) => a.stat === "range").reduce((n, a) => n + a.value, 0);
  const spell = sel == null ? undefined : byId.get(sel);
  const maxOf = (s: SimSpell) => Math.max(s.range.min, s.range.max + (s.rangeBoost ? po : 0));
  const selfOnly = (s: SimSpell) => s.range.max === 0;
  const casts = log.filter((l): l is Shot => l.kind === "cast");
  const limit = (s: SimSpell, onTarget = true) => limitOf(s, { ap, turn, casts, onTarget });
  const canReach = (s: SimSpell, c: Cell): Reach => (same(c, me) && s.range.min === 0 ? "ok" : walls.has(key(c)) ? "sight" : reach({ ...s.range, max: maxOf(s) }, me, c, walls));
  const inHit = (h: Hit, aim: Cell, c: Cell) => inZone(h.shape, h.p1, h.p2, me, aim, c);
  const blocked = new Set([...walls, key(dummy)]);
  const swept = (s: SimSpell, aim: Cell, c: Cell) => s.hits.some((h) => inHit(h, aim, c));

  const remember = () => setPast([{ me, dummy, turn, spent, active, log }, ...past].slice(0, 30));
  const show = (f: Omit<Fx, "id">) => setFx((old) => ({ id: (old?.id ?? 0) + 1, ...f }));
  const undo = () => {
    const [last, ...older] = past;
    if (!last) return;
    setMe(last.me); setDummy(last.dummy); setTurn(last.turn); setSpent(last.spent); setActive(last.active); setLog(last.log);
    setPast(older);
    setFx(null);
  };
  /** What a cast on `aim` does to the dummy: nothing when it stands outside the zone. */
  const strike = (s: SimSpell, aim: Cell) => {
    const melee = dist(me, dummy) <= 1;
    const by = { melee, weapon: !!s.weapon, away: dist(aim, dummy) };
    const hits = s.hits.filter((h) => inHit(h, aim, dummy));
    const range = spellHit(hits, s.status === "random", atk, tgt, by);
    const crit = spellHit(s.crit.filter((h) => inHit(h, aim, dummy)), s.status === "random", atk, tgt, { ...by, crit: true });
    return { melee, range, crit, edge: !!range && !same(aim, dummy) && !s.weapon, el: hits[0] ? elementOf(hits[0].el, atk.chars) : null };
  };

  const cast = (s: SimSpell, aim: Cell) => {
    const onTarget = same(aim, dummy);
    const place = canReach(s, aim);
    const why = isUsable(s) ? (limit(s, onTarget) ?? (place === "ok" ? null : place)) : s.weapon ? "noweapon" : "nosim";
    if (why) return show({ from: me, to: aim, color: "#b45309", text: t(`poutchWhy_${why}`), hit: false, melee: false, refused: true });
    remember();
    const { melee, range, crit, edge, el } = strike(s, aim);
    const color = el && EL_COLOR[el];
    const gave = s.buffs.map((b) => ({ stat: b.stat, value: b.min, turns: b.duration, spell: s.id }));
    const swapped = s.swap && onTarget;
    setLog([{ kind: "cast", n: log.length + 1, name: s.name[en], img: s.img, spell: s.id, turn, onTarget, ap: s.ap, melee, range, crit, color, el, edge, bonus: active, gave, swapped, from: me, aim, to: dummy }, ...log]);
    setSpent({ ...spent, ap: spent.ap + s.ap });
    // Same bonus again: added up to the stack the game allows, otherwise renewed.
    const next = [...active];
    for (const b of gave) {
      const twins = next.filter((a) => a.spell === s.id && a.stat === b.stat);
      if (s.maxStack !== null && twins.length >= s.maxStack) next.splice(next.indexOf(twins[0]), 1);
      next.push(b);
    }
    setActive(next);
    show({
      from: me, to: range ? dummy : aim, color: color ?? (range ? "#a7a196" : gave.length ? "#16a34a" : "#6b7280"), hit: !!range, melee,
      text: range ? (edge ? `−${range.max} max` : `≈ −${range.avg}`) : gave.length ? `+${gave[0].value} ${t(`poutchBuff_${gave[0].stat}`)}` : t("poutchNoTarget"),
      ...(range && !edge && range.min !== range.max ? { sub: fmt(range) } : {}),
    });
    if (swapped) {
      setMe(dummy);
      setDummy(me);
    }
  };

  const tap = (c: Cell) => {
    if (tool === "wall") {
      if (same(c, me) || same(c, dummy)) return;
      const next = new Set(walls);
      if (!next.delete(key(c))) next.add(key(c));
      setWalls(next);
    } else if (tool === "dummy") {
      if (same(c, me) || same(c, dummy) || walls.has(key(c))) return;
      remember();
      setDummy(c);
      setLog([{ kind: "dummy", n: log.length + 1, turn }, ...log]);
    } else if (spell) {
      // A spell cast on oneself goes off wherever the board is touched.
      cast(spell, selfOnly(spell) ? me : c);
    } else {
      const n = same(c, me) ? null : walk(me, c, blocked, mp);
      if (n) {
        remember();
        setMe(c);
        // Steps in a row make one line.
        const last = log[0];
        setLog(last?.kind === "walk" && last.turn === turn ? [{ ...last, mp: last.mp + n }, ...log.slice(1)] : [{ kind: "walk", n: log.length + 1, turn, mp: n }, ...log]);
        setSpent({ ...spent, mp: spent.mp + n });
      }
    }
  };
  // The zone shown: around the place under the finger, else the dummy when it is in reach, the caster for a spell cast on oneself.
  const pointed = tool === "play" && aimed && (!spell || (!selfOnly(spell) && canReach(spell, aimed) === "ok")) ? aimed : null;
  const aim = spell ? (selfOnly(spell) ? me : (pointed ?? (canReach(spell, dummy) === "ok" ? dummy : null))) : null;
  const expected = spell && aim && tool === "play" ? strike(spell, aim) : null;
  const tint = (c: Cell): Tint | null => {
    if (walls.has(key(c)) || tool !== "play") return null;
    if (spell) {
      if (aim && swept(spell, aim, c)) return "zone";
      if (selfOnly(spell)) return same(c, me) ? "range" : null;
      const r = canReach(spell, c);
      return r === "ok" ? "range" : r === "sight" ? "blocked" : null;
    }
    return !same(c, me) && walk(me, c, blocked, mp) !== null ? "walk" : null;
  };
  const endTurn = () => {
    remember();
    setTurn(turn + 1);
    setSpent({ ap: 0, mp: 0 });
    setActive(active.map((a) => (a.turns > 0 ? { ...a, turns: a.turns - 1 } : a)).filter((a) => a.turns !== 0));
  };
  const restart = () => {
    setTurn(1);
    setSpent({ ap: 0, mp: 0 });
    setActive([]);
    setLog([]);
    setFx(null);
    setPast([]);
    setMe(START_ME);
    setDummy(START_DUMMY);
  };
  const chooseBuild = (id: string) => {
    setBuildId(id);
    const b = builds.get(id);
    if (b?.cls && b.cls !== cls) {
      setCls(b.cls);
      setSel(null);
    }
    setSpent({ ap: 0, mp: 0 });
  };

  const hits = casts.filter((l) => l.range);
  const taken = hits.reduce((n, l) => [n[0] + (l.edge ? 0 : l.range!.min), n[1] + l.range!.max], [0, 0]);
  const left = [Math.max(0, hpMax - taken[1]), Math.max(0, hpMax - taken[0])];
  const thisTurn = casts.filter((l) => l.turn === turn);
  const round = thisTurn.filter((l) => l.range);
  const add = (ls: { range: Range3 | null }[]) => ls.reduce((n, l) => ({ min: n.min + (l.range?.min ?? 0), max: n.max + (l.range?.max ?? 0), avg: n.avg + (l.range?.avg ?? 0) }), { min: 0, max: 0, avg: 0 });
  // The other build plays the same casts, but strikes with its own weapon: nothing when that one does not reach.
  const theirWeapon = (l: Shot) => (otherWeapon && reach(otherWeapon.range, l.from, l.aim, walls) === "ok" ? otherWeapon : null);
  const replay = (s: Sheet) => add(round.map((l) => {
    const sp = l.spell < 0 ? theirWeapon(l) : byId.get(l.spell);
    const lands = sp?.hits.filter((h) => inZone(h.shape, h.p1, h.p2, l.from, l.aim, l.to));
    return { range: sp && lands ? spellHit(lands, sp.status === "random", boosted(s.atk, l.bonus), tgt, { melee: l.melee, weapon: !!sp.weapon, away: dist(l.aim, l.to) }) : null };
  }));
  const mine = add(round);
  const theirs = otherSheet ? replay(otherSheet) : null;
  const theirAp = thisTurn.reduce((n, l) => n + (l.spell < 0 ? (theirWeapon(l)?.ap ?? 0) : l.ap), 0);
  const struck = round.some((l) => l.spell < 0);
  const fmt = (r: { min: number; max: number }) => (r.min === r.max ? `${r.min}` : `${r.min} ${t("poutchTo")} ${r.max}`);
  const nameOf = (id: number) => byId.get(id)?.name[en] ?? "";
  const shown = spells.filter((s) => s.common === (tab === "common") && (showAll || isUsable(s))).sort((a, b) => a.level - b.level);
  const hidden = spells.filter((s) => s.common === (tab === "common") && !isUsable(s)).length;
  const classOpts = cat.classes.map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }));
  const num = (v: string, max = 9999) => Math.max(-max, Math.min(max, Math.round(Number(v)) || 0));
  const buffText = (b: { stat: Buff["stat"]; value: number; turns: number }) => `+${b.value} ${t(`poutchBuff_${b.stat}`)}`;
  const turnsText = (n: number) => (n < 0 ? t("poutchWholeFight") : n === 0 ? t("poutchThisTurn") : t("poutchTurns", { n }));
  const why = spell ? (limit(spell) ?? (selfOnly(spell) ? null : canReach(spell, dummy) === "ok" ? null : canReach(spell, dummy))) : null;
  const preview = spell && spell.hits.length ? spellHit(spell.hits, spell.status === "random", atk, tgt, { melee: dist(me, dummy) <= 1, weapon: !!spell.weapon }) : null;
  const previewCrit = spell && spell.crit.length ? spellHit(spell.crit, spell.status === "random", atk, tgt, { melee: dist(me, dummy) <= 1, crit: true, weapon: !!spell.weapon }) : null;
  const buildOptions = (
    <>
      {saved.length > 0 && <optgroup label={t("myBuilds")}>{saved.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>}
      <optgroup label={t("poutchOurBuilds")}>{OFFICIAL.filter((b) => !b.cls || b.cls === cls).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>
    </>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <ClassChip cls={info ? { slug: info.s, name: classLabel(info, lang), img: info.img } : undefined} empty={t("pickClass")} action={t("changeClass")} expanded={classOpen} onClick={() => setClassOpen((v) => !v)} />
          <label className="relative block">
            <span className="pointer-events-none absolute top-1 left-3 text-[11px] text-muted-foreground">{t("poutchGear")}</span>
            <select value={buildId} onChange={(e) => chooseBuild(e.target.value)} className="h-12 w-full rounded-lg border border-border bg-background px-2 pt-4 text-sm font-medium">
              <option value="">{t("poutchNoGear")}</option>
              {buildOptions}
            </select>
          </label>
        </div>
        {saved.some((b) => b.id === buildId) && <Link href={`/dofus/la-forge?b=${buildId}`} className="inline-flex min-h-9 items-center text-sm font-medium underline underline-offset-2">{t("poutchBackToBuild")}</Link>}
        {classOpen && <ClassPicker label={t("class")} classes={classOpts} value={cls} onChange={(v) => { setCls(v); setClassOpen(false); setSel(null); setActive([]); if (build?.cls && build.cls !== v) setBuildId(OFFICIAL.find((b) => b.cls === v)?.id ?? OFFICIAL.find((b) => !b.cls)?.id ?? ""); }} />}

        <div className="poutch-field overflow-hidden rounded-2xl border border-border bg-card">
          <div className="space-y-1 px-3 pt-3">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold">{t("poutchDummy")}</span>
              <span className="tabular-nums">{left[0] === left[1] ? left[0] : fmt({ min: left[0], max: left[1] })} / {hpMax} {t("poutchHp")}</span>
            </div>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full bg-danger/40 transition-[width] delay-200 duration-500" style={{ width: `${(left[1] / hpMax) * 100}%` }} />
              <span className="absolute inset-y-0 left-0 rounded-full bg-danger transition-[width] delay-200 duration-500" style={{ width: `${(left[0] / hpMax) * 100}%` }} />
            </div>
          </div>
          <p className="px-3 pt-1.5 text-xs text-muted-foreground" aria-live="polite">
          {tool === "dummy" ? t("poutchHelpDummy") : tool === "wall" ? t("poutchHelpWall") : spell ? (selfOnly(spell) ? t("poutchHelpSelf") : t(!spell.weapon ? "poutchHelpCast" : isUsable(spell) ? "poutchHelpStrike" : "poutchWeaponNoSim")) : t("poutchHelpWalk")}
        </p>
          <PoutchBoard me={me} dummy={dummy} walls={walls} tint={tint} onCell={tap} aim={pointed} onDummy={tool === "play" && !!spell && !selfOnly(spell) && canReach(spell, dummy) === "ok"}
            onAim={(c) => setAimed((old) => (c && old && same(c, old) ? old : c))}
            forecast={expected?.range ? (expected.edge ? `${expected.range.max} max` : `≈ ${expected.range.avg}`) : null}
            cls={cls} sex={(build as Build | null)?.sex ?? "m"} icons={icons} fx={fx} labels={{ board: t("poutchGrid"), me: t("sheetFigure") }} />
          <section className="space-y-2 border-t border-border p-2" aria-label={t("poutchSpells")}>
            <div className="flex gap-2">
              <div className="grid w-17 shrink-0 grid-rows-2 gap-1.5 pb-1.5" role="group" aria-label={t("poutchSpells")}>
                {([["class", "poutchTabClass"], ["common", "poutchTabCommon"]] as const).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={cn("rounded-lg border px-1 text-xs leading-tight", tab === id ? "border-brand bg-brand/15 font-semibold" : "border-border text-muted-foreground hover:border-brand/50")}>{t(label)}</button>
                ))}
              </div>
          <button type="button" disabled={!weapon} aria-pressed={!!weapon && sel === weapon.id} title={weapon?.name[en]}
            aria-label={weapon ? `${t("poutchWeapon")} : ${weapon.name[en]}, ${weapon.ap} ${t("stat.ap")}` : t("poutchNoWeapon")}
            onClick={() => { if (!weapon) return; setSel(sel === weapon.id ? null : weapon.id); setTool("play"); }}
            className={cn("relative mb-1.5 flex w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 bg-muted px-0.5 text-center text-[11px] leading-tight", weapon && sel === weapon.id ? "border-brand font-semibold ring-2 ring-brand/40" : weapon ? "border-border hover:border-brand/50" : "border-dashed border-border text-muted-foreground")}>
            {weapon ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={weapon.img} alt="" width={44} height={44} className={cn("size-11 object-contain", (!isUsable(weapon) || limit(weapon)) && "opacity-40 grayscale")} />
                {t("poutchWeapon")}
                <span className="absolute top-0 right-0 rounded-bl-md bg-background/90 px-1 text-[11px] leading-4 font-bold tabular-nums">{weapon.ap}</span>
              </>
            ) : t("poutchNoWeapon")}
          </button>
          <ul className="grid min-w-0 flex-1 auto-cols-[46px] grid-flow-col grid-cols-none grid-rows-[46px_46px] gap-1.5 overflow-x-auto overscroll-x-contain pb-1.5">
            {shown.map((s) => {
              const lim = isUsable(s) ? limit(s) : "no";
              const on = sel === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => { setSel(on ? null : s.id); setTool("play"); }}
                    aria-pressed={on}
                    aria-label={`${s.name[en]}, ${s.ap} ${t("stat.ap")}`}
                    title={s.name[en]}
                    className={cn("relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-muted", on ? "border-brand ring-2 ring-brand/40" : "border-transparent hover:border-brand/50")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.img} alt="" width={48} height={48} loading="lazy" className={cn("size-full object-cover", lim && "opacity-40 grayscale")} />
                    <span className="absolute right-0 bottom-0 rounded-tl-md bg-background/90 px-1 text-[11px] leading-4 font-bold tabular-nums">{s.ap}</span>
                    {s.hits.length === 0 && isUsable(s) && <span className="absolute top-0 left-0 rounded-br-md bg-success px-1 text-[11px] leading-4 font-bold text-background" aria-hidden>+</span>}
                  </button>
                </li>
              );
            })}
          </ul>
            </div>
          </section>
          <div className="flex items-center gap-2 border-t border-border p-2">
            <span className="grid h-11 min-w-14 place-items-center rounded-lg bg-info-surface px-2 text-center leading-none text-info-text"><b className="flex items-center gap-1 text-lg tabular-nums"><StatIcon k="ap" />{ap}</b><span className="text-[10px]">{t("stat.ap")}</span></span>
            <span className="grid h-11 min-w-14 place-items-center rounded-lg bg-success/15 px-2 text-center leading-none"><b className="flex items-center gap-1 text-lg tabular-nums"><StatIcon k="mp" />{mp}</b><span className="text-[10px]">{t("stat.mp")}</span></span>
            <button type="button" onClick={endTurn} className="btn-press ml-auto h-11 min-w-0 bg-brand px-3 text-sm whitespace-nowrap sm:px-4 font-bold text-on-brand">{t("poutchEndTurn")}</button>
            <button type="button" onClick={undo} disabled={!past.length} aria-label={t("poutchUndo")} title={t("poutchUndo")} className="grid size-11 shrink-0 place-items-center rounded-lg border border-border hover:bg-muted disabled:opacity-40"><Undo2 className="size-4" aria-hidden /></button>
            <button type="button" onClick={restart} aria-label={t("poutchReset")} title={t("poutchReset")} className="grid size-11 shrink-0 place-items-center rounded-lg border border-border hover:bg-muted"><RotateCcw className="size-4" aria-hidden /></button>
          </div>
        </div>
        {officialArt(cls, (build as Build | null)?.sex ?? "m") && <p className="text-[11px] text-muted-foreground">{t("artCredit")}</p>}
      </div>

      <section className="flex min-w-0 flex-col rounded-xl border border-border bg-card lg:relative lg:min-h-80" aria-label={t("poutchJournal")}>
        <div className="flex min-h-0 flex-col p-3 lg:absolute lg:inset-0 lg:p-4">
          <h2 className="text-base leading-tight font-bold">{t("poutchJournal")}</h2>
          {log.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">{t("poutchLogEmpty")}</p>
          ) : (
            <ol tabIndex={0} aria-label={t("poutchJournal")} aria-live="polite" className="mt-1 max-h-72 min-h-0 flex-1 overflow-y-auto overscroll-contain text-sm lg:max-h-none">
              {log.map((l, i) => {
                const shots = l.turn !== log[i - 1]?.turn ? casts.filter((c) => c.turn === l.turn) : null;
                return (
                  <li key={l.n}>
                    {shots && (
                      <p className="sticky top-0 flex justify-between gap-3 bg-card py-1.5 font-semibold">
                        <span>{t("poutchRound", { n: l.turn })}</span>
                        {shots.length > 0 && <span className="tabular-nums">{t("poutchRoundTotal", { ap: shots.reduce((n, c) => n + c.ap, 0), n: fmt(add(shots)) })}</span>}
                      </p>
                    )}
                    <div className="flex items-center gap-2.5 border-t border-border/60 py-1.5">
                      {l.kind === "cast" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md" />
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block truncate font-medium">{l.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[`${l.ap} ${t("stat.ap")}`, l.range ? (same(l.aim, l.to) ? null : t("poutchByZone")) : l.gave.length ? null : t("poutchNoTarget"), l.swapped && t("poutchSwapped"), ...l.gave.map((g) => `${buffText(g)} (${turnsText(g.turns)})`)].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          {l.range && (
                            <span className="shrink-0 text-right leading-tight tabular-nums">
                              <b className="flex items-center justify-end gap-1.5">{l.el && <StatIcon k={EL_STAT[l.el]} />}{l.edge ? `${t("poutchUpTo")} ${l.range.max}` : fmt(l.range)}</b>
                              {l.crit && !l.edge && <span className="block text-xs text-muted-foreground">{t("poutchCritShort", { n: fmt(l.crit) })}</span>}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">{l.kind === "walk" ? <Footprints className="size-4" aria-hidden /> : <Move className="size-4" aria-hidden />}</span>
                          <span className="min-w-0 flex-1">{l.kind === "walk" ? t("poutchWalked") : t("poutchDummyMoved")}</span>
                          {l.kind === "walk" && <span className="text-xs text-muted-foreground tabular-nums">{l.mp} {t("stat.mp")}</span>}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {casts.some((l) => l.edge) && <p className="mt-1 text-xs text-muted-foreground">{t("poutchEdge")}</p>}
        </div>
      </section>

      <div className="min-w-0 space-y-3">
        <section className="space-y-3" aria-label={t("poutchSpellDetail")}>
          {hidden > 0 && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4" /> {t("poutchShowAll", { n: hidden })}
            </label>
          )}

          {spell && (
            <div className="space-y-2 rounded-xl border border-brand/50 bg-card p-3">
              <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={spell.img} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <h3 className="leading-tight font-bold">{spell.name[en]}</h3>
                  <p className="text-xs text-muted-foreground">
                    {[
                      `${spell.ap} ${t("stat.ap")}`,
                      selfOnly(spell) ? t("poutchSelf") : t("poutchSpellRange", { range: spell.range.min === maxOf(spell) ? maxOf(spell) : `${spell.range.min}-${maxOf(spell)}` }),
                      spell.range.line && !selfOnly(spell) && t(spell.range.diagonal ? "poutchInLineDiag" : "poutchInLine"),
                      spell.range.sight === false && !selfOnly(spell) && t("poutchNoSight"),
                      spell.perTurn && t("poutchPerTurn", { n: spell.perTurn }),
                      spell.perTarget && t("poutchPerTarget", { n: spell.perTarget }),
                      spell.cooldown > 0 && t("poutchCooldown", { n: spell.cooldown }),
                    ].filter(Boolean).join(", ")}
                  </p>
                </div>
                {isUsable(spell) && (
                  <button type="button" onClick={() => cast(spell, selfOnly(spell) ? me : dummy)} disabled={!!why} className="btn-press h-11 shrink-0 bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-40">{t(spell.weapon ? "poutchStrike" : "poutchCastShort")}</button>
                )}
              </div>
              {why && isUsable(spell) && <p className="text-sm font-medium text-mustard-text">{t(`poutchWhy_${why}`)}</p>}
              {preview && (
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-muted/60 p-2"><dt className="text-xs text-muted-foreground">{t("poutchNormal")}</dt><dd className="text-lg leading-tight font-bold tabular-nums">{fmt(preview)}</dd></div>
                  {previewCrit && <div className="rounded-lg bg-muted/60 p-2"><dt className="text-xs text-muted-foreground">{t("poutchCritAt", { n: Math.max(0, Math.min(100, spell.critChance + sheet.crit)) })}</dt><dd className="text-lg leading-tight font-bold tabular-nums">{fmt(previewCrit)}</dd></div>}
                </dl>
              )}
              {spell.hits.length > 0 && (
                <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {spell.hits.map((h, i) => {
                    const el = elementOf(h.el, atk.chars);
                    return (
                      <li key={i} className="flex items-center gap-1.5">
                        <StatIcon k={h.kind === "steal" ? `steal${el[0].toUpperCase()}${el.slice(1)}` : EL_STAT[el]} />
                        {t("poutchBase", { el: t(`poutchEl_${el}`), n: span(h) })}{h.kind === "steal" ? ` (${t("poutchSteal")})` : ""}
                      </li>
                    );
                  })}
                </ul>
              )}
              {spell.buffs.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">{spell.buffs.map((b, i) => <StatText key={i} k={b.stat}>{buffText({ stat: b.stat, value: b.min, turns: b.duration })} ({turnsText(b.duration)})</StatText>)}</p>}
              {spell.status === "partial" && <p className="text-xs text-muted-foreground">{t("poutchPartial")}</p>}
              {spell.status === "random" && <p className="text-xs text-muted-foreground">{t("poutchRandom")}</p>}
              {spell.unsureBuffs && <p className="text-xs text-muted-foreground">{t("poutchUnsure")}</p>}
              {spell.hits.some((h) => !zoneKnown(h.shape)) && <p className="text-xs text-muted-foreground">{t("poutchZoneUnknown")}</p>}
              {!!spell.weapon?.others.length && (
                <div className="space-y-1 text-xs text-muted-foreground"><p>{t("poutchWeaponOthers")}</p><EffectList inline meta={cat.meta} effects={spell.weapon.others} lang={lang} /></div>
              )}
              {spell.weapon && spell.status === "no" && <p className="text-sm text-muted-foreground">{t("poutchWeaponNoSim")}</p>}
              {!spell.weapon && spell.status === "no" && <p className="text-sm text-muted-foreground">{spell.text[en]} {t("poutchNoSim")}</p>}
            </div>
          )}
          {active.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label={t("poutchActive")}>
              {active.map((a, i) => (
                <li key={i} className="inline-flex items-center gap-1 rounded-full border border-success/50 bg-success/10 px-2.5 py-0.5 text-xs"><StatIcon k={a.stat} className="size-3.5" /><span><b>{buffText(a)}</b>, {nameOf(a.spell)}, {turnsText(a.turns)}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="min-w-0 space-y-5">
        <p className="rounded-lg bg-mustard/15 px-3 py-2 text-xs">{t("poutchProvisionalNote")}</p>
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <SectionTitle>{t("poutchCompare")}</SectionTitle>
          <p className="text-sm text-muted-foreground">{t("poutchCompareHint")}</p>
          <select value={rival} onChange={(e) => setRival(e.target.value)} aria-label={t("poutchCompareWith")} className={FIELD_CLS}>
            <option value="">{t("poutchCompareWith")}</option>
            {buildOptions}
          </select>
          {theirs && otherSheet && round.length === 0 && <p className="text-sm">{t("poutchCompareFirst")}</p>}
          {theirs && otherSheet && round.length > 0 && (() => {
            const top = Math.max(1, mine.avg, theirs.avg);
            const gap = mine.avg ? Math.round((theirs.avg / mine.avg - 1) * 100) : 0;
            return (
              <div className="space-y-2.5 text-sm">
                {[{ id: "a", name: build?.name ?? t("poutchNoGear"), r: mine, on: theirs.avg <= mine.avg }, { id: "b", name: other?.name ?? "", r: theirs, on: theirs.avg >= mine.avg }].map((x) => (
                  <div key={x.id}>
                    <p className="flex justify-between gap-3"><span className="min-w-0 truncate">{x.name}</span><b className="shrink-0 tabular-nums">{fmt(x.r)}</b></p>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted" aria-hidden><span className={cn("block h-full rounded-full transition-[width] duration-500", x.on ? "bg-brand" : "bg-muted-foreground/50")} style={{ width: `${(x.r.avg / top) * 100}%` }} /></span>
                  </div>
                ))}
                <p>{gap === 0 ? t("poutchCompareSame") : t(gap > 0 ? "poutchCompareMore" : "poutchCompareLess", { n: Math.abs(gap) })}</p>
                {struck && <p className="text-muted-foreground">{t("poutchCompareWeapon")}</p>}
                {otherSheet.ap + gained("ap") < theirAp && <p className="text-mustard-text">{t("poutchCompareAp", { have: otherSheet.ap, need: theirAp })}</p>}
              </div>
            );
          })()}
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <SectionTitle>{t("poutchSetup")}</SectionTitle>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t("poutchMode")}>
            {([["play", Swords], ["dummy", Move], ["wall", BrickWall]] as const).map(([m, Icon]) => (
              <button key={m} type="button" onClick={() => { setTool(m); if (m !== "play") setSel(null); }} aria-pressed={tool === m} className={cn("grid min-h-14 place-items-center gap-1 rounded-lg border px-1 py-1.5 text-xs", tool === m ? "border-brand bg-brand/15 font-semibold" : "border-border hover:border-brand/50")}>
                <Icon className="size-4" aria-hidden /> {t(`poutchTool_${m}`)}
              </button>
            ))}
          </div>
          <label className="grid grid-cols-[1fr_110px] items-center gap-2 text-sm">{t("poutchHpTotal")}
            <input inputMode="numeric" value={hpMax} onChange={(e) => setHpMax(Math.max(1, num(e.target.value, 99999)))} className={cn(FIELD_CLS, "text-right")} />
          </label>
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-muted-foreground [&>th]:pb-1 [&>th]:font-normal"><th scope="col" className="text-left">{t("elementsTitle")}</th><th scope="col" className="w-24 text-left">{t("poutchResPct")}</th><th scope="col" className="w-24 pl-2 text-left">{t("poutchResFlat")}</th></tr></thead>
            <tbody>
              {ELS.map((el) => (
                <tr key={el}>
                  <th scope="row" className="py-1 text-left font-medium"><span className="flex items-center gap-2"><StatIcon k={EL_STAT[el]} />{t(`poutchEl_${el}`)}</span></th>
                  <td><input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)}, ${t("poutchResPct")}`} value={res.pct[el]} onChange={(e) => setRes({ ...res, pct: { ...res.pct, [el]: num(e.target.value, 100) } })} className={cn(FIELD_CLS, "h-9 text-right")} /></td>
                  <td className="pl-2"><input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)}, ${t("poutchResFlat")}`} value={res.flat[el]} onChange={(e) => setRes({ ...res, flat: { ...res.flat, [el]: num(e.target.value, 999) } })} className={cn(FIELD_CLS, "h-9 text-right")} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
