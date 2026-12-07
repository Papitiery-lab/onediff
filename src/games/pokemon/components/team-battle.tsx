"use client";

import { ArrowLeftRight, RotateCcw, Save, Shield, Sparkles, Swords } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/common/toaster";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { effectiveness, MOVES, moveName, speciesById, speciesName, TYPE_COLOR, type PType, abilityName, itemName } from "../dex";
import type { SetData } from "../showdown";
import { LogReader, type LogEntry } from "../arena/log";
import type { ArenaRequest, FromEngine, MonView, Snapshot, ToEngine } from "../arena/types";
import { fetchPreset } from "./hooks";
import { ItemIcon, MonSprite, TypeBadgeView } from "./marks";
import { MODE_PICKS, newId, useBattles, useTeams, type Mode } from "./my-data";

/** A team the player can pick (theirs, the builder's, or a proven one) or face. */
export type ArenaTeam = { id: string; label: string; detail?: string; sets: SetData[] };

const BUILDER_KEY = "1diff:pokemon:team";
const SITE_NAME = "1DIFF";
const btn = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50";

/** Attacks, item, nature and points for the Pokémon saved without them (reference teams): the ladder's usual set. */
async function complete(sets: SetData[]): Promise<SetData[]> {
  return Promise.all(
    sets.map(async (s) => {
      if (s.moves.filter(Boolean).length) return s;
      const p = await fetchPreset(s.species);
      if (!p) return s;
      const spent = Object.values(s.points).some((v) => v > 0);
      return { ...s, moves: p.moves, item: s.item || p.item, ability: s.ability || p.ability, nature: s.nature || p.nature, points: spent ? s.points : p.points };
    }),
  );
}

type Phase = "setup" | "loading" | "battle";

