"use client";

import { Hourglass, Save, Swords, Trophy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/components/common/toaster";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ITEMS } from "../dex";
import { reviewBattle } from "../arena/review";
import type { DuelView } from "../arena/duel";
import type { FromEngine, ToEngine } from "../arena/types";
import { CopyButton } from "@/components/common/copy-button";
import { MODE_PICKS, duelTeamOf, newId, rememberDuelTeam, useBattles, type Mode } from "./my-data";
import { TeamPicker, type ArenaTeam } from "./team-picker";
import { BattleStage, baseId, complete, EndPanel, useArenaTeams, type BattleRecord, type Transport } from "./team-battle";

/**
 * A battle between two 1DIFF players through a link. The host shares the link and waits; the friend who opens it
 * picks a team and joins; then both play on the same screen as against 1DIFF. The page asks the server what changed
 * every few seconds, and only while it is shown: a hidden tab asks nothing.
 */
type Lobby = {
  id: string;
  v: number;
  status: "waiting" | "active" | "ended";
  mode: Mode;
  side: "p1" | "p2" | null;
  host: string;
  guest: string | null;
  hostTitle: string;
  guestTitle: string;
  view?: DuelView;
  canClaim?: boolean;
  unchanged?: boolean;
  error?: string;
};

const btn = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50";
const POLL_MS = 2500;

async function getLobby(id: string, q = ""): Promise<Lobby | { error: string }> {
  const res = await fetch(`/api/pokemon/duel/${id}${q}`, { cache: "no-store" });
  const data = (await res.json().catch(() => ({ error: "network" }))) as Lobby | { error: string };
  return res.ok ? data : { error: (data as { error?: string }).error ?? "network" };
}
async function post(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/pokemon/duel/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, error: ((await res.json().catch(() => ({}))) as { error?: string }).error };
}

/** Calls `fn` every few seconds while the page is shown; never while it is hidden. */
function usePoll(fn: () => void, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const tick = () => {
      if (!document.hidden) fn();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [fn, on]);
}

export function DuelRoom({ id, references }: { id: string; references: ArenaTeam[] }) {
  const t = useTranslations("PokemonArena");
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const r = await getLobby(id);
    if ("status" in r) setLobby(r);
    else setError(r.error ?? "network");
  }, [id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  // Before the battle starts: watch for the friend joining (host) or for the place being taken.
  usePoll(load, lobby?.status === "waiting");

  if (error === "missing") return <Notice title={t("duel.missing")} text={t("duel.missingHint")} />;
  if (error) return <Notice title={t("duel.error")} text="" />;
  if (!lobby) return <div className="h-48 animate-pulse rounded-xl bg-muted/60" />;
  if (lobby.status === "waiting" && lobby.side === "p1") return <Waiting lobby={lobby} onCancel={() => setError("missing")} />;
  if (lobby.status === "waiting") return <Join lobby={lobby} references={references} onJoined={load} />;
  if (!lobby.side) return <Notice title={t("duel.full")} text={t("duel.fullHint")} />;
  return <Duel lobby={lobby} />;
}

function Notice({ title, text }: { title: string; text: string }) {
  const t = useTranslations("PokemonArena");
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-6">
      <p className="text-lg font-bold">{title}</p>
      {text && <p className="text-sm text-muted-foreground">{text}</p>}
      <Link href="/pokemon-champions/combat" className={cn(btn, "border border-border hover:bg-muted")}>{t("duel.back")}</Link>
    </section>
  );
}

function Waiting({ lobby, onCancel }: { lobby: Lobby; onCancel: () => void }) {
  const t = useTranslations("PokemonArena");
  const [url, setUrl] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setUrl(location.href), []);
  return (
    <section className="space-y-4 rounded-xl border border-info/40 bg-card p-6">
      <p className="flex items-center gap-2 text-lg font-bold"><Hourglass className="size-5 text-info" aria-hidden /> {t("duel.waitTitle")}</p>
      <p className="text-sm text-muted-foreground">{t("duel.waitHint", { mode: t(lobby.mode), team: lobby.hostTitle })}</p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-muted px-3 py-2 font-mono text-sm">{url}</code>
        <CopyButton text={url} label={t("duel.copy")} done={t("duel.copied")} className="py-2" />
      </div>
      <p className="animate-pulse text-sm text-muted-foreground">{t("duel.waiting")}</p>
      <button
        type="button"
        onClick={async () => {
          if ((await post(lobby.id, { action: "cancel" })).ok) onCancel();
        }}
        className={cn(btn, "px-3 py-1.5 text-muted-foreground hover:text-danger")}
      >
        {t("duel.cancel")}
      </button>
    </section>
  );
}

function Join({ lobby, references, onJoined }: { lobby: Lobby; references: ArenaTeam[]; onJoined: () => void }) {
  const t = useTranslations("PokemonArena");
  const { all, remove } = useArenaTeams(references);
  const [myId, setMyId] = useState("");
  const [busy, setBusy] = useState(false);
  const my = all.find((x) => x.id === myId) ?? all[0];
  return (
    <section className="space-y-5 rounded-xl border border-border bg-card p-5">
      <div className="space-y-1">
        <p className="text-xl font-bold">{t("duel.joinTitle", { name: lobby.host })}</p>
        <p className="text-sm text-muted-foreground">{t("duel.joinHint", { mode: t(lobby.mode), n: MODE_PICKS[lobby.mode].picks })}</p>
      </div>
      <TeamPicker teams={all} value={my?.id ?? ""} onChange={setMyId} onRemove={remove} />
      <button
        type="button"
        disabled={!my || busy}
        onClick={async () => {
          if (!my) return;
          setBusy(true);
          const team = await complete(my.sets);
          rememberDuelTeam(lobby.id, my.id);
          const r = await post(lobby.id, { action: "join", team, title: my.title });
          if (!r.ok) toast(r.error === "taken" ? t("duel.full") : t("duel.error"));
          onJoined();
        }}
        className={cn(btn, "bg-brand px-6 py-2.5 text-base text-on-brand hover:opacity-90")}
      >
        <Swords className="size-5" aria-hidden /> {busy ? t("loading") : t("duel.accept")}
      </button>
    </section>
  );
}

