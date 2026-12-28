"use client";

import { ArrowDown, ArrowLeftRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import { cn } from "@/lib/utils";
import { intlLocale, num, pct, type Lang } from "@/i18n/format";
import { calcDamage, koChance, maxHp, noBoosts, NO_FIELD, statOf, type Boosts, type Combatant, type Field, type Result, type Terrain, type Weather } from "../calc";
import { ITEMS, MOVES, moveName, NATURES, SPECIES, speciesById, speciesName, STATS, abilityName, itemName, ABILITIES, descText, typeName, natureName } from "../dex";
import { emptyPoints, MAX_PER_STAT, MAX_POINTS, spentPoints } from "../showdown";
import type { Preset } from "../presets";
import { fetchPreset, useLearnset } from "./hooks";
import { ItemIcon, MonSprite, TypeBadgeView } from "./marks";

type Side = { species: string; item: string; ability: string; nature: string; points: Record<(typeof STATS)[number], number>; boosts: Boosts; burned: boolean; hpPct: number; moves: string[]; bp: Record<string, number>; from: Preset["from"] | "" };

const sideFrom = (species: string, p?: Preset | null, keep?: Side): Side => ({
  species,
  item: p?.item ?? "",
  ability: p?.ability ?? speciesById(species)?.abilities[0] ?? "",
  nature: p?.nature ?? "Serious",
  points: p?.points ?? emptyPoints(),
  boosts: keep?.boosts ?? noBoosts(),
  burned: keep?.burned ?? false,
  hpPct: keep?.hpPct ?? 100,
  moves: p?.moves ?? [],
  bp: {},
  from: p?.from ?? "",
});

const toCombatant = (s: Side): Combatant | null => {
  const species = speciesById(s.species);
  return species ? { species, item: s.item, ability: s.ability, nature: s.nature, points: s.points, boosts: s.boosts, burned: s.burned, hpPct: s.hpPct } : null;
};

const BOOSTS = ["atk", "def", "spa", "spd", "spe"] as const;

function SideEditor({ side, set, label, accent }: { side: Side; set: (patch: Partial<Side>) => void; label: string; accent: string }) {
  const t = useTranslations("PokemonSim");
  const lang = useLocale() as Lang;
  const sp = speciesById(side.species);
  const learn = useLearnset(side.species);
  const speciesOptions = useMemo<ComboOption[]>(() => SPECIES.map((s) => ({ value: s.id, label: speciesName(s, lang), detail: s.types.map((x) => typeName(x, lang)).join(" / "), aliases: [s.name, s.fr] })), [lang]);
  const itemOptions = useMemo<ComboOption[]>(() => Object.entries(ITEMS).map(([id, i]) => ({ value: id, label: itemName(id, lang), aliases: [i.name, i.fr] })), [lang]);
  const moveOptions = useMemo<ComboOption[]>(() => learn.filter((m) => MOVES[m]).map((m) => ({ value: m, label: moveName(m, lang), detail: `${MOVES[m].type}${MOVES[m].bp ? ` · ${MOVES[m].bp}` : ""}`, aliases: [MOVES[m].name, MOVES[m].fr] })), [learn, lang]);
  if (!sp) return null;
  const inputCls = "h-10 rounded-lg border border-border bg-background px-3 text-sm";
  const setPoints = (k: (typeof STATS)[number], v: number) => {
    const others = spentPoints(side.points) - side.points[k];
    set({ points: { ...side.points, [k]: Math.max(0, Math.min(MAX_PER_STAT, MAX_POINTS - others, v)) } });
  };
  return (
    <section className={cn("space-y-4 rounded-xl border bg-card p-4", accent)}>
      <div className="flex items-center gap-3">
        <MonSprite species={sp} size={64} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
          <LocalCombobox key={side.species} inputClassName={inputCls} options={speciesOptions} label={label} defaultValue={side.species} onPick={(o) => set({ species: o.value })} />
          <p className="flex flex-wrap gap-1">{sp.types.map((x) => <TypeBadgeView key={x} type={x} lang={lang} />)}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{side.from === "meta" ? t("presetMeta") : side.from === "default" ? t("presetDefault") : ""}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-semibold">{t("item")}</span>
          <span className="flex items-center gap-2">
            {side.item && <ItemIcon name={ITEMS[side.item]?.name ?? ""} size={26} />}
            <LocalCombobox key={`${side.species}-${side.item}`} inputClassName={inputCls} options={itemOptions} label={t("item")} placeholder={t("none")} defaultValue={side.item} onPick={(o) => set({ item: o.value })} className="flex-1" />
            {side.item && <button type="button" onClick={() => set({ item: "" })} className="text-xs text-muted-foreground hover:text-danger" aria-label={t("clearItem")}>×</button>}
          </span>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-semibold">{t("ability")}</span>
          <select value={side.ability} onChange={(e) => set({ ability: e.target.value })} className={cn(inputCls, "w-full")}>
            {sp.abilities.map((a) => <option key={a} value={a}>{abilityName(a, lang)}</option>)}
          </select>
          <span className="block text-xs text-muted-foreground">{descText(ABILITIES[side.ability], lang)}</span>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-semibold">{t("nature")}</span>
          <select value={side.nature} onChange={(e) => set({ nature: e.target.value })} className={cn(inputCls, "w-full")}>
            {Object.entries(NATURES).map(([n, [plus, minus]]) => <option key={n} value={n}>{natureName(n, lang)}{plus ? ` (+${t(`stat.${plus}`)} −${t(`stat.${minus!}`)})` : ""}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-semibold">{t("hp", { pct: side.hpPct })}</span>
          <input type="range" min={1} max={100} value={side.hpPct} onChange={(e) => set({ hpPct: Number(e.target.value) })} className="h-10 w-full accent-[var(--color-brand)]" />
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={side.burned} onChange={(e) => set({ burned: e.target.checked })} /> {t("burned")}</label>
        </label>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-semibold">{t("points")}</p>
          <p className={cn("font-mono text-xs tabular-nums", spentPoints(side.points) === MAX_POINTS ? "text-success" : "text-muted-foreground")}>{spentPoints(side.points)} / {MAX_POINTS}</p>
        </div>
        <ul className="grid gap-1.5">
          {STATS.map((k) => {
            const c = toCombatant(side)!;
            return (
              <li key={k} className="grid grid-cols-[4.2rem_1fr_1.6rem_2.4rem] items-center gap-2 text-sm whitespace-nowrap">
                <span className="text-muted-foreground">{t(`stat.${k}`)}</span>
                <input type="range" min={0} max={MAX_PER_STAT} value={side.points[k]} onChange={(e) => setPoints(k, Number(e.target.value))} aria-label={t(`stat.${k}`)} className="h-10 accent-[var(--color-brand)]" />
                <span className="text-right font-mono text-xs tabular-nums">{side.points[k]}</span>
                <span className="text-right font-mono font-semibold tabular-nums">{k === "hp" ? maxHp(c) : statOf(c, k)}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-semibold">{t("boosts")}</p>
        <div className="flex flex-wrap gap-2">
          {BOOSTS.map((k) => (
            <label key={k} className="flex items-center gap-1 text-xs">
              <span className="text-muted-foreground">{t(`stat.${k}`)}</span>
              <select value={side.boosts[k]} onChange={(e) => set({ boosts: { ...side.boosts, [k]: Number(e.target.value) } })} className="h-10 rounded-md border border-border bg-background px-1 font-mono">
                {Array.from({ length: 13 }, (_, i) => i - 6).map((v) => <option key={v} value={v}>{v > 0 ? `+${v}` : v}</option>)}
              </select>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-semibold">{t("moves")}</p>
        <div className="grid gap-2">
          {[0, 1, 2, 3].map((i) => {
            const id = side.moves[i];
            const mv = id ? MOVES[id] : undefined;
            return (
              <div key={`${side.species}-${i}-${id ?? ""}`} className="flex items-center gap-2">
                <LocalCombobox inputClassName={inputCls} options={moveOptions} label={`${t("moves")} ${i + 1}`} placeholder={`${t("moves")} ${i + 1}`} defaultValue={id} onPick={(o) => set({ moves: Object.assign([...side.moves, "", "", "", ""].slice(0, 4), { [i]: o.value }).filter(Boolean) })} className="flex-1" />
                {mv && <TypeBadgeView type={mv.type} lang={lang} />}
                {mv?.varBp && (
                  <input type="number" min={1} max={250} value={side.bp[id] ?? 60} onChange={(e) => set({ bp: { ...side.bp, [id]: Number(e.target.value) } })} aria-label={t("power")} className="h-10 w-16 rounded-lg border border-border bg-background px-2 text-sm" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

type KoKey = "immune" | "statusMove" | "koGuaranteed1" | "koPossible1" | "koGuaranteedN" | "koPossibleN" | "koNone";
function koKey(r: Result): [KoKey, Record<string, number>] {
  if (r.note === "immune") return ["immune", {}];
  if (r.note === "status") return ["statusMove", {}];
  if (r.ko.guaranteed === 1) return ["koGuaranteed1", {}];
  if (r.ko.possible === 1) return ["koPossible1", { pct: Math.round(r.ko.chance * 100) }];
  if (r.ko.guaranteed) return ["koGuaranteedN", { n: r.ko.guaranteed }];
  if (r.ko.possible) return ["koPossibleN", { n: r.ko.possible }];
  return ["koNone", {}];
}

function Row({ id, att, def, field, bp, side }: { id: string; att: Combatant; def: Combatant; field: Field; bp?: number; side: "a" | "b" }) {
  const t = useTranslations("PokemonSim");
  const lang = useLocale() as Lang;
  const mv = MOVES[id];
  const normal = calcDamage(att, def, id, field, { crit: false, bp });
  const crit = calcDamage(att, def, id, field, { crit: true, bp });
  if (!mv || mv.cat === "Status") return null;
  const zero = normal.note === "immune";
  const hitsLabel = normal.hits[1] > 1 ? ` ×${normal.hits[0] === normal.hits[1] ? normal.hits[0] : `${normal.hits[0]}–${normal.hits[1]}`}` : "";
  return (
    <li className="space-y-1.5 rounded-lg border border-border bg-background/50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{moveName(id, lang)}</span>
        <TypeBadgeView type={mv.type} lang={lang} />
        <span className="text-xs text-muted-foreground">{t(`cat.${mv.cat}`)} · {mv.fixed ?? bp ?? mv.bp}{hitsLabel}</span>
        {normal.mult !== 1 && !zero && <span className={cn("ml-auto rounded-full px-2 py-0.5 text-xs font-bold", normal.mult > 1 ? "bg-danger/15 text-danger" : "bg-success/15 text-success")}>×{normal.mult.toLocaleString(intlLocale(lang))}</span>}
      </div>
      {zero ? (
        <p className="text-sm text-muted-foreground">{t("immune")}</p>
      ) : (
        <>
          <div className="relative h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span className={cn("absolute inset-y-0 left-0 rounded-full opacity-45", side === "a" ? "bg-info" : "bg-pink")} style={{ width: `${Math.min(100, crit.maxPct)}%` }} />
            <span className={cn("absolute inset-y-0 left-0 rounded-full", side === "a" ? "bg-info" : "bg-pink")} style={{ width: `${Math.min(100, normal.maxPct)}%` }} />
            <span className="absolute inset-y-0 left-0 rounded-full bg-white/35" style={{ width: `${Math.min(100, normal.minPct)}%` }} />
          </div>
          <p className="font-mono text-sm tabular-nums" title={normal.rolls.join(", ")}>
            {pct(normal.minPct, lang, 1)} – {pct(normal.maxPct, lang, 1)} <span className="text-xs text-muted-foreground">({num(normal.min, lang)}–{num(normal.max, lang)} / {num(normal.hp, lang)})</span>
          </p>
          <p className="font-mono text-xs tabular-nums text-muted-foreground" title={crit.rolls.join(", ")}>
            {t("critical")} : {pct(crit.minPct, lang, 1)} – {pct(crit.maxPct, lang, 1)}
          </p>
          <p className={cn("text-xs font-semibold", normal.ko.guaranteed === 1 ? "text-danger" : "text-foreground")}>{t(...koKey(normal))}</p>
          {normal.ko.guaranteed !== 1 && normal.ko.guaranteed !== 2 && normal.ko.possible !== null && normal.ko.possible <= 2 && (
            <p className="text-xs text-muted-foreground tabular-nums">{t("koTwo", { pct: (Math.round(koChance(normal, def.hpPct, 2) * 1000) / 10).toLocaleString(intlLocale(lang)) })}</p>
          )}
        </>
      )}
    </li>
  );
}

const WEATHER: Weather[] = ["", "sun", "rain", "sand", "snow"];
const TERRAIN: Terrain[] = ["", "electric", "grassy", "misty", "psychic"];

/**
 * On a phone the damage comes after both long editors: a button floating over the bottom bar jumps to it, and hides
 * while the damage is on screen.
 */
function JumpToResults({ target, label }: { target: RefObject<HTMLDivElement | null>; label: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "0px 0px -30% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [target]);
  if (visible) return null;
  return (
    <button type="button" onClick={() => target.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="inline-flex h-10 items-center gap-2 self-start rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand lg:hidden">
      <ArrowDown className="size-4" aria-hidden /> {label}
    </button>
  );
}

export function BattleSimulator({ initial }: { initial: [string, string] }) {
  const results = useRef<HTMLDivElement>(null);
  const t = useTranslations("PokemonSim");
  const lang = useLocale() as Lang;
  const [a, setA] = useState<Side>(() => sideFrom(initial[0]));
  const [b, setB] = useState<Side>(() => sideFrom(initial[1]));
  const [field, setField] = useState<Field>(NO_FIELD);

  const load = useCallback(async (which: "a" | "b", id: string) => {
    const p = await fetchPreset(id);
    (which === "a" ? setA : setB)((cur) => (cur.species === id ? sideFrom(id, p, cur) : cur));
  }, []);
  // The usual set of each chosen Pokémon is loaded on its own.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load("a", initial[0]);
    void load("b", initial[1]);
  }, [initial, load]);

  const pick = (which: "a" | "b") => (patch: Partial<Side>) => {
    const set = which === "a" ? setA : setB;
    if (patch.species) {
      const id = patch.species;
      set((cur) => ({ ...sideFrom(id, null, cur), species: id }));
      void load(which, id);
      return;
    }
    set((cur) => ({ ...cur, ...patch, from: "" }));
  };
  const ca = toCombatant(a);
  const cb = toCombatant(b);
  const set = (patch: Partial<Field>) => setField((f) => ({ ...f, ...patch }));
  const swap = () => {
    setA(b);
    setB(a);
  };
  const chk = (k: keyof Field, label: string) => (
    <label key={k} className="flex items-center gap-1.5 text-sm">
      <input type="checkbox" checked={field[k] as boolean} onChange={(e) => set({ [k]: e.target.checked })} /> {label}
    </label>
  );
  const sel = (value: string, onChange: (v: string) => void, options: string[], label: (o: string) => string) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-md border border-border bg-background px-2 text-sm">
      {options.map((o) => <option key={o} value={o}>{label(o)}</option>)}
    </select>
  );

  return (
    <div className="space-y-6">
      {ca && cb && <JumpToResults target={results} label={t("seeDamage")} />}
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <SideEditor side={a} set={pick("a")} label={t("sideA")} accent="border-info/50" />
        <button type="button" onClick={swap} aria-label={t("swap")} title={t("swap")} className="mx-auto grid size-11 place-items-center rounded-full border border-border bg-card hover:border-info max-lg:rotate-90 lg:mt-24">
          <ArrowLeftRight className="size-5" aria-hidden />
        </button>
        <SideEditor side={b} set={pick("b")} label={t("sideB")} accent="border-pink/50" />
      </div>

      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-xl font-bold">{t("field")}</h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-sm">{t("weather")} {sel(field.weather, (v) => set({ weather: v as Weather }), WEATHER, (o) => t(`weatherOpt.${(o || "none") as "none" | "sun" | "rain" | "sand" | "snow"}`))}</label>
          <label className="flex items-center gap-2 text-sm">{t("terrain")} {sel(field.terrain, (v) => set({ terrain: v as Terrain }), TERRAIN, (o) => t(`terrainOpt.${(o || "none") as "none" | "electric" | "grassy" | "misty" | "psychic"}`))}</label>
          {chk("doubles", t("doubles"))}
          {chk("reflect", t("reflect"))}
          {chk("lightScreen", t("lightScreen"))}
          {chk("auroraVeil", t("auroraVeil"))}
          {chk("helpingHand", t("helpingHand"))}
        </div>
        <p className="text-xs text-muted-foreground">{t("fieldHint")}</p>
      </section>

      {ca && cb && (
        <div ref={results} className="grid scroll-mt-20 gap-4 lg:grid-cols-2">
          {([["a", ca, cb, a], ["b", cb, ca, b]] as const).map(([side, att, def, s]) => (
            <section key={side} className="space-y-3">
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <MonSprite species={att.species} size={36} /> {t("attacks", { name: speciesName(att.species, lang), target: speciesName(def.species, lang) })}
              </h2>
              {s.moves.some((m) => MOVES[m] && MOVES[m].cat !== "Status") ? (
                <ul className="space-y-2">
                  {s.moves.map((m) => (
                    // The field's screens and helpers work for the side that defends or attacks, as ticked.
                    <Row key={m} id={m} att={att} def={def} field={field} bp={s.bp[m]} side={side} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">{t("noMoves")}</p>
              )}
            </section>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">{t("method")}</p>
    </div>
  );
}