export function TeamBattle({ references }: { references: ArenaTeam[] }) {
  const t = useTranslations("PokemonArena");
  const tLog = useTranslations("PokemonArena.log");
  const lang = useLocale() as Lang;
  const [teams, , teamsReady] = useTeams();
  const [builder, setBuilder] = useState<SetData[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BUILDER_KEY) ?? "null") as { team?: SetData[] } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.team?.length) setBuilder(saved.team.filter((s) => speciesById(s.species)));
    } catch {}
  }, []);

  const mine = useMemo<ArenaTeam[]>(
    () => [
      ...(builder.length ? [{ id: "builder", label: t("builderTeam"), sets: builder }] : []),
      ...teams.filter((x) => x.sets.length >= 3).map((x) => ({ id: `saved:${x.id}`, label: x.name, sets: x.sets })),
      ...references.map((r) => ({ ...r, id: `ref:${r.id}` })),
    ],
    [builder, teams, references, t],
  );

  const [mode, setMode] = useState<Mode>("double");
  const [myId, setMyId] = useState("");
  const [oppId, setOppId] = useState("random");
  const my = mine.find((x) => x.id === myId) ?? mine[0];

  const [phase, setPhase] = useState<Phase>("setup");
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [request, setRequest] = useState<ArenaRequest | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [failed, setFailed] = useState("");
  const [opp, setOpp] = useState<ArenaTeam | null>(null);
  const [saved, setSaved] = useState(false);
  const worker = useRef<Worker | null>(null);
  const reader = useRef<LogReader | null>(null);
  const first = useRef<{ lead: string[]; oppLead: string[] }>({ lead: [], oppLead: [] });
  const last = useRef<{ my: ArenaTeam; opp: ArenaTeam; mode: Mode } | null>(null);
  const [, updateBattles] = useBattles();

  useEffect(() => () => worker.current?.terminate(), []);

  const onMessage = useCallback(
    (msg: FromEngine) => {
      if (msg.t === "fail") {
        setFailed(msg.message);
        setPhase("setup");
        return;
      }
      setPhase("battle");
      setSnap(msg.snap);
      setRequest(msg.request);
      if (msg.error) toast(t("invalid"));
      const entries = msg.lines.map((l) => reader.current!.read(l)).filter((e): e is LogEntry => !!e);
      if (entries.length) setLog((cur) => [...cur, ...entries]);
      // The Pokémon sent first, for "Mes résultats".
      if (!first.current.lead.length && msg.snap.turn >= 1) {
        const act = (n: 0 | 1) => msg.snap.sides[n].mons.filter((m) => m.active >= 0).sort((a, b) => a.active - b.active).map((m) => m.species);
        first.current = { lead: act(0), oppLead: act(1) };
      }
    },
    [t],
  );

  const send = (m: ToEngine) => worker.current?.postMessage(m);

  const start = async (again?: boolean) => {
    const ctx = again && last.current ? last.current : my ? { my, opp: pickOpp(), mode } : null;
    if (!ctx) return;
    setFailed("");
    setPhase("loading");
    setLog([]);
    setSnap(null);
    setRequest(null);
    setSaved(false);
    first.current = { lead: [], oppLead: [] };
    reader.current = new LogReader((k, v) => tLog(k as Parameters<typeof tLog>[0], v), lang, SITE_NAME);
    const [p1, p2] = await Promise.all([complete(ctx.my.sets), complete(ctx.opp.sets)]);
    last.current = ctx;
    setOpp(ctx.opp);
    worker.current?.terminate();
    const w = new Worker(new URL("../arena/battle.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<FromEngine>) => onMessage(e.data);
    w.onerror = () => {
      setFailed(t("loadError"));
      setPhase("setup");
    };
    worker.current = w;
    send({ t: "start", start: { mode: ctx.mode, p1: { name: t("you"), sets: p1 }, p2: { name: SITE_NAME, sets: p2 } } });
  };

  function pickOpp(): ArenaTeam {
    const pool = references.filter((r) => `ref:${r.id}` !== my?.id);
    const chosen = references.find((r) => r.id === oppId);
    return chosen ?? pool[Math.floor(Math.random() * pool.length)] ?? references[0];
  }

  const saveResult = () => {
    if (!snap || !last.current) return;
    const ctx = last.current;
    updateBattles((cur) => [
      {
        id: newId(),
        at: new Date().toISOString(),
        mode: ctx.mode,
        win: snap.winner === "p1",
        teamId: ctx.my.id.startsWith("saved:") ? ctx.my.id.slice(6) : "",
        picks: snap.sides[0].mons.map((m) => baseId(m.species)),
        lead: first.current.lead.map(baseId),
        opp: ctx.opp.sets.map((s) => s.species),
        oppLead: first.current.oppLead.map(baseId),
        oppName: `${SITE_NAME} · ${t("training")}`,
        timeline: [...log.filter((e) => e.kind === "ko" || e.kind === "end").map((e) => e.text), t("turns", { n: snap.turn })].slice(0, 60),
        lesson: "",
        training: true,
      },
      ...cur,
    ]);
    setSaved(true);
    toast(t("savedResult"));
  };

  if (phase !== "battle" || !snap) {
    return (
      <Setup
        {...{ mode, setMode, mine, my, setMyId, oppId, setOppId, references, ready: teamsReady, loading: phase === "loading", failed }}
        onStart={() => start()}
      />
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        <Field snap={snap} lang={lang} />
        <SideRow side={snap.sides[1]} foe lang={lang} preview={!!request?.teamPreview} />
        <SideRow side={snap.sides[0]} lang={lang} preview={!!request?.teamPreview} />
        {snap.ended ? (
          <section className={cn("space-y-3 rounded-xl border p-5", snap.winner === "p1" ? "border-success/50 bg-success/10" : "border-border bg-card")}>
            <p className="text-2xl font-bold">{snap.winner === "p1" ? t("won") : snap.winner === "p2" ? t("lost") : t("draw")}</p>
            <p className="text-sm text-muted-foreground">{snap.winner === "p1" ? t("wonHint") : t("lostHint")}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={saveResult} disabled={saved} className={cn(btn, "bg-brand text-on-brand hover:opacity-90")}>
                <Save className="size-4" aria-hidden /> {saved ? t("saved") : t("saveResult")}
              </button>
              <button type="button" onClick={() => start(true)} className={cn(btn, "border border-border hover:bg-muted")}>
                <RotateCcw className="size-4" aria-hidden /> {t("rematch")}
              </button>
              <button type="button" onClick={() => setPhase("setup")} className={cn(btn, "border border-border hover:bg-muted")}>
                {t("changeTeams")}
              </button>
              {saved && <Link href="/pokemon-champions/joueur" className={cn(btn, "text-brand-text hover:underline")}>{t("seeResults")}</Link>}
            </div>
          </section>
        ) : request ? (
          <Actions key={`${snap.turn}-${request.teamPreview ? "p" : request.forceSwitch ? "s" : "m"}-${log.length}`} request={request} snap={snap} lang={lang} onChoose={(choice) => send({ t: "choose", choice })} />
        ) : (
          <p className="animate-pulse rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">{t("waiting")}</p>
        )}
        {opp && <p className="text-xs text-muted-foreground">{t("facing", { team: opp.label })}</p>}
      </div>
      <Log entries={log} />
    </div>
  );
}

/** Méga forms back to the Pokémon brought ("charizardmegay" → "charizard"), as the player saved their team. */
const baseId = (id: string) => {
  const sp = speciesById(id);
  return sp?.mega ? (speciesById(sp.base.toLowerCase().replace(/[^a-z0-9]/g, ""))?.id ?? id) : id;
};

function Setup(p: {
  mode: Mode;
  setMode: (m: Mode) => void;
  mine: ArenaTeam[];
  my: ArenaTeam | undefined;
  setMyId: (id: string) => void;
  oppId: string;
  setOppId: (id: string) => void;
  references: ArenaTeam[];
  ready: boolean;
  loading: boolean;
  failed: string;
  onStart: () => void;
}) {
  const t = useTranslations("PokemonArena");
  const lang = useLocale() as Lang;
  const sel = "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm";
  const opp = p.references.find((r) => r.id === p.oppId);
  return (
    <section className="space-y-5 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t("mode")} className="flex rounded-lg border border-border p-0.5">
          {(["double", "solo"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={p.mode === m} onClick={() => p.setMode(m)} className={cn("rounded-md px-4 py-1.5 text-sm font-semibold transition-colors", p.mode === m ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground")}>
              {t(m)}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t(`${p.mode}Hint`, { n: MODE_PICKS[p.mode].picks })}</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="font-semibold">{t("myTeam")}</span>
          <select value={p.my?.id ?? ""} onChange={(e) => p.setMyId(e.target.value)} className={sel}>
            {p.mine.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          {p.my && <TeamStrip sets={p.my.sets} lang={lang} />}
          {p.ready && !p.mine.some((x) => !x.id.startsWith("ref:")) && (
            <span className="block text-xs text-muted-foreground">
              {t("noOwnTeam")} <Link href="/pokemon-champions/constructeur" className="font-medium text-brand-text hover:underline">{t("buildTeam")}</Link>
            </span>
          )}
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-semibold">{t("oppTeam")}</span>
          <select value={p.oppId} onChange={(e) => p.setOppId(e.target.value)} className={sel}>
            <option value="random">{t("randomTeam")}</option>
            {p.references.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          {opp ? <TeamStrip sets={opp.sets} lang={lang} /> : <span className="block text-xs text-muted-foreground">{t("randomHint")}</span>}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={p.onStart} disabled={!p.my || p.loading || !p.references.length} className={cn(btn, "bg-brand px-6 py-2.5 text-base text-on-brand hover:opacity-90")}>
          <Swords className="size-5" aria-hidden /> {p.loading ? t("loading") : t("start")}
        </button>
        <p className="max-w-xl text-xs text-muted-foreground">{t("startHint")}</p>
      </div>
      {p.failed && <p className="text-sm text-danger">{p.failed}</p>}
    </section>
  );
}

function TeamStrip({ sets, lang }: { sets: SetData[]; lang: Lang }) {
  return (
    <span className="flex flex-wrap gap-1">
      {sets.map((s, i) => {
        const sp = speciesById(s.species);
        return sp ? <span key={i} title={speciesName(sp, lang)}><MonSprite species={sp} size={40} /></span> : null;
      })}
    </span>
  );
}

const FIELD_KEYS: Record<string, "rain" | "sun" | "sand" | "snow"> = {
  raindance: "rain", sunnyday: "sun", sandstorm: "sand", snowscape: "snow", hail: "snow", primordialsea: "rain", desolateland: "sun",
};

function Field({ snap, lang }: { snap: Snapshot; lang: Lang }) {
  const t = useTranslations("PokemonArena");
  const chips = [
    snap.weather && FIELD_KEYS[snap.weather] ? t(`log.weatherName.${FIELD_KEYS[snap.weather]}`) : "",
    snap.terrain ? moveName(snap.terrain, lang) : "",
    ...snap.pseudo.map((id) => moveName(id, lang)),
    ...snap.sides[0].conditions.map((id) => `${moveName(id, lang)} (${t("you")})`),
    ...snap.sides[1].conditions.map((id) => `${moveName(id, lang)} (${SITE_NAME})`),
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="rounded-md bg-muted px-2.5 py-1 font-mono font-semibold tabular-nums">{snap.turn ? t("turnN", { n: snap.turn }) : t("preview")}</span>
      {chips.map((c) => <span key={c} className="rounded-full border border-info/40 bg-info/10 px-2.5 py-0.5 text-xs font-medium">{c}</span>)}
    </div>
  );
}

const STATUS_COLOR: Record<string, string> = { brn: "#d4571f", par: "#c79a0c", slp: "#7d7d6f", psn: "#8a3d9c", tox: "#8a3d9c", frz: "#3aa6a6" };

function HpBar({ hp, maxhp }: { hp: number; maxhp: number }) {
  const share = maxhp ? hp / maxhp : 0;
  const color = share > 0.5 ? "bg-success" : share > 0.2 ? "bg-warning" : "bg-danger";
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={maxhp} aria-valuenow={hp}>
      <span className={cn("block h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.max(0, Math.min(100, share * 100))}%` }} />
    </span>
  );
}

function MonCard({ mon, foe, lang }: { mon: MonView; foe?: boolean; lang: Lang }) {
  const t = useTranslations("PokemonArena");
  const sp = speciesById(mon.species);
  if (!sp) return null;
  const boosts = Object.entries(mon.boosts);
  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-xl border bg-card p-3", foe ? "border-danger/30" : "border-info/40", mon.fainted && "opacity-50")}>
      <MonSprite species={sp} size={72} className={foe ? "" : "-scale-x-100"} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex items-center gap-2">
          <span className="truncate font-bold">{speciesName(sp, lang)}</span>
          {mon.status && <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white uppercase" style={{ backgroundColor: STATUS_COLOR[mon.status] ?? "#777" }}>{t(`log.st.${mon.status as "brn"}`)}</span>}
        </p>
        <HpBar hp={mon.hp} maxhp={mon.maxhp} />
        <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">{foe ? `${mon.hp} %` : `${mon.hp} / ${mon.maxhp}`}</span>
          <span className="flex gap-1">{mon.types.map((x) => <TypeBadgeView key={x} type={x} lang={lang} className="px-1.5 text-[9px]" />)}</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
          {mon.item && <span className="inline-flex items-center gap-1"><ItemIcon name={itemName(mon.item, "en")} size={16} />{itemName(mon.item, lang)}</span>}
          {mon.ability && <span>{abilityName(mon.ability, lang)}</span>}
          {boosts.map(([k, v]) => <span key={k} className={cn("font-mono font-semibold", v > 0 ? "text-success" : "text-danger")}>{t(`log.stat.${k as "atk"}`)} {v > 0 ? `+${v}` : v}</span>)}
        </p>
      </div>
    </div>
  );
}

function SideRow({ side, foe, lang, preview }: { side: Snapshot["sides"][number]; foe?: boolean; lang: Lang; preview: boolean }) {
  const t = useTranslations("PokemonArena");
  const active = side.mons.filter((m) => m.active >= 0).sort((a, b) => a.active - b.active);
  const bench = side.mons.filter((m) => m.active < 0);
  return (
    <section className="space-y-2" aria-label={foe ? SITE_NAME : t("you")}>
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-xs font-semibold tracking-wide uppercase", foe ? "text-danger" : "text-info")}>{foe ? SITE_NAME : t("you")}</p>
        <span className="flex items-center gap-0.5">
          {bench.map((m) => {
            const sp = speciesById(m.species);
            const hidden = foe && !preview && !m.seen;
            return hidden || !sp ? (
              <span key={m.slot} title={t("unknown")} className="grid size-8 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground">?</span>
            ) : (
              <span key={m.slot} title={speciesName(sp, lang)} className={cn(m.fainted && "opacity-30 grayscale")}><MonSprite species={sp} size={preview ? 52 : 32} /></span>
            );
          })}
        </span>
      </div>
      {active.length > 0 && <div className="flex flex-col gap-2 sm:flex-row">{active.map((m) => <MonCard key={m.slot} mon={m} foe={foe} lang={lang} />)}</div>}
    </section>
  );
}

function effLabel(mult: number) {
  return mult === 0 ? "×0" : mult >= 4 ? "×4" : mult >= 2 ? "×2" : mult <= 0.25 ? "×¼" : mult < 1 ? "×½" : "";
}

const FOE_TARGETS = new Set(["normal", "any", "adjacentFoe"]);

/** The player's turn: team preview, replacements, or an attack (and its target) for each Pokémon on the field. */
function Actions({ request, snap, lang, onChoose }: { request: ArenaRequest; snap: Snapshot; lang: Lang; onChoose: (c: string) => void }) {
  const t = useTranslations("PokemonArena");
  const me = snap.sides[0].mons;
  const foes = snap.sides[1].mons.filter((m) => m.active >= 0 && !m.fainted).sort((a, b) => a.active - b.active);
  const doubles = snap.doubles;
  const [order, setOrder] = useState<number[]>([]);
  // Empty places on the field (a fainted Pokémon with nobody to replace it) pass their turn.
  const [parts, setParts] = useState<string[]>(() => {
    const out: string[] = [];
    while (out.length < (request.active?.length ?? 0) && !me.find((m) => m.active === out.length && !m.fainted)) out.push("pass");
    return out;
  });
  const [pendingMove, setPendingMove] = useState<number | null>(null);
  const [mega, setMega] = useState(false);

  if (request.teamPreview) {
    const size = request.maxChosenTeamSize ?? me.length;
    const leads = doubles ? 2 : 1;
    return (
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="font-semibold">{t("previewTitle", { n: size })}</p>
        <p className="text-xs text-muted-foreground">{t("previewHint", { n: leads })}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {me.map((m) => {
            const sp = speciesById(m.species);
            const at = order.indexOf(m.slot);
            return sp ? (
              <button key={m.slot} type="button" aria-pressed={at >= 0} onClick={() => setOrder((o) => (o.includes(m.slot) ? o.filter((x) => x !== m.slot) : o.length < size ? [...o, m.slot] : o))} className={cn("relative flex flex-col items-center rounded-lg border p-2 text-xs transition-colors", at >= 0 ? "border-info bg-info/15" : "border-border hover:border-info/50")}>
                {at >= 0 && <span className="absolute top-1 left-1 rounded bg-info px-1.5 font-mono text-[10px] font-bold text-white">{at < leads ? t("leadShort") : at + 1}</span>}
                <MonSprite species={sp} size={56} />
                <span className="truncate">{speciesName(sp, lang)}</span>
              </button>
            ) : null;
          })}
        </div>
        <button type="button" disabled={order.length !== size} onClick={() => onChoose(`team ${order.join("")}`)} className={cn(btn, "bg-brand text-on-brand hover:opacity-90")}>{t("confirmTeam")}</button>
      </section>
    );
  }

  const bench = me.filter((m) => m.active < 0 && !m.fainted);
  const taken = parts.map((p) => /^switch (\d)/.exec(p)?.[1]).filter(Boolean).map(Number);

  if (request.forceSwitch) {
    const need = request.forceSwitch.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    const slot = need[parts.length];
    const finish = (list: string[]) => onChoose(request.forceSwitch!.map((x, i) => (x ? (list[need.indexOf(i)] ?? "pass") : "pass")).join(", "));
    const free = bench.filter((m) => !taken.includes(m.slot));
    if (slot === undefined || !free.length) {
      return <button type="button" onClick={() => finish(parts)} className={cn(btn, "bg-brand text-on-brand")}>{t("confirm")}</button>;
    }
    return (
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="font-semibold">{t("replace")}</p>
        <SwitchList mons={free} lang={lang} foes={foes} onPick={(n) => { const next = [...parts, `switch ${n}`]; if (next.length >= need.length || next.length >= bench.length) finish(next); else setParts(next); }} />
      </section>
    );
  }

  const active = request.active ?? [];
  const slot = parts.length;
  const user = me.find((m) => m.active === slot);
  const data = active[slot];
  const finish = (list: string[]) => onChoose(list.join(", "));
  const push = (choice: string) => {
    const next = [...parts, choice];
    setPendingMove(null);
    setMega(false);
    // Fainted or absent Pokémon on the remaining slots pass their turn.
    let i = next.length;
    while (i < active.length && !me.find((m) => m.active === i && !m.fainted)) {
      next.push("pass");
      i++;
    }
    if (next.length >= active.length) finish(next);
    else setParts(next);
  };
  if (!user || !data) return null;
  const megaUsed = parts.some((p) => p.endsWith(" mega"));
  const sp = speciesById(user.species);
  const megaSuffix = mega && data.canMegaEvo && !megaUsed ? " mega" : "";
  const aim = (i: number, target: string | undefined) => {
    if (!doubles) return push(`move ${i + 1}${megaSuffix}`);
    const allyAlive = me.some((m) => m.active >= 0 && m.active !== slot && !m.fainted);
    if (target === "adjacentAlly") return allyAlive ? push(`move ${i + 1} ${-(1 - slot) - 1}${megaSuffix}`) : push(`move ${i + 1}${megaSuffix}`);
    if (!FOE_TARGETS.has(target ?? "")) return push(`move ${i + 1}${megaSuffix}`);
    if (foes.length === 1) return push(`move ${i + 1} ${foes[0].active + 1}${megaSuffix}`);
    setPendingMove(i);
  };

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{t("whatDo", { mon: sp ? speciesName(sp, lang) : "" })}</p>
        <div className="flex items-center gap-2">
          {data.canMegaEvo && !megaUsed && (
            <button type="button" aria-pressed={mega} onClick={() => setMega(!mega)} className={cn(btn, "px-3 py-1.5", mega ? "bg-brand text-on-brand" : "border border-border hover:bg-muted")}>
              <Sparkles className="size-4" aria-hidden /> {t("megaEvolve")}
            </button>
          )}
          {parts.length > 0 && (
            <button type="button" onClick={() => { setParts((cur) => { const k = cur.findIndex((x) => x !== "pass"); return k < 0 ? cur : cur.slice(0, k); }); setPendingMove(null); }} className={cn(btn, "px-3 py-1.5 text-muted-foreground hover:text-foreground")}>{t("undo")}</button>
          )}
        </div>
      </div>

      {pendingMove !== null ? (
        <div className="space-y-2">
          <p className="text-sm">{t("pickTarget", { move: moveName(data.moves[pendingMove].id, lang) })}</p>
          <div className="flex flex-wrap gap-2">
            {foes.map((f) => {
              const fsp = speciesById(f.species);
              return (
                <button key={f.slot} type="button" onClick={() => push(`move ${pendingMove + 1} ${f.active + 1}${megaSuffix}`)} className={cn(btn, "border border-danger/40 hover:bg-danger/10")}>
                  {fsp && <MonSprite species={fsp} size={32} />} {fsp ? speciesName(fsp, lang) : ""}
                </button>
              );
            })}
            {me.filter((m) => m.active >= 0 && m.active !== slot && !m.fainted).map((a) => {
              const asp = speciesById(a.species);
              return (
                <button key={a.slot} type="button" onClick={() => push(`move ${pendingMove + 1} ${-(a.active + 1)}${megaSuffix}`)} className={cn(btn, "border border-border text-muted-foreground hover:bg-muted")}>
                  {asp && <MonSprite species={asp} size={32} />} {t("ally")}
                </button>
              );
            })}
            <button type="button" onClick={() => setPendingMove(null)} className={cn(btn, "text-muted-foreground hover:text-foreground")}>{t("back")}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {data.moves.map((m, i) => {
              const mv = MOVES[m.id];
              const color = TYPE_COLOR[(mv?.type ?? "Normal") as PType] ?? "#777";
              const mults = mv && mv.cat !== "Status" ? foes.map((f) => effectiveness(mv.type, f.types)) : [];
              const best = mults.length ? Math.max(...mults) : 1;
              const disabled = !!m.disabled || m.pp === 0;
              return (
                <button key={m.id} type="button" disabled={disabled} onClick={() => aim(i, m.target)} className="group flex min-w-0 items-center gap-2 rounded-lg border-2 bg-background px-2.5 py-2 text-left sm:gap-3 sm:px-3 transition-colors hover:bg-muted disabled:opacity-40" style={{ borderColor: color }}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{moveName(m.id, lang)}</span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      {mv && <TypeBadgeView type={mv.type} lang={lang} className="px-1.5 text-[9px]" />}
                      {mv?.bp ? <span>{t("power", { n: mv.bp })}</span> : mv ? <span>{t("statusMove")}</span> : null}
                      {m.maxpp ? <span className="font-mono tabular-nums">{m.pp}/{m.maxpp} PP</span> : null}
                    </span>
                  </span>
                  {effLabel(best) && <span className={cn("rounded-md px-1.5 py-0.5 font-mono text-xs font-bold", best >= 2 ? "bg-success/20 text-success" : "bg-danger/15 text-danger")} title={t("vsFoes")}>{effLabel(best)}</span>}
                </button>
              );
            })}
          </div>
          {!data.trapped && bench.filter((m) => !taken.includes(m.slot)).length > 0 && (
            <details className="text-sm">
              <summary className="flex cursor-pointer items-center gap-2 font-semibold text-muted-foreground hover:text-foreground"><ArrowLeftRight className="size-4" aria-hidden /> {t("switchOut")}</summary>
              <div className="pt-2">
                <SwitchList mons={bench.filter((m) => !taken.includes(m.slot))} lang={lang} foes={foes} onPick={(n) => push(`switch ${n}`)} />
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}

/** Bench Pokémon to send in, with how their types fare against the foes on the field. */
function SwitchList({ mons, foes, lang, onPick }: { mons: MonView[]; foes: MonView[]; lang: Lang; onPick: (slot: number) => void }) {
  const t = useTranslations("PokemonArena");
  return (
    <div className="flex flex-wrap gap-2">
      {mons.map((m) => {
        const sp = speciesById(m.species);
        if (!sp) return null;
        const threat = Math.max(1, ...foes.flatMap((f) => f.types.map((ty) => effectiveness(ty, m.types))));
        return (
          <button key={m.slot} type="button" onClick={() => onPick(m.slot)} className={cn(btn, "border border-border px-2 py-1.5 hover:bg-muted")} title={threat >= 2 ? t("weakTo") : undefined}>
            <MonSprite species={sp} size={36} />
            <span className="text-left">
              <span className="block">{speciesName(sp, lang)}</span>
              <span className="block font-mono text-[11px] text-muted-foreground tabular-nums">{Math.round((100 * m.hp) / m.maxhp)} %{threat >= 2 && <Shield className="ml-1 inline size-3 text-danger" aria-label={t("weakTo")} />}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Log({ entries }: { entries: LogEntry[] }) {
  const t = useTranslations("PokemonArena");
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [entries.length]);
  return (
    <aside className="flex max-h-[36rem] flex-col rounded-xl border border-border bg-card lg:sticky lg:top-20" aria-label={t("log.title")}>
      <p className="border-b border-border px-4 py-2 text-sm font-semibold">{t("log.title")}</p>
      <ol className="flex-1 space-y-0.5 overflow-y-auto px-4 py-2 text-[13px] leading-5" aria-live="polite">
        {entries.map((e, i) => (
          <li
            key={i}
            className={cn(
              e.kind === "turn" && "mt-2 border-t border-border pt-2 font-mono text-xs font-bold text-muted-foreground uppercase",
              e.kind === "move" && "font-semibold",
              e.kind === "ko" && "font-bold text-danger",
              e.kind === "end" && "mt-2 font-bold text-brand-text",
              e.side === "p2" && e.kind === "move" && "text-danger/90",
              e.side === "p1" && e.kind === "move" && "text-info",
              (e.kind === "info" || e.kind === "good" || e.kind === "bad") && "text-muted-foreground",
            )}
          >
            {e.text}
          </li>
        ))}
        <li ref={end} aria-hidden />
      </ol>
    </aside>
  );
}