function Duel({ lobby }: { lobby: Lobby }) {
  const t = useTranslations("PokemonArena");
  const [claim, setClaim] = useState(false);
  const [saved, setSaved] = useState(false);
  const [, updateBattles] = useBattles();
  const host = lobby.side === "p1";
  // In the battle, a guest with the host's name gets a mark (duel-store.ts): the log tells the two apart by name.
  const guestName = lobby.guest === lobby.host ? `${lobby.guest} (2)` : (lobby.guest ?? "");
  const meName = host ? lobby.host : guestName;
  const foeName = host ? guestName : lobby.host;
  const foeTitle = host ? lobby.guestTitle : lobby.hostTitle;

  const connect = useMemo(
    () =>
      (onMsg: (m: FromEngine) => void, seen: number): Transport => {
        let from = seen;
        let v = -1;
        let alive = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const tick = async () => {
          clearTimeout(timer);
          if (!alive) return;
          if (!document.hidden) {
            const r = await getLobby(lobby.id, `?v=${v}&from=${from}`);
            if (!alive) return;
            if ("view" in r && r.view) {
              v = r.v;
              from = r.view.total;
              setClaim(!!r.canClaim);
              onMsg({ t: "update", v: r.view.engine, lines: r.view.lines, snap: r.view.snap, request: r.view.request });
              if (r.view.ended) return;
            }
          }
          timer = setTimeout(tick, POLL_MS);
        };
        const wake = () => {
          if (!document.hidden) void tick();
        };
        document.addEventListener("visibilitychange", wake);
        void tick();
        return {
          send: (m: ToEngine) => {
            const body = m.t === "choose" ? { action: "choose", choice: m.choice } : m.t === "forfeit" ? { action: "forfeit" } : null;
            if (!body) return;
            void post(lobby.id, body).then((r) => {
              if (!r.ok) {
                toast(t("invalid"));
                v = -1;
              }
              void tick();
            });
          },
          close: () => {
            alive = false;
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", wake);
          },
        };
      },
    [lobby.id, t],
  );

  const saveResult = (r: BattleRecord) => {
    updateBattles((cur) => [
      {
        id: newId(),
        at: new Date().toISOString(),
        mode: lobby.mode,
        win: r.snap.winner === "p1",
        teamId: duelTeamOf(lobby.id),
        picks: r.snap.sides[0].mons.map((m) => baseId(m.species)),
        lead: r.lead.map(baseId),
        opp: r.snap.sides[1].mons.filter((m) => m.seen).map((m) => baseId(m.species)),
        oppLead: r.oppLead.map(baseId),
        oppName: `${foeName}${foeTitle ? ` · ${foeTitle}` : ""}`.slice(0, 60),
        timeline: [...r.log.filter((e) => e.kind === "ko" || e.kind === "end").map((e) => e.text), t("turns", { n: r.snap.turn })].slice(0, 60),
        lesson: "",
        duel: true,
        review: reviewBattle(r.lines, { brought: r.snap.sides[0].mons.length, hadMegaStone: r.snap.sides[0].mons.some((m) => !!ITEMS[m.item]?.mega) }),
      },
      ...cur,
    ]);
    setSaved(true);
    toast(t("savedResult"));
  };

  return (
    <BattleStage
      connect={connect}
      local={false}
      foeName={foeName}
      meName={meName}
      waitText={t("duel.foeTurn", { name: foeName })}
      facing={t("duel.facing", { name: foeName })}
      onFail={() => toast(t("duel.error"))}
      stopped={null}
      extra={
        claim && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/50 bg-warning/10 p-4 text-sm">
            <span>{t("duel.idle", { name: foeName })}</span>
            <button type="button" onClick={() => { setClaim(false); void post(lobby.id, { action: "claim" }); }} className={cn(btn, "border border-border hover:bg-muted")}>
              <Trophy className="size-4" aria-hidden /> {t("duel.claim")}
            </button>
          </div>
        )
      }
      end={(r) => (
        <EndPanel snap={r.snap} winHint={t("duel.wonHint", { name: foeName })} lostHint={t("duel.lostHint")}>
          <button type="button" onClick={() => saveResult(r)} disabled={saved} className={cn(btn, "bg-brand text-on-brand hover:opacity-90")}>
            <Save className="size-4" aria-hidden /> {saved ? t("saved") : t("saveResult")}
          </button>
          <Link href="/pokemon-champions/combat" className={cn(btn, "border border-border hover:bg-muted")}>{t("duel.again")}</Link>
          {saved && <Link href="/pokemon-champions/joueur" className={cn(btn, "text-brand-text hover:underline")}>{t("seeResults")}</Link>}
        </EndPanel>
      )}
    />
  );
}
