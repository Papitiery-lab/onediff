"use client";

import { GripVertical, RefreshCw, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/format";
import {
  ITEMS, MOVES, NATURES, natureName, descText, typeName, natureMod, SPECIES, speciesById, speciesName, statValue, STATS, TYPES, effectiveness, itemIconUrl, itemName, moveName, abilityName, type Stat,
} from "../dex";
import { emptyPoints, exportTeam, importTeam, MAX_PER_STAT, MAX_POINTS, spentPoints, type SetData } from "../showdown";
import { CopyButton } from "@/components/common/copy-button";
import { suggestFor, type Partners } from "../partners";
import { fetchPreset, useLearnset, useLearnsets } from "./hooks";
import { checkTeam, encodeTeam, speedBoard } from "../team-check";
import { threatReport, type Threat } from "../threat-check";
import { newId, useTeams } from "./my-data";
import { ItemIcon } from "./item-icon";
import { MonSprite, TypeBadgeView } from "./marks";

const KEY = "1diff:pokemon:team";
type Saved = { team: SetData[]; code: string };

const blank = (species: string): SetData => {
  const sp = speciesById(species);
  return { species, item: "", ability: sp?.abilities[0] ?? "", nature: "", moves: [], points: emptyPoints() };
};

/** The Pokémon most played on the ladder, with their usage (percent of teams), and the month of the statistics. */
export type Popular = { list: { id: string; usage: number }[]; month: string };

export function TeamBuilder({ initialAdd, initialTeam, partners, popular }: { initialAdd?: string; initialTeam?: SetData[]; partners?: Partners; popular?: Popular }) {
  const t = useTranslations("PokemonBuilder");
  const lang = useLocale() as Lang;
  const [team, setTeam] = useState<SetData[]>([]);
  const [code, setCode] = useState("");
  const [sel, setSel] = useState(0);
  const [paste, setPaste] = useState("");
  const [ready, setReady] = useState(false);
  const [teams, updateTeams] = useTeams();
  const [name, setName] = useState("");
  const [editId, setEditId] = useState("");
  /** The slot (0–5) the player clicked to fill or replace: the next Pokémon picked goes there. */
  const [armed, setArmed] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  // The team is kept in the browser (no account needed).
  useEffect(() => {
    let saved: Saved | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {}
    // A shared link (?team=…) replaces the saved team: it is what the visitor came for.
    let next = initialTeam?.length ? initialTeam.filter((s) => speciesById(s.species)).slice(0, 6) : (saved?.team?.filter((s) => speciesById(s.species)) ?? []);
    if (initialAdd && speciesById(initialAdd) && next.length < 6 && !next.some((s) => s.species === initialAdd)) next = [...next, blank(initialAdd)];
    /* eslint-disable react-hooks/set-state-in-effect */
    setTeam(next);
    setCode(saved?.code ?? "");
    setSel(initialAdd ? Math.max(0, next.findIndex((s) => s.species === initialAdd)) : 0);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // `initialTeam` comes from the address and never changes while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAdd]);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ team, code } satisfies Saved));
  }, [team, code, ready]);

  const cur = team[sel];
  const sp = cur && speciesById(cur.species);
  const learn = useLearnset(cur?.species);
  const update = (patch: Partial<SetData>) => setTeam((tm) => tm.map((s, i) => (i === sel ? { ...s, ...patch } : s)));
  const setPoints = (k: Stat, v: number) => {
    if (!cur) return;
    const others = spentPoints(cur.points) - cur.points[k];
    update({ points: { ...cur.points, [k]: Math.max(0, Math.min(MAX_PER_STAT, MAX_POINTS - others, v)) } });
  };

  const speciesOptions = useMemo<ComboOption[]>(
    () => SPECIES.map((s) => ({ value: s.id, label: speciesName(s, lang), detail: s.types.map((x) => typeName(x, lang)).join(" / "), aliases: [s.name, s.fr] })),
    [lang],
  );
  const itemOptions = useMemo<ComboOption[]>(
    () => Object.entries(ITEMS)
      .map(([id, i]) => ({ value: id, label: itemName(id, lang), icon: itemIconUrl(i.name), aliases: [i.name, i.fr] }))
      .sort((a, b) => a.label.localeCompare(b.label, lang)),
    [lang],
  );
  const moveOptions = useMemo<ComboOption[]>(
    () => learn.filter((m) => MOVES[m]).map((m) => ({ value: m, label: moveName(m, lang), detail: `${typeName(MOVES[m].type, lang)}${MOVES[m].bp ? ` · ${MOVES[m].bp}` : ""}`, aliases: [MOVES[m].name, MOVES[m].fr] })),
    [learn, lang],
  );

  /** Fills a Pokémon with its usual set (item, ability, nature, attacks, stat points) from the ladder statistics. Without `force`, only a blank one. */
  const fillUsual = async (id: string, force = false) => {
    const p = await fetchPreset(id, true);
    if (!p) return;
    setTeam((cur) =>
      cur.map((s) => {
        const blankSet = !s.item && !s.nature && !s.moves.length && spentPoints(s.points) === 0;
        if (s.species !== id || !(force || blankSet)) return s;
        // Item Clause: an item another member already holds is left empty.
        const taken = cur.some((o) => o !== s && o.item === p.item);
        return { ...s, item: taken ? "" : p.item, ability: p.ability, nature: p.nature, moves: p.moves.filter((m) => MOVES[m]).slice(0, 4), points: p.points };
      }),
    );
  };
  const add = (id: string) => {
    if (team.length >= 6) return toast(t("full"));
    if (team.some((s) => s.species === id)) return toast(t("duplicate"));
    setTeam([...team, blank(id)]);
    setSel(team.length);
    void fillUsual(id);
  };
  /** Puts a Pokémon in a slot: an empty one adds it, a filled one replaces it. */
  const place = (slot: number, id: string) => {
    setArmed(null);
    if (slot >= team.length) return add(id);
    if (team.some((s, i) => s.species === id && i !== slot)) return toast(t("duplicate"));
    setTeam(team.map((s, i) => (i === slot ? blank(id) : s)));
    setSel(slot);
    void fillUsual(id);
  };
  /** Swaps two filled slots (drag one onto the other). */
  const swap = (a: number, b: number) => {
    if (a === b || a >= team.length || b >= team.length) return;
    setTeam(team.map((s, i) => (i === a ? team[b] : i === b ? team[a] : s)));
    setSel(b);
  };
  const dropOn = (slot: number, e: React.DragEvent) => {
    e.preventDefault();
    setOver(null);
    const data = e.dataTransfer.getData("text/plain");
    if (data.startsWith("slot:")) swap(Number(data.slice(5)), slot);
    else if (data.startsWith("mon:")) place(slot, data.slice(4));
  };
  const pickPopular = (id: string) => place(armed ?? team.length, id);
  const remove = (i: number) => {
    setTeam(team.filter((_, j) => j !== i));
    setSel(Math.max(0, Math.min(sel, team.length - 2)));
    toast(t("removed"));
  };

  // Team balance: for each attacking type, how many members it hits hard and how many resist it.
  const balance = useMemo(
    () =>
      TYPES.map((tp) => {
        const m = team.map((s) => effectiveness(tp, speciesById(s.species)?.types ?? []));
        return { tp, weak: m.filter((x) => x > 1).length, res: m.filter((x) => x < 1).length };
      }),
    [team],
  );
  const ideas = useMemo(() => (partners && team.length < 6 ? suggestFor(team.map((s) => s.species), partners) : []), [partners, team]);
  const text = exportTeam(team);
  const learnsets = useLearnsets(team.map((s) => s.species));
  const issues = useMemo(() => checkTeam(team, learnsets), [team, learnsets]);
  // The most played Pokémon with their usual set, loaded once (cached) to test the team against them.
  const [threats, setThreats] = useState<Threat[]>([]);
  const topKey = popular ? popular.list.slice(0, 10).map((p) => p.id).join(",") : "";
  useEffect(() => {
    let live = true;
    Promise.all((topKey ? topKey.split(",") : []).map(async (id) => ({ id, preset: await fetchPreset(id) }))).then((all) => {
      if (live) setThreats(all.filter((x): x is Threat => !!x.preset));
    });
    return () => { live = false; };
  }, [topKey]);
  const survive = useMemo(() => (team.length > 0 && threats.length > 0 ? threatReport(team, threats) : []), [team, threats]);
  const speed = useMemo(() => (cur && popular ? speedBoard(cur, popular.list.slice(0, 24)) : null), [cur, popular]);
  const shareUrl = typeof window === "undefined" || team.length === 0 ? "" : `${window.location.origin}${window.location.pathname}?team=${encodeTeam(text)}`;
  const monName = (id?: string) => { const x = id ? speciesById(id) : undefined; return x ? speciesName(x, lang) : (id ?? ""); };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <p className="text-sm text-muted-foreground">{armed !== null ? t("slotArmed", { n: armed + 1 }) : t("slotsHint")}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => {
            const s = team[i];
            const spc = s && speciesById(s.species);
            const on = armed === i || over === i;
            return (
              <div
                key={i}
                onDragOver={(e) => { e.preventDefault(); setOver(i); }}
                onDragLeave={() => setOver((o) => (o === i ? null : o))}
                onDrop={(e) => dropOn(i, e)}
                className={cn("relative rounded-xl border bg-card p-2 text-center transition-colors", on ? "border-brand bg-brand/10 ring-2 ring-brand/40" : i === sel && s ? "border-info" : "border-border")}
              >
                <span className="absolute top-1 left-1.5 font-mono text-xs font-bold text-muted-foreground tabular-nums">{i + 1}</span>
                {spc ? (
                  <>
                    <button type="button" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", `slot:${i}`)} onClick={() => { setSel(i); setArmed(null); }} className="flex w-full flex-col items-center gap-1" aria-label={`${i + 1}. ${speciesName(spc, lang)}`}>
                      <MonSprite species={spc} size={64} />
                      <span className="w-full truncate text-xs font-semibold">{speciesName(spc, lang)}</span>
                    </button>
                    <button type="button" onClick={() => remove(i)} aria-label={t("remove")} className="absolute top-1 right-1 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-danger">
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" onClick={() => setArmed(armed === i ? null : i)} aria-pressed={armed === i} aria-label={t("replace")} title={t("replace")} className="absolute bottom-1 right-1 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-brand-text">
                      <RefreshCw className="size-3.5" aria-hidden />
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setArmed(armed === i ? null : i)} aria-pressed={armed === i} aria-label={t("fillSlot", { n: i + 1 })} className="grid h-[5.5rem] w-full place-items-center text-xs text-muted-foreground">
                    {armed === i ? t("chooseBelow") : t("emptySlot")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {popular && popular.list.length > 0 && (
          <div className="space-y-2 rounded-xl border border-border bg-card p-3">
            <p className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">{t("popularTitle")}</span>
              <span className="text-xs text-muted-foreground">{t("popularHint", { month: popular.month })}</span>
            </p>
            <ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-9">
              {popular.list.map((x, i) => {
                const spc = speciesById(x.id);
                if (!spc) return null;
                const used = team.some((m) => m.species === x.id);
                return (
                  <li key={x.id}>
                    <button
                      type="button"
                      draggable={!used}
                      disabled={used}
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", `mon:${x.id}`)}
                      onClick={() => pickPopular(x.id)}
                      title={`${speciesName(spc, lang)} · ${x.usage.toFixed(1)} %`}
                      className={cn("group relative flex w-full flex-col items-center rounded-lg border border-border p-1 text-center text-xs transition-colors", used ? "opacity-40" : "cursor-grab hover:border-brand/60 active:cursor-grabbing")}
                    >
                      <span className="absolute top-0.5 left-1 font-mono text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                      <GripVertical className="absolute top-0.5 right-0.5 size-3 text-muted-foreground opacity-0 group-hover:opacity-100" aria-hidden />
                      <MonSprite species={spc} size={44} />
                      <span className="w-full truncate font-medium">{speciesName(spc, lang)}</span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">{x.usage.toFixed(1)} %</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {team.length < 6 && (
          <LocalCombobox inputClassName="h-10 rounded-lg border border-border bg-background px-3 text-sm" key={team.length} options={speciesOptions} label={t("addPokemon")} placeholder={t("addPokemon")} onPick={(o) => add(o.value)} />
        )}
        {ideas.length > 0 && (
          <div className="space-y-2 rounded-xl border border-dashed border-border bg-muted/20 p-3">
            <p className="text-sm font-semibold">{team.length ? t("ideasTitle") : t("ideasStart")}</p>
            <div className="flex flex-wrap gap-2">
              {ideas.map((x) => {
                const spc = speciesById(x.id);
                if (!spc) return null;
                const mates = x.with.map((w) => speciesById(w)).filter((w) => !!w).map((w) => speciesName(w, lang));
                return (
                  <button key={x.id} type="button" onClick={() => add(x.id)} title={mates.length ? t("ideasWith", { list: mates.join(", ") }) : undefined} className="flex items-center gap-1.5 rounded-lg border border-border bg-card py-1 pr-3 pl-1 text-sm hover:border-info/60">
                    <MonSprite species={spc} size={36} />
                    <span className="font-medium">{speciesName(spc, lang)}</span>
                    {mates.length > 0 && <span className="text-xs text-muted-foreground">+{mates.length}</span>}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">{t("ideasHint")}</p>
          </div>
        )}
      </section>

      {cur && sp && (
        <section className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <MonSprite species={sp} size={56} />
            <h2 className="text-2xl font-bold">{speciesName(sp, lang)}</h2>
            {sp.types.map((x) => (
              <TypeBadgeView key={x} type={x} lang={lang} />
            ))}
            <button type="button" onClick={() => { void fillUsual(cur.species, true); toast(t("usualApplied")); }} className="ml-auto rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:border-brand/60 hover:bg-muted">{t("usualSet")}</button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-1.5 text-sm">
              <span className="font-semibold">{t("item")}</span>
              <div className="flex items-center gap-2">
                {cur.item && <ItemIcon name={ITEMS[cur.item]?.name ?? ""} size={28} />}
                <LocalCombobox inputClassName="h-10 rounded-lg border border-border bg-background px-3 text-sm" key={`${sel}-${cur.item}`} options={itemOptions} label={t("item")} placeholder={t("item")} defaultValue={cur.item} onPick={(o) => update({ item: o.value })} className="flex-1" />
              </div>
              {cur.item && ITEMS[cur.item] && <span className="block text-xs text-muted-foreground">{descText(ITEMS[cur.item], lang)}</span>}
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-semibold">{t("ability")}</span>
              <select value={cur.ability} onChange={(e) => update({ ability: e.target.value })} className="h-10 w-full rounded-lg border border-border bg-background px-2">
                {sp.abilities.map((a) => (
                  <option key={a} value={a}>{abilityName(a, lang)}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-semibold">{t("nature")}</span>
              <select value={cur.nature} onChange={(e) => update({ nature: e.target.value })} className="h-10 w-full rounded-lg border border-border bg-background px-2">
                <option value="">–</option>
                {Object.entries(NATURES).map(([n, [plus, minus]]) => (
                  <option key={n} value={n}>{natureName(n, lang)}{plus ? ` (+${t(`stat.${plus}`)} −${t(`stat.${minus!}`)})` : ""}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold">{t("moves")}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={`${sel}-${i}-${cur.moves[i] ?? ""}`} className="flex items-center gap-2">
                  <LocalCombobox inputClassName="h-10 rounded-lg border border-border bg-background px-3 text-sm" options={moveOptions} label={`${t("moves")} ${i + 1}`} placeholder={`${t("moves")} ${i + 1}`} defaultValue={cur.moves[i]} onPick={(o) => update({ moves: Object.assign([...cur.moves, "", "", "", ""].slice(0, 4), { [i]: o.value }).filter(Boolean) })} className="flex-1" />
                  {cur.moves[i] && MOVES[cur.moves[i]] && <TypeBadgeView type={MOVES[cur.moves[i]].type} lang={lang} />}
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-semibold">{t("points")}</p>
              <p className={cn("font-mono text-xs tabular-nums", spentPoints(cur.points) === MAX_POINTS ? "text-success" : "text-muted-foreground")}>{spentPoints(cur.points)} / {MAX_POINTS}</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {STATS.map((k, i) => (
                <li key={k} className="grid grid-cols-[4.5rem_1fr_2.5rem_2.5rem] items-center gap-2 text-sm">
                  <span className="text-muted-foreground">{t(`stat.${k}`)}</span>
                  <input type="range" min={0} max={MAX_PER_STAT} value={cur.points[k]} onChange={(e) => setPoints(k, Number(e.target.value))} aria-label={t(`stat.${k}`)} className="accent-[var(--color-brand)]" />
                  <span className="text-right font-mono text-xs tabular-nums">{cur.points[k]}</span>
                  <span className="text-right font-mono font-semibold tabular-nums">{statValue(k, sp.stats[i], cur.points[k], natureMod(cur.nature, k))}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {survive.length > 0 && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("threatsTitle")}</h2>
          <p className="text-xs text-muted-foreground">{t("threatsHint", { n: threats.length })}</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {survive.map((m) => (
              <li key={m.species} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm", m.ko.length ? "border-danger/60 bg-danger/10" : "border-border")}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{monName(m.species)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {m.ko.length ? t("threatsKo", { n: m.ko.length, names: m.ko.slice(0, 3).map((h) => monName(h.threat)).join(", ") }) : m.worst ? t("threatsWorst", { name: monName(m.worst.threat), pct: m.worst.maxPct }) : t("threatsNone")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {team.length > 0 && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("balance")}</h2>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:grid-cols-9">
            {balance.map((b) => (
              <div key={b.tp} className={cn("rounded-lg border px-2 py-1.5 text-center", b.weak >= 3 ? "border-danger/60 bg-danger/10" : "border-border")}>
                <TypeBadgeView type={b.tp} lang={lang} className="w-full justify-center" />
                <p className="mt-1 font-mono text-xs tabular-nums">
                  <span className={b.weak ? "text-danger" : "text-muted-foreground"}>−{b.weak}</span> <span className={b.res ? "text-success" : "text-muted-foreground"}>+{b.res}</span>
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("balanceHint")}</p>
        </section>
      )}

      {team.length > 0 && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("check")}</h2>
          {issues.length === 0 ? (
            <p className="text-sm text-success">{t("checkOk")}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {issues.map((i, k) => (
                <li key={k} className={i.severity === "error" ? "text-danger" : "text-warning"}>
                  {i.severity === "error" ? "✕ " : "! "}
                  {(t as unknown as (k: string, v: Record<string, string | number>) => string)(`issue.${i.kind}`, { mon: monName(i.mon), move: i.move ? moveName(i.move, lang) : "", n: i.n ?? 0 })}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {cur && sp && speed && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("speedTitle", { mon: speciesName(sp, lang), speed: speed.speed })}</h2>
          <p className="text-xs text-muted-foreground">{t("speedHint")}</p>
          {([["faster", speed.faster], ["grey", speed.grey], ["slower", speed.slower]] as const).map(([k, list]) => (
            <div key={k} className="space-y-1">
              <p className={cn("text-xs font-semibold uppercase", k === "faster" ? "text-success" : k === "slower" ? "text-danger" : "text-warning")}>{t(`speed.${k}`, { n: list.length })}</p>
              <div className="flex flex-wrap">{list.map((x) => <span key={x.id} title={speciesName(x, lang)}><MonSprite species={x} size={32} /></span>)}</div>
            </div>
          ))}
        </section>
      )}

      <section id="mes-equipes" className="scroll-mt-28 space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">{t("myTeams")}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder={t("teamName")} aria-label={t("teamName")} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm sm:max-w-xs" />
          <button
            type="button"
            disabled={team.length === 0}
            className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand disabled:opacity-50"
            onClick={() => {
              const label = name.trim() || t("defaultName", { n: teams.length + 1 });
              const keep = editId && teams.some((x) => x.id === editId);
              updateTeams((cur) => (keep ? cur.map((x) => (x.id === editId ? { ...x, name: label, sets: team, code, at: new Date().toISOString() } : x)) : [{ id: newId(), name: label, sets: team, code, source: "builder", at: new Date().toISOString() }, ...cur]));
              if (!keep) setEditId("");
              setName(label);
              toast(keep ? t("updated") : t("saved"));
            }}
          >
            {editId && teams.some((x) => x.id === editId) ? t("update") : t("save")}
          </button>
          {editId && teams.some((x) => x.id === editId) && (
            <button type="button" className="h-10 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted" onClick={() => { setEditId(""); toast(t("savedAsNew")); }}>{t("saveAsNew")}</button>
          )}
        </div>
        {teams.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noSaved")}</p>
        ) : (
          <ul className="space-y-2">
            {teams.map((tm) => (
              <li key={tm.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2", tm.id === editId ? "border-info" : "border-border")}>
                <span className="min-w-0 basis-40 flex-1">
                  <span className="block truncate text-sm font-semibold">{tm.name}</span>
                  {tm.code && <span className="font-mono text-xs text-muted-foreground">{tm.code}</span>}
                </span>
                <span className="flex">
                  {tm.sets.map((s) => {
                    const spc = speciesById(s.species);
                    return spc ? <MonSprite key={s.species} species={spc} size={32} /> : null;
                  })}
                </span>
                <button type="button" className="rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted" onClick={() => { setTeam(tm.sets); setCode(tm.code); setSel(0); setEditId(tm.id); setName(tm.name); toast(t("loaded")); }}>{t("load")}</button>
                <button type="button" aria-label={t("delete")} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-danger" onClick={() => { updateTeams((cur) => cur.filter((x) => x.id !== tm.id)); if (editId === tm.id) setEditId(""); toast(t("deleted")); }}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold">{t("export")}</h2>
            <span className="flex flex-wrap gap-1.5">
              {shareUrl && <CopyButton text={shareUrl} label={t("copyLink")} done={t("linkCopied")} />}
              <CopyButton text={text} label={t("copyShowdown")} done={t("copied")} />
            </span>
          </div>
          <textarea readOnly value={text} rows={8} aria-label={t("export")} className="w-full rounded-lg border border-border bg-background p-2 font-mono text-xs" />
          <label className="block space-y-1 text-sm">
            <span className="font-semibold">{t("rentalCode")}</span>
            <span className="flex items-center gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} placeholder="ABCDE12345" maxLength={10} className="h-10 flex-1 rounded-lg border border-border bg-background px-3 font-mono tracking-wider" />
              {code && <CopyButton text={code} label={t("copyCode")} done={t("codeCopied")} />}
            </span>
            <span className="block text-xs text-muted-foreground">{t("rentalHint")}</span>
          </label>
        </div>
        <div className="space-y-2 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("import")}</h2>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={8} placeholder={t("importHint")} aria-label={t("import")} className="w-full rounded-lg border border-border bg-background p-2 font-mono text-xs" />
          <button
            type="button"
            className="btn-press h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand"
            onClick={() => {
              const next = importTeam(paste);
              if (!next.length) return toast(t("importFail"));
              setTeam(next);
              setSel(0);
              setPaste("");
              toast(t("imported", { n: next.length }));
            }}
          >
            {t("importButton")}
          </button>
          {team.length > 0 && (
            <button
              type="button"
              className="ml-2 h-10 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"
              onClick={() => {
                setTeam([]);
                setCode("");
                setSel(0);
                toast(t("cleared"));
              }}
            >
              {t("clear")}
            </button>
          )}
        </div>
      </section>

    </div>
  );
}
