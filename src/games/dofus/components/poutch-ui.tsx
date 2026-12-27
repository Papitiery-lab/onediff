"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { className as classLabel } from "../catalog-lite";
import { computeBuild } from "../model";
import { bestElement, hitRange, PROVISIONAL, type Attacker, type Element, type Range3, type Target } from "../poutch/damage";
import { dist, inside, iso, key, reach, same, SIZE, type Cell, type Reach } from "../poutch/grid";
import { isUsable, spellsOf, type SimSpell } from "../poutch/spells";
import type { Buff, Hit } from "../spell-damage";
import { useBuilds } from "./my-data";
import { useCatalog } from "./use-catalog";

const ELS: Element[] = ["neutral", "earth", "fire", "water", "air"];
const FOUR: Element[] = ["earth", "fire", "water", "air"];
const EL_OF: Record<Hit["el"], Element | "best"> = { w: "water", e: "earth", a: "air", f: "fire", n: "neutral", b: "best" };
const CHAR_OF: Record<Element, "str" | "int" | "cha" | "agi" | null> = { neutral: "str", earth: "str", fire: "int", water: "cha", air: "agi" };
const FIELD = "h-10 w-full rounded-lg border border-border bg-background px-2 text-sm";
const W = 44; // cell width in the SVG
const zero = (): Record<Element, number> => ({ neutral: 0, earth: 0, fire: 0, water: 0, air: 0 });
const AP = 12;
const MP = 6;
const SACRIEUR = 11;

type Mode = "me" | "dummy" | "wall";
type Active = { stat: Buff["stat"]; value: number; turns: number; spell: number };
type Line = { n: number; spell: number; range: Range3 | null; crit?: Range3 | null; why?: Reach | "ap" | "turn" };
type Stats = { str: number; int: number; cha: number; agi: number; power: number; dmg: number; dmgEl: Record<Element, number>; spellPct: number };
const START: Stats = { str: 0, int: 0, cha: 0, agi: 0, power: 0, dmg: 0, dmgEl: zero(), spellPct: 0 };

