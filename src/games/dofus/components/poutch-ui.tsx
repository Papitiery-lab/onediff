"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { computeBuild } from "../model";
import { useBuilds } from "./my-data";
import { useCatalog } from "./use-catalog";
import { hitRange, PROVISIONAL, type Attacker, type Element, type Range3, type Target } from "../poutch/damage";
import { dist, inside, iso, key, reach, same, SIZE, type Cell, type Reach } from "../poutch/grid";
import { NOT_SIMULATED, SACRIEUR, type PoutchSpell, type SpellId } from "../poutch/sacrieur";

const ELS: Element[] = ["neutral", "earth", "fire", "water", "air"];
const FIELD = "h-10 w-full rounded-lg border border-border bg-background px-2 text-sm";
const W = 44; // cell width in the SVG
const zero = (): Record<Element, number> => ({ neutral: 0, earth: 0, fire: 0, water: 0, air: 0 });
const AP = 12;
const MP = 6;

type Mode = "me" | "dummy" | "wall";
type Line = { n: number; spell: SpellId; range: Range3 | null; why?: Reach };

/** Poutch: a training dummy on a placement grid. Damage numbers are provisional until the formula is calibrated. */
export function PoutchUi() {
  const t = useTranslations("Dofus");
  const [me, setMe] = useState<Cell>({ x: 3, y: 5 });
  const [dummy, setDummy] = useState<Cell>({ x: 7, y: 5 });
  const [walls, setWalls] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<Mode>("me");
  const [sel, setSel] = useState<SpellId>(SACRIEUR[0].id);
  const [maxAp, setMaxAp] = useState(AP);
  const [maxMp, setMaxMp] = useState(MP);
  const [ap, setAp] = useState(AP);
  const [mp, setMp] = useState(MP);
  const cat = useCatalog();
  const [builds] = useBuilds();
  const [fromBuild, setFromBuild] = useState("");
  const [used, setUsed] = useState<Record<string, number>>({});
  const [log, setLog] = useState<Line[]>([]);
  const [hp, setHp] = useState({ max: 3000, taken: [0, 0] as [number, number] });
  const [stats, setStats] = useState({ agi: 0, power: 0, dmg: 0, dmgAir: 0, spellPct: 0 });
  const [res, setRes] = useState({ pct: zero(), flat: zero() });

  const atk: Attacker = useMemo(
    () => ({ power: stats.power, damage: stats.dmg, elementDamage: stats.dmgAir, spellDamagePct: stats.spellPct, chars: { ...zero(), air: stats.agi } }),
    [stats],
  );
  const tgt: Target = useMemo(() => ({ resistPct: res.pct, resistFlat: res.flat }), [res]);
  const spell = SACRIEUR.find((s) => s.id === sel) ?? SACRIEUR[0];
  const check = (s: PoutchSpell): Reach | "ap" | "turn" => {
    if (s.ap > ap) return "ap";
    if (s.perTurn !== null && (used[s.id] ?? 0) >= s.perTurn) return "turn";
    return reach(s.range, me, dummy, walls);
  };
  const why = check(spell);
  const shots = SACRIEUR.length;
  void shots;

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

  const cast = () => {
    const n = log.length + 1;
    if (why !== "ok") {
      setLog([{ n, spell: spell.id, range: null, why: why === "ap" || why === "turn" ? "range" : why }, ...log]);
      return;
    }
    const r = hitRange(spell.min, spell.max, spell.el, atk, tgt);
    setAp(ap - spell.ap);
    setUsed({ ...used, [spell.id]: (used[spell.id] ?? 0) + 1 });
    setHp({ ...hp, taken: [hp.taken[0] + r.min, hp.taken[1] + r.max] });
    if (spell.swap) {
      setMe(dummy);
      setDummy(me);
    }
    setLog([{ n, spell: spell.id, range: r }, ...log]);
  };
  const newTurn = () => {
    setAp(maxAp);
    setMp(maxMp);
    setUsed({});
  };
  /** Fills the characteristics, AP and MP from one of the player's saved builds. */
  const pickBuild = (id: string) => {
    setFromBuild(id);
    const b = builds.find((x) => x.id === id);
    if (!b || !cat) return;
    const c = computeBuild(b, cat.itemById, cat.setById, cat.classBySlug.get(b.cls));
    const st = c.stats;
    setStats({ agi: st.agi, power: st.power, dmg: st.dmg, dmgAir: st.dmgAir, spellPct: 0 });
    const a = Math.min(12, st.ap);
    const m = Math.min(6, st.mp);
    setMaxAp(a);
    setMaxMp(m);
    setAp(a);
    setMp(m);
    setUsed({});
  };
  const reset = () => {
    newTurn();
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
  const inRange = (c: Cell) => !same(c, me) && reach(spell.range, me, c, walls) === "ok";
  const moveable = (c: Cell) => mode === "me" && !same(c, dummy) && !walls.has(key(c)) && dist(me, c) <= mp && !same(c, me);
  const label = (r: Reach | "ap" | "turn") => t(`poutchWhy_${r}`);
  const num = (v: string) => Math.max(0, Math.min(999, Number(v) || 0));
  const left = [Math.max(0, hp.max - hp.taken[1]), Math.max(0, hp.max - hp.taken[0])];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">{PROVISIONAL ? t("poutchProvisionalNote") : null}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("poutchMode")}>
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

        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("poutchSpells")}>
            {SACRIEUR.map((s) => {
              const c = check(s);
              return (
                <button key={s.id} type="button" onClick={() => setSel(s.id)} aria-pressed={sel === s.id} className={`min-h-10 rounded-lg border px-3 py-1 text-left text-sm ${sel === s.id ? "border-brand bg-brand/15" : "border-border"} ${c === "ap" || c === "turn" ? "opacity-50" : ""}`}>
                  <span className="font-medium">{t(`poutchSpell_${s.id}`)}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{s.ap} PA</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={cast} aria-disabled={why !== "ok"} className={`h-11 rounded-lg px-5 text-sm font-semibold ${why === "ok" ? "bg-brand text-white" : "border border-border bg-muted text-muted-foreground"}`}>{t("poutchCast", { spell: t(`poutchSpell_${spell.id}`) })}</button>
            <span className={`text-sm ${why === "ok" ? "text-emerald-500" : "text-amber-500"}`}>{why === "ok" ? t("poutchWhy_ok") : label(why)}</span>
            <span className="ml-auto flex gap-2">
              <button type="button" onClick={newTurn} className="h-10 rounded-lg border border-border px-3 text-sm">{t("poutchNewTurn")}</button>
              <button type="button" onClick={reset} className="h-10 rounded-lg border border-border px-3 text-sm">{t("poutchReset")}</button>
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("poutchSpellInfo", { range: `${spell.range.min}-${spell.range.max}`, min: spell.min, max: spell.max, el: t(`poutchEl_${spell.el}`) })}
            {spell.swap ? ` · ${t("poutchSwap")}` : ""}
            {spell.mpDrain ? ` · ${t("poutchMpDrain", { n: spell.mpDrain })}` : ""}
          </p>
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
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            {(["agi", "power", "dmg", "dmgAir", "spellPct"] as const).map((k) => (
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
                  <span>{t(`poutchSpell_${l.spell}`)}</span>
                  <span className={l.range ? "" : "text-amber-500"}>{l.range ? `${l.range.min}–${l.range.max}` : label(l.why ?? "range")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <details className="rounded-xl border border-border bg-card p-3 text-sm">
          <summary className="cursor-pointer font-semibold">{t("poutchNotSimulated")}</summary>
          <p className="mt-2 text-muted-foreground">{t("poutchNotSimulatedText")}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {NOT_SIMULATED.map((id) => <li key={id} className="rounded-full border border-border px-2 py-0.5 text-xs">{t(`poutchSpell_${id}`)}</li>)}
          </ul>
        </details>
      </div>
    </div>
  );
}