/** Poutch: a training dummy on a placement grid. Damage numbers are provisional until the formula is calibrated. */
export function PoutchUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() === "en" ? 1 : 0;
  const cat = useCatalog();
  const [builds] = useBuilds();
  const [classId, setClassId] = useState(SACRIEUR);
  const [onlySim, setOnlySim] = useState(true);
  const [me, setMe] = useState<Cell>({ x: 3, y: 5 });
  const [dummy, setDummy] = useState<Cell>({ x: 7, y: 5 });
  const [walls, setWalls] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<Mode>("me");
  const [sel, setSel] = useState<number | null>(null);
  const [maxAp, setMaxAp] = useState(AP);
  const [maxMp, setMaxMp] = useState(MP);
  const [ap, setAp] = useState(AP);
  const [mp, setMp] = useState(MP);
  const [used, setUsed] = useState<Record<number, number>>({});
  const [active, setActive] = useState<Active[]>([]);
  const [log, setLog] = useState<Line[]>([]);
  const [hp, setHp] = useState({ max: 3000, taken: [0, 0] as [number, number] });
  const [stats, setStats] = useState<Stats>(START);
  const [fromBuild, setFromBuild] = useState("");
  const [res, setRes] = useState({ pct: zero(), flat: zero() });

  const all = useMemo(() => spellsOf(classId), [classId]);
  const shown = onlySim ? all.filter(isUsable) : all;
  const spell: SimSpell | undefined = all.find((s) => s.id === sel) ?? shown[0];
  const bonus = (stat: Buff["stat"]) => active.filter((a) => a.stat === stat).reduce((n, a) => n + a.value, 0);

  const atk: Attacker = useMemo(() => {
    const chars = zero();
    for (const e of ELS) {
      const k = CHAR_OF[e];
      chars[e] = k ? stats[k] + active.filter((a) => a.stat === k).reduce((n, a) => n + a.value, 0) : 0;
    }
    const dmgEl = { ...stats.dmgEl };
    return { power: stats.power + active.filter((a) => a.stat === "power").reduce((n, a) => n + a.value, 0), damage: stats.dmg + active.filter((a) => a.stat === "dmg").reduce((n, a) => n + a.value, 0), elementDamage: dmgEl, spellDamagePct: stats.spellPct, chars };
  }, [stats, active]);
  const tgt: Target = useMemo(() => ({ resistPct: res.pct, resistFlat: res.flat }), [res]);

  const selfOnly = (s: SimSpell) => s.hits.length === 0;
  const check = (s: SimSpell): Reach | "ap" | "turn" => {
    if (s.ap > ap) return "ap";
    if (s.perTurn !== null && (used[s.id] ?? 0) >= s.perTurn) return "turn";
    if (selfOnly(s)) return "ok";
    const boost = s.rangeBoost ? bonus("range") : 0;
    return reach({ ...s.range, max: s.range.max + boost }, me, dummy, walls);
  };
  const why = spell ? check(spell) : "ok";

  const place = (c: Cell) => {
    if (!inside(c)) return;
    if (mode === "wall") {
      if (same(c, me) || same(c, dummy)) return;
      const n = new Set(walls);
      if (n.has(key(c))) n.delete(key(c));
      else n.add(key(c));
      setWalls(n);
    } else if (!walls.has(key(c))) {
      if (mode === "me" && !same(c, dummy)) {
        const d = dist(me, c);
        if (d > mp) return;
        setMp(mp - d);
        setMe(c);
      }
      if (mode === "dummy" && !same(c, me)) setDummy(c);
    }
  };

  const total = (hits: Hit[]): Range3 | null => {
    if (!hits.length) return null;
    let min = 0;
    let max = 0;
    for (const h of hits) {
      const e = EL_OF[h.el];
      const el: Element = e === "best" ? bestElement(atk.chars) : e;
      const r = hitRange(h.min, h.max, el, atk, tgt);
      min += r.min;
      max += r.max;
    }
    return { min, max, avg: Math.round((min + max) / 2) };
  };

  const cast = () => {
    if (!spell) return;
    const n = log.length + 1;
    if (why !== "ok") {
      setLog([{ n, spell: spell.id, range: null, why }, ...log]);
      return;
    }
    setAp(ap - spell.ap);
    setUsed({ ...used, [spell.id]: (used[spell.id] ?? 0) + 1 });
    let r: Range3 | null = null;
    let c: Range3 | null = null;
    if (spell.hits.length) {
      r = total(spell.hits);
      c = total(spell.crit);
      if (r) setHp({ ...hp, taken: [hp.taken[0] + r.min, hp.taken[1] + r.max] });
      if (spell.swap) {
        setMe(dummy);
        setDummy(me);
      }
    }
    const next = [...active];
    let gainAp = 0;
    let gainMp = 0;
    for (const b of spell.buffs) {
      if (b.stat === "ap") gainAp += b.min;
      else if (b.stat === "mp") gainMp += b.min;
      else next.push({ stat: b.stat, value: b.min, turns: b.duration, spell: spell.id });
    }
    setActive(next);
    if (gainAp) setAp((a) => Math.min(a + gainAp, 99));
    if (gainMp) setMp((m) => m + gainMp);
    setLog([{ n, spell: spell.id, range: r, crit: c }, ...log]);
  };
  const newTurn = () => {
    setAp(maxAp);
    setMp(maxMp);
    setUsed({});
    setActive((a) => a.map((x) => (x.turns > 0 ? { ...x, turns: x.turns - 1 } : x)).filter((x) => x.turns !== 0));
  };
  const pickBuild = (id: string) => {
    setFromBuild(id);
    const b = builds.find((x) => x.id === id);
    if (!b || !cat) return;
    const c = computeBuild(b, cat.itemById, cat.setById, cat.classBySlug.get(b.cls));
    const st = c.stats;
    const dmgEl = { ...zero(), neutral: st.dmgNeutral, earth: st.dmgEarth, fire: st.dmgFire, water: st.dmgWater, air: st.dmgAir };
    setStats({ str: st.str, int: st.int, cha: st.cha, agi: st.agi, power: st.power, dmg: st.dmg, dmgEl, spellPct: 0 });
    const a = Math.min(12, st.ap);
    const m = Math.min(6, st.mp);
    setMaxAp(a);
    setMaxMp(m);
    setAp(a);
    setMp(m);
    setUsed({});
    setActive([]);
    const cls = cat.classBySlug.get(b.cls);
    if (cls) setClassId(cls.i);
  };
  const reset = () => {
    setActive([]);
    setAp(maxAp);
    setMp(maxMp);
    setUsed({});
    setLog([]);
    setHp({ ...hp, taken: [0, 0] });
  };

  const cells: Cell[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) cells.push({ x, y });
  const ox = (SIZE * W) / 2;
  const vbW = SIZE * W;
  const vbH = (SIZE * W) / 2 + W / 2;
  const pts = (c: Cell) => {
    const p = iso(c, W);
    return `${p.x + ox},${p.y} ${p.x + ox + W / 2},${p.y + W / 4} ${p.x + ox},${p.y + W / 2} ${p.x + ox - W / 2},${p.y + W / 4}`;
  };
  const boost = spell?.rangeBoost ? bonus("range") : 0;
  const inRange = (c: Cell) => !!spell && !selfOnly(spell) && !same(c, me) && reach({ ...spell.range, max: spell.range.max + boost }, me, c, walls) === "ok";
  const moveable = (c: Cell) => mode === "me" && !same(c, dummy) && !walls.has(key(c)) && dist(me, c) <= mp && !same(c, me);
  const label = (r: Reach | "ap" | "turn") => t(`poutchWhy_${r}`);
  const num = (v: string) => Math.max(0, Math.min(9999, Number(v) || 0));
  const left = [Math.max(0, hp.max - hp.taken[1]), Math.max(0, hp.max - hp.taken[0])];
  const nameOf = (id: number) => all.find((s) => s.id === id)?.name[lang] ?? "";
  const fmt = (r: Range3) => (r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`);
  const classes = cat?.classes ?? [];
  const statName = (k: Buff["stat"]) => t(`poutchBuff_${k}`);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">{PROVISIONAL ? t("poutchProvisionalNote") : null}</p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("poutchMode")}>
          {(["me", "dummy", "wall"] as Mode[]).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={`h-10 rounded-full border px-4 text-sm ${mode === m ? "border-brand bg-brand/15 font-medium" : "border-border"}`}>
              {t(`poutchMode_${m}`)}
            </button>
          ))}
        </div>
        <svg viewBox={`0 0 ${vbW} ${vbH}`} className="w-full touch-manipulation select-none rounded-xl border border-border bg-card" role="img" aria-label={t("poutchGrid")}>
          {cells.map((c) => {
            const k = key(c);
            const wall = walls.has(k);
            const fill = wall ? "var(--color-muted-foreground, #666)" : inRange(c) ? "rgba(59,130,246,.35)" : moveable(c) ? "rgba(34,197,94,.25)" : (c.x + c.y) % 2 ? "rgba(128,128,128,.10)" : "rgba(128,128,128,.18)";
            return <polygon key={k} points={pts(c)} fill={fill} stroke="rgba(128,128,128,.35)" strokeWidth=".6" onClick={() => place(c)} className="cursor-pointer" />;
          })}
          {[
            { c: me, f: "#22c55e", l: t("poutchMeShort") },
            { c: dummy, f: "#ef4444", l: "P" },
          ].map((e) => {
            const p = iso(e.c, W);
            return (
              <g key={e.l} pointerEvents="none">
                <ellipse cx={p.x + ox} cy={p.y + W / 4} rx={W * 0.28} ry={W * 0.15} fill={e.f} />
                <text x={p.x + ox} y={p.y + W / 4 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{e.l}</text>
              </g>
            );
          })}
        </svg>
        <p className="text-xs text-muted-foreground">{t("poutchGridHelp", { ap, mp })}</p>

        <div className="space-y-3 rounded-xl border border-border bg-card p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="block text-xs text-muted-foreground">{t("poutchClass")}
              <select value={classId} onChange={(e) => { setClassId(Number(e.target.value)); setSel(null); setActive([]); }} className={FIELD}>
                {(classes.length ? classes : [{ i: SACRIEUR, s: "sacrieur" }]).map((c) => (
                  <option key={c.i} value={c.i}>{"n" in c ? classLabel(c as never, lang ? "en" : "fr") : "Sacrieur"}</option>
                ))}
              </select>
            </label>
            <label className="flex h-10 items-center gap-2 text-sm">
              <input type="checkbox" checked={onlySim} onChange={(e) => setOnlySim(e.target.checked)} className="size-4" />
              {t("poutchOnlySim")}
            </label>
          </div>
          <ul className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2" aria-label={t("poutchSpells")}>
            {shown.map((s) => {
              const c = check(s);
              const on = spell?.id === s.id;
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => setSel(s.id)} aria-pressed={on} className={`flex min-h-12 w-full items-center gap-2 rounded-lg border px-2 py-1 text-left text-sm ${on ? "border-brand bg-brand/15" : "border-border"} ${c === "ap" || c === "turn" ? "opacity-50" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.img} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 rounded bg-muted object-contain" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{s.name[lang]}</span>
                      <span className="block text-xs text-muted-foreground">
                        {s.ap} PA{s.common ? ` · ${t("poutchCommon")}` : ""}{s.variantOf != null ? ` · ${t("poutchVariant")}` : ""}
                        {s.status !== "simulated" ? ` · ${t(`poutchStatus_${s.status}`)}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {spell && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {spell.status === "no" ? (
                  <p className="text-sm text-muted-foreground">{t("poutchNoSim")}</p>
                ) : (
                  <button type="button" onClick={cast} aria-disabled={why !== "ok"} className={`h-11 rounded-lg px-5 text-sm font-semibold ${why === "ok" ? "bg-brand text-white" : "border border-border bg-muted text-muted-foreground"}`}>{t("poutchCast", { spell: spell.name[lang] })}</button>
                )}
                {spell.status !== "no" && <span className={`text-sm ${why === "ok" ? "text-emerald-500" : "text-amber-500"}`}>{why === "ok" ? t("poutchWhy_ok") : label(why)}</span>}
                <span className="ml-auto flex gap-2">
                  <button type="button" onClick={newTurn} className="h-10 rounded-lg border border-border px-3 text-sm">{t("poutchNewTurn")}</button>
                  <button type="button" onClick={reset} className="h-10 rounded-lg border border-border px-3 text-sm">{t("poutchReset")}</button>
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {selfOnly(spell) ? t("poutchSelf") : t("poutchSpellRange", { range: `${spell.range.min}-${spell.range.max + boost}` })}
                {spell.perTurn ? ` · ${t("poutchPerTurn", { n: spell.perTurn })}` : ""}
                {spell.range.line ? ` · ${t("poutchInLine")}` : ""}
                {spell.hits.length ? ` · ${spell.hits.map((h) => `${EL_OF[h.el] === "best" ? t("poutchBest") : t(`poutchEl_${EL_OF[h.el] as Element}`)} ${h.min === h.max ? h.min : `${h.min}–${h.max}`}${h.kind === "steal" ? ` (${t("poutchSteal")})` : ""}`).join(" + ")}` : ""}
                {spell.swap ? ` · ${t("poutchSwap")}` : ""}
                {spell.buffs.length ? ` · ${spell.buffs.map((b) => `+${b.min} ${statName(b.stat)}${b.duration > 0 ? ` (${t("poutchTurns", { n: b.duration })})` : b.duration < 0 ? ` (${t("poutchWholeFight")})` : ""}`).join(", ")}` : ""}
              </p>
              {spell.status === "partial" && <p className="text-xs text-amber-500">{t("poutchPartial")}</p>}
            </>
          )}
          {active.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label={t("poutchActive")}>
              {active.map((a, i) => (
                <li key={i} className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs">
                  +{a.value} {statName(a.stat)} · {nameOf(a.spell)} · {a.turns < 0 ? t("poutchWholeFight") : t("poutchTurns", { n: a.turns })}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <section className="space-y-2 rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm font-semibold">{t("poutchDummy")}</h2>
          <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full bg-red-500" style={{ width: `${(left[1] / hp.max) * 100}%` }} />
          </div>
          <p className="text-sm">{t("poutchHpLeft", { min: left[0], max: left[1], total: hp.max })} <span className="rounded bg-amber-500/20 px-1.5 text-xs">{t("poutchProvisionalTag")}</span></p>
          <label className="block text-xs text-muted-foreground">{t("poutchHpTotal")}
            <input inputMode="numeric" value={hp.max} onChange={(e) => setHp({ ...hp, max: Math.max(1, Math.min(99999, Number(e.target.value) || 1)) })} className={FIELD} />
          </label>
          <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
            <span />
            <span>{t("poutchResPct")}</span>
            <span>{t("poutchResFlat")}</span>
            {ELS.map((el) => (
              <div key={el} className="contents">
                <span className="self-center">{t(`poutchEl_${el}`)}</span>
                <input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)} %`} value={res.pct[el]} onChange={(e) => setRes({ ...res, pct: { ...res.pct, [el]: num(e.target.value) } })} className={FIELD} />
                <input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)} ${t("poutchResFlat")}`} value={res.flat[el]} onChange={(e) => setRes({ ...res, flat: { ...res.flat, [el]: num(e.target.value) } })} className={FIELD} />
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2 rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm font-semibold">{t("poutchMyStats")}</h2>
          {builds.length > 0 && (
            <label className="block text-xs text-muted-foreground">{t("poutchFromBuild")}
              <select value={fromBuild} onChange={(e) => pickBuild(e.target.value)} className={FIELD}>
                <option value="">{t("poutchByHand")}</option>
                {builds.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          )}
          <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
            <span />
            <span>{t("poutchStatChar")}</span>
            <span>{t("poutchStatDmg")}</span>
            {FOUR.map((el) => {
              const k = CHAR_OF[el]!;
              return (
                <div key={el} className="contents">
                  <span className="self-center">{t(`poutchEl_${el}`)}</span>
                  <input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)} ${t("poutchStatChar")}`} value={stats[k]} onChange={(e) => setStats({ ...stats, [k]: num(e.target.value) })} className={FIELD} />
                  <input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)} ${t("poutchStatDmg")}`} value={stats.dmgEl[el]} onChange={(e) => setStats({ ...stats, dmgEl: { ...stats.dmgEl, [el]: num(e.target.value) } })} className={FIELD} />
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
            {(["power", "dmg", "spellPct"] as const).map((k) => (
              <label key={k}>{t(`poutchStat_${k}`)}
                <input inputMode="numeric" value={stats[k]} onChange={(e) => setStats({ ...stats, [k]: num(e.target.value) })} className={FIELD} />
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-2 rounded-xl border border-border bg-card p-3">
          <h2 className="text-sm font-semibold">{t("poutchLog")}</h2>
          {log.length === 0 ? <p className="text-sm text-muted-foreground">{t("poutchLogEmpty")}</p> : (
            <ul className="space-y-1 text-sm">
              {log.slice(0, 12).map((l) => (
                <li key={l.n} className="flex justify-between gap-2">
                  <span>{nameOf(l.spell)}</span>
                  <span className={l.range || !l.why ? "" : "text-amber-500"}>
                    {l.range ? `${fmt(l.range)}${l.crit ? ` · ${t("poutchCrit")} ${fmt(l.crit)}` : ""}` : l.why ? label(l.why) : "✓"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-xs text-muted-foreground">{t("poutchNotSimulatedText")}</p>
      </div>
    </div>
  );
}
