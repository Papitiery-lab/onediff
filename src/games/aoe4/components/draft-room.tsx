"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, Copy, Map as MapIcon, Crosshair, Dices, Link2, Shuffle, Timer, Trophy, X } from "lucide-react";
import { draftMove } from "@/app/[locale]/aoe4/outils/draft/actions";
import { Link } from "@/i18n/navigation";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { lineup, lockedCivs, other, type Action, type GameView, type Side } from "@/games/aoe4/draft/engine";
import type { DraftCiv, DraftMap } from "@/games/aoe4/draft/pools";
import type { JoinAction, RoomView } from "@/games/aoe4/draft/store";
import { cn } from "@/lib/utils";

export type DraftLabels = Record<
  | "roomTitle" | "share" | "copied" | "join" | "spectator" | "waiting" | "waitingSpectator" | "you" | "yourTurn" | "theirTurn" | "doMapBan" | "doMapPick"
  | "doCivBan" | "doPick2" | "doSnipe" | "doReport" | "waitPick2" | "waitSnipe" | "waitOther" | "confirm" | "picked" | "mapBan" | "mapPick" | "decider"
  | "civBans" | "mapsTitle" | "civsTitle" | "playedHint" | "games" | "game" | "hidden" | "sniped" | "plays" | "iWon" | "theyWon" | "reported" | "disagree" | "won"
  | "done" | "doneNoWinner" | "recap" | "auto" | "offline" | "error" | "signIn" | "signInLink" | "snipeIt" | "profile" | "profileNone" | "profileHint" | "noVerifiedProfile"
  | "teamNameJoin" | "joinTeam" | "joinCaptain" | "mateInfo" | "weWon",
  string
>;

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
/** Faster while choices are being made, slower while a game is played. */
const POLL_MS = { live: 2000, game: 8000 };

function Flag({ civ, name, className }: { civ: string; name: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- tiny static flag
  return <img src={flagSrc(civ)} alt={name} title={name} width={104} height={56} className={cn("h-6 w-auto shrink-0 rounded-[3px]", className)} />;
}

export function DraftRoom({
  initial, maps, civs, labels: L, signedIn, profiles,
}: { initial: RoomView; maps: DraftMap[]; civs: DraftCiv[]; labels: DraftLabels; signedIn: boolean; profiles: { id: number; name: string }[] }) {
  const [view, setView] = useState(initial);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState<"link" | "recap" | null>(null);
  // Profile the guest plays with: none chosen yet (undefined), none (0) or one of their own verified profiles.
  const [joinProfile, setJoinProfile] = useState<number | undefined>(undefined);
  // Server clock minus ours, from the last answer; clock is the server's time as we estimate it, for the countdown.
  const skew = useRef(0);
  const [clock, setClock] = useState(initial.now);
  useEffect(() => {
    skew.current = initial.now - Date.now();
  }, [initial.now]);

  const { draft, me, names } = view;
  // Rooms read before teams existed have none of these fields.
  const teamSize = view.teamSize ?? 1;
  const teamNames = view.teamNames ?? [null, null];
  const mates = view.mates ?? [[], []];
  const myTeam = view.team ?? me;
  const picks = teamSize + 1;
  const [teamName, setTeamName] = useState("");
  const canTeam = (view.canJoinTeam ?? [false, false]).some((ok, s) => ok && names[s as Side]);
  const ph = draft.phase;
  /** A side's name: its team name in 2v2/3v3, else its captain. */
  const name = (s: Side) => teamNames[s] ?? names[s] ?? "…";
  const civName = useMemo(() => Object.fromEntries(civs.map((c) => [c.slug, c.name])), [civs]);
  const mapBy = useMemo(() => Object.fromEntries(maps.map((m) => [m.slug, m])), [maps]);

  const accept = useCallback((next: RoomView) => {
    skew.current = next.now - Date.now();
    setClock(next.now);
    setView((cur) => (next.version >= cur.version ? next : cur));
  }, []);

  // Light polling: only while the page is visible, slower during a game, none once the series is over.
  const done = ph.kind === "done";
  const slow = ph.kind === "report" || ph.kind === "waiting";
  const version = view.version;
  useEffect(() => {
    if (done) return;
    let stop = false;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/aoe4/draft/${view.id}?v=${version}`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        if (!stop && !body.same) accept(body as RoomView);
        setOffline(false);
      } catch {
        if (!stop) setOffline(true);
      }
    };
    const id = window.setInterval(poll, slow ? POLL_MS.game : POLL_MS.live);
    const onVisible = () => !document.hidden && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [view.id, version, done, slow, accept]);

  // The countdown ticks only while a choice is timed.
  useEffect(() => {
    if (draft.deadline === null) return;
    const id = window.setInterval(() => setClock(Date.now() + skew.current), 500);
    return () => window.clearInterval(id);
  }, [draft.deadline]);
  const left = draft.deadline === null ? null : Math.max(0, Math.ceil((draft.deadline - clock) / 1000));

  const send = (action: Action | JoinAction) =>
    start(async () => {
      setError(false);
      const res = await draftMove(view.id, action);
      if (res.view) accept(res.view);
      if (!res.ok) setError(true);
    });

  // ---------- What the viewer may do now ----------
  const step = ph.kind === "step" ? ph.step : null;
  const myStep = step && me !== null && step.side === me ? step : null;
  const game: GameView | null = ph.kind === "pick2" || ph.kind === "snipe" || ph.kind === "report" ? draft.games[ph.game] : null;
  const gameNo = ph.kind === "pick2" || ph.kind === "snipe" || ph.kind === "report" ? ph.game + 1 : 0;
  // Picks are made in turn and in the open: a civilization taken in this game is gone for the other side (Martin, 23/12).
  const canPick2 = ph.kind === "pick2" && me !== null && ph.turn === me;
  const myPicks = me !== null && Array.isArray(game?.picks[me]) ? (game!.picks[me] as string[]).length : 0;
  const canSnipe = ph.kind === "snipe" && me !== null && game?.snipes[me] === null;
  const canReport = ph.kind === "report" && me !== null;

  // A ban is a player's own and only takes the civilization from the opponent: what is struck out for the viewer is what
  // they banned (while banning) or what was banned against them (while picking); a spectator sees every ban.
  const banning = step?.kind === "civBan";
  const bannedCivs = new Set(me === null ? [...draft.civBans[0], ...draft.civBans[1]] : banning ? draft.civBans[me] : draft.civBans[other(me)]);
  const takenNow = new Set(ph.kind === "pick2" && game ? ([0, 1] as Side[]).flatMap((s) => (Array.isArray(game.picks[s]) ? (game.picks[s] as string[]) : [])) : []);
  // A civ a side already played cannot be picked again by that side, in 1v1 and in teams (the engine frees the oldest
  // games again when a long team series runs short).
  const played = (s: Side) => lockedCivs(draft, s);
  const lockedMine = me !== null && ph.kind === "pick2" ? played(me).size : 0;
  const pickable = me !== null ? civs.filter((c) => !draft.civBans[other(me)].includes(c.slug) && !played(me).has(c.slug) && !takenNow.has(c.slug)) : [];

  // ---------- The status line ----------
  let status: string;
  let mine = false;
  if (ph.kind === "waiting") status = me === 0 ? L.waiting : L.waitingSpectator;
  else if (ph.kind === "step") {
    mine = myStep !== null;
    const what = ph.step.kind === "mapBan" ? L.doMapBan : ph.step.kind === "mapPick" ? L.doMapPick : L.doCivBan;
    status = mine ? what : `${fill(L.theirTurn, { name: name(ph.step.side) })} · ${what.toLowerCase()}`;
  } else if (ph.kind === "pick2") {
    mine = canPick2;
    status = canPick2 ? fill(L.doPick2, { n: gameNo, k: picks, i: myPicks + 1 }) : `${fill(L.theirTurn, { name: name(ph.turn) })} · ${fill(L.waitPick2, { n: gameNo })}`;
  } else if (ph.kind === "snipe") {
    mine = canSnipe;
    status = canSnipe ? fill(L.doSnipe, { n: gameNo, k: picks }) : me !== null ? fill(L.waitOther, { name: name(other(me)) }) : fill(L.waitSnipe, { n: gameNo });
  } else if (ph.kind === "report") {
    mine = canReport && game?.reports[me!] === null;
    status = fill(L.doReport, { n: gameNo });
  } else {
    const w = ph.winner;
    status = w === null ? L.doneNoWinner : fill(L.done, { name: name(w), score: `${draft.wins[w]}-${draft.wins[other(w)]}` });
  }

  const copy = async (what: "link" | "recap") => {
    const text = what === "link" ? window.location.href : recapText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard refused: nothing to do */
    }
  };
  const recapText = () => {
    const lines = [`${view.tournament ? `${view.tournament} · ` : ""}${fill(L.roomTitle, { format: `BO${draft.format}` })} · ${name(0)} ${draft.wins[0]}-${draft.wins[1]} ${name(1)}`];
    draft.games.forEach((g, i) => {
      if (!lineup(g, 0).length) return;
      const w = g.winner === null ? "" : ` → ${name(g.winner)}`;
      const civsOf = (s: Side) => lineup(g, s).map((c) => civName[c] ?? c).join(" + ");
      lines.push(`${fill(L.game, { n: i + 1 })} · ${mapBy[g.map]?.name ?? g.map} · ${civsOf(0)} vs ${civsOf(1)}${w}`);
    });
    lines.push(window.location.href);
    return lines.join("\n");
  };

  // ---------- Map tiles: state of each map ----------
  const mapState = (slug: string): { label: string; tone: "ban" | "pick" | "decider"; game?: number } | null => {
    for (const s of [0, 1] as Side[]) if (draft.mapBans[s].includes(slug)) return { label: fill(L.mapBan, { name: name(s) }), tone: "ban" };
    const i = draft.maps.indexOf(slug);
    if (i < 0) return null;
    const entry = draft.log.find((l) => (l.kind === "mapPick" || l.kind === "decider") && l.value === slug);
    return entry?.kind === "decider" ? { label: L.decider, tone: "decider", game: i + 1 } : { label: fill(L.mapPick, { name: name(entry?.side ?? 0) }), tone: "pick", game: i + 1 };
  };
  const mapClickable = (slug: string) => !!myStep && myStep.kind !== "civBan" && !mapState(slug) && !pending;

  const civClickable = (slug: string) =>
    !pending && ((myStep?.kind === "civBan" && !bannedCivs.has(slug)) || (canPick2 && pickable.some((c) => c.slug === slug)));
  const onCiv = (slug: string) => {
    if (myStep?.kind === "civBan") return send({ type: "civBan", value: slug });
    if (canPick2) send({ type: "pick", value: slug });
  };
  const showCivGrid = step?.kind === "civBan" || ph.kind === "pick2";

  return (
    <div className="space-y-4">
      {/* Header: both players, the score, the link. */}
      <header className="space-y-3 rounded-xl border border-border bg-gradient-to-b from-muted/50 to-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{fill(L.roomTitle, { format: `BO${draft.format}` })}</h1>
            {view.tournament ? <p className="truncate text-sm text-muted-foreground">{view.tournament}</p> : null}
          </div>
          <button type="button" onClick={() => copy("link")} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium hover:border-info">
            {copied === "link" ? <Check className="size-4 text-teal-text" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
            {copied === "link" ? L.copied : L.share}
          </button>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {([0, 1] as Side[]).map((s) => (
            <div key={s} className={cn("min-w-0", s === 0 ? "order-1" : "order-3 text-right")}>
              <p className={cn("truncate text-base font-semibold sm:text-lg", s === 0 ? "text-brand-text" : "text-info-text")}>{teamSize > 1 ? teamNames[s] ?? names[s] ?? "…" : names[s] ?? "…"}</p>
              {teamSize > 1 ? (
                <p className="truncate text-xs text-muted-foreground">{[names[s], ...mates[s].map((m) => m.name)].filter(Boolean).join(" · ") || "…"}</p>
              ) : null}
              {myTeam === s ? <p className="text-xs text-muted-foreground">({L.you})</p> : null}
            </div>
          ))}
          <p className="order-2 rounded-lg bg-card px-3 py-1 text-2xl font-bold tabular-nums" aria-label={`${draft.wins[0]} - ${draft.wins[1]}`}>
            {draft.wins[0]}<span className="px-1.5 text-muted-foreground">-</span>{draft.wins[1]}
          </p>
        </div>
      </header>

      {/* What happens now. */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "sticky top-[calc(var(--page-bar-top)+0.5rem)] z-10 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold shadow-sm backdrop-blur",
          mine ? "border-brand bg-brand/15" : "border-border bg-card/95",
        )}
      >
        {done ? <Trophy className="size-5 shrink-0 text-mustard-text" aria-hidden /> : mine ? <Crosshair className="size-5 shrink-0 text-brand" aria-hidden /> : <Dices className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
        <span className="min-w-0 flex-1">{mine ? <span className="mr-1.5 text-brand-text">{L.yourTurn} ·</span> : null}{status}</span>
        {left !== null ? (
          <span className={cn("inline-flex items-center gap-1 tabular-nums", left <= 10 && "text-danger")}>
            <Timer className="size-4" aria-hidden />
            {left}s
          </span>
        ) : null}
      </div>
      {offline ? <p className="text-xs text-muted-foreground">{L.offline}</p> : null}
      {error ? <p role="alert" className="rounded-lg bg-danger/12 px-3 py-2 text-sm text-danger">{L.error}</p> : null}

      {view.canJoin || canTeam ? (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          {profiles.length ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">{L.profile}</legend>
              <div className="flex flex-wrap gap-2">
                {[...profiles, { id: 0, name: L.profileNone }].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={joinProfile === p.id}
                    onClick={() => setJoinProfile(p.id)}
                    className={cn("rounded-lg border px-3 py-2 text-sm font-medium", joinProfile === p.id ? "border-brand bg-brand/12" : "border-border hover:border-info")}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{L.profileHint}</p>
            </fieldset>
          ) : (
            <p className="text-xs text-muted-foreground">{L.noVerifiedProfile}</p>
          )}
          {view.canJoin && teamSize > 1 ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">{L.teamNameJoin}</span>
              <input
                type="text"
                value={teamName}
                maxLength={40}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:border-info focus-visible:outline-none"
              />
            </label>
          ) : null}
          {view.canJoin ? (
            <button
              type="button"
              disabled={pending || (profiles.length > 0 && joinProfile === undefined)}
              onClick={() => send({ type: "join", profile: joinProfile || null, teamName })}
              className="w-full rounded-lg bg-brand px-4 py-3 text-base font-semibold text-on-brand hover:opacity-90 disabled:opacity-50"
            >
              {teamSize > 1 ? L.joinCaptain : L.join}
            </button>
          ) : null}
          {/* Teammates (2v2, 3v3): join a side whose captain is in. */}
          {canTeam ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              {([0, 1] as Side[]).filter((s) => view.canJoinTeam[s] && names[s]).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={pending || (profiles.length > 0 && joinProfile === undefined)}
                  onClick={() => send({ type: "joinTeam", side: s, profile: joinProfile || null })}
                  className="flex-1 rounded-lg border-2 border-border bg-card px-4 py-2.5 text-sm font-semibold hover:border-info disabled:opacity-50"
                >
                  {fill(L.joinTeam, { name: name(s) })}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : me === null && !signedIn && draft.started === false ? (
        <p className="rounded-xl border border-border bg-card p-4 text-sm">
          {L.signIn} <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">{L.signInLink}</Link>
        </p>
      ) : me === null && myTeam !== null ? (
        <p className="text-sm text-muted-foreground">{fill(L.mateInfo, { name: names[myTeam] ?? "…" })}</p>
      ) : me === null ? (
        <p className="text-sm text-muted-foreground">{L.spectator}</p>
      ) : null}

      {/* Snipe: the opponent's two civs, big. */}
      {canSnipe && game && me !== null && Array.isArray(game.picks[other(me)]) ? (
        <div className="grid grid-cols-2 gap-3">
          {(game.picks[other(me)] as string[]).map((c) => (
            <button
              key={c}
              type="button"
              disabled={pending}
              onClick={() => send({ type: "snipe", value: c })}
              className="flex flex-col items-center gap-2 rounded-xl border-2 border-border bg-card p-4 font-semibold transition hover:border-danger focus-visible:border-danger disabled:opacity-60"
            >
              <Flag civ={c} name={civName[c] ?? c} className="h-12" />
              <span className="text-sm">{civName[c] ?? c}</span>
              <span className="inline-flex items-center gap-1 text-xs text-danger"><Crosshair className="size-3.5" aria-hidden />{L.snipeIt}</span>
            </button>
          ))}
        </div>
      ) : null}

      {/* Report: who won the game. */}
      {canReport && game && me !== null ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <div className="grid grid-cols-2 gap-3">
            {([me, other(me)] as Side[]).map((s) => (
              <button
                key={s}
                type="button"
                disabled={pending}
                onClick={() => send({ type: "report", winner: s })}
                className={cn(
                  "rounded-lg border-2 px-3 py-3 text-sm font-semibold transition disabled:opacity-60",
                  game.reports[me] === s ? "border-brand bg-brand/15" : "border-border hover:border-info",
                )}
              >
                {s === me ? (teamSize > 1 ? L.weWon : L.iWon) : fill(L.theyWon, { name: name(s) })}
              </button>
            ))}
          </div>
          {game.reports[me] !== null && game.reports[other(me)] !== null && game.reports[me] !== game.reports[other(me)] ? (
            <p className="text-sm text-danger">{L.disagree}</p>
          ) : game.reports[me] !== null ? (
            <p className="text-sm text-muted-foreground">{fill(L.reported, { name: name(game.reports[me]!) })}</p>
          ) : null}
        </div>
      ) : null}

      {/* Civilizations: bans, then the picks in turn. */}
      {showCivGrid ? (
        <section className="space-y-2 rounded-xl border border-border bg-card p-3 sm:p-4" aria-labelledby="draft-civs">
          <div className="flex items-center justify-between gap-2">
            <h2 id="draft-civs" className="text-base font-semibold">{L.civsTitle}</h2>
          </div>
          {lockedMine > 0 ? <p className="text-xs text-muted-foreground">{L.playedHint}</p> : null}
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-7">
            {civs.map((c) => {
              const banned = bannedCivs.has(c.slug);
              const on = takenNow.has(c.slug);
              const ok = civClickable(c.slug);
              return (
                <li key={c.slug}>
                  <button
                    type="button"
                    disabled={!ok}
                    aria-pressed={ph.kind === "pick2" ? on : undefined}
                    onClick={() => onCiv(c.slug)}
                    className={cn(
                      "flex w-full flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center text-[11px] leading-tight transition sm:text-xs",
                      on ? "border-brand bg-brand/15 font-semibold" : "border-border",
                      ok && !on && "hover:border-info",
                      !ok && !on && "opacity-40",
                      banned && "line-through",
                    )}
                  >
                    <Flag civ={c.slug} name={c.name} />
                    <span className="line-clamp-2">{c.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Banned civs, per player. */}
      {draft.civBans[0].length || draft.civBans[1].length ? (
        <section className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-3 text-sm" aria-label={L.civBans}>
          {([0, 1] as Side[]).map((s) => (
            <div key={s} className={cn("min-w-0 space-y-1.5", s === 1 && "text-right")}>
              <p className="truncate text-xs text-muted-foreground">{L.civBans} · {name(s)} → {name(other(s))}</p>
              <div className={cn("flex flex-wrap gap-1.5", s === 1 && "justify-end")}>
                {draft.civBans[s].map((c) => (
                  <span key={c} className="relative">
                    <Flag civ={c} name={civName[c] ?? c} className="opacity-60 grayscale" />
                    <X className="absolute inset-0 m-auto size-5 text-danger" aria-hidden />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {/* Games: map, both sides' picks and snipes, the civ played, the winner. */}
      {draft.games.length ? (
        <section className="space-y-2" aria-labelledby="draft-games">
          <h2 id="draft-games" className="text-base font-semibold">{L.games}</h2>
          <ol className="space-y-2">
            {draft.games.map((g, i) => {
              const m = mapBy[g.map];
              const current = game === g;
              return (
                <li key={i} className={cn("rounded-xl border bg-card p-2.5 sm:p-3", current ? "border-info" : "border-border")}>
                  <div className="flex items-center gap-2.5">
                    {m?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- wiki icon
                      <img src={m.image} alt="" loading="lazy" className="size-11 shrink-0 rounded-md object-cover" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">{fill(L.game, { n: i + 1 })}</p>
                      <p className="truncate text-sm font-semibold">{m?.name ?? g.map}</p>
                    </div>
                    {g.winner !== null ? (
                      <span className="inline-flex max-w-[45%] items-center gap-1 truncate rounded-md bg-mustard/15 px-2 py-1 text-xs font-semibold">
                        <Trophy className="size-3.5 shrink-0 text-mustard-text" aria-hidden />
                        <span className="truncate">{name(g.winner)}</span>
                      </span>
                    ) : null}
                  </div>
                  {g.picks[0] !== null || g.picks[1] !== null ? (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {([0, 1] as Side[]).map((s) => (
                        <div key={s} className={cn("flex min-w-0 flex-wrap items-center gap-1.5", s === 1 && "justify-end")}>
                          {g.picks[s] === "hidden" ? (
                            <span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">{L.hidden}</span>
                          ) : Array.isArray(g.picks[s]) ? (
                            (g.picks[s] as string[]).map((c) => {
                              const sniped = g.snipes[other(s)] === c;
                              const plays = lineup(g, s).includes(c);
                              return (
                                <span key={c} className={cn("relative inline-flex items-center gap-1 rounded-md px-1 py-0.5", plays && "bg-teal/15 ring-1 ring-teal")}>
                                  <Flag civ={c} name={civName[c] ?? c} className={cn(sniped && "opacity-40 grayscale")} />
                                  {sniped ? <X className="absolute left-1 top-0.5 size-5 text-danger" aria-label={L.sniped} /> : null}
                                  {plays ? <span className="hidden text-xs font-semibold sm:inline">{civName[c]}</span> : null}
                                </span>
                              );
                            })
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {/* Maps: the pool and what became of each map. */}
      <section className="space-y-2" aria-labelledby="draft-maps">
        <h2 id="draft-maps" className="text-base font-semibold">{L.mapsTitle}</h2>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {maps.map((m) => {
            const st = mapState(m.slug);
            const ok = mapClickable(m.slug);
            return (
              <li key={m.slug}>
                <button
                  type="button"
                  disabled={!ok}
                  onClick={() => send({ type: "map", value: m.slug })}
                  className={cn(
                    "relative block w-full overflow-hidden rounded-lg border bg-muted/30 text-left transition",
                    ok ? "border-brand hover:ring-2 hover:ring-brand" : "border-border",
                    st?.tone === "ban" && "opacity-45 grayscale",
                    st && st.tone !== "ban" && "border-teal",
                  )}
                >
                  {m.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- wiki icon
                    <img src={m.image} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid aspect-square w-full place-items-center bg-info-surface text-info-text"><MapIcon className="size-8" /></span>
                  )}
                  {st?.game ? (
                    <span className="absolute left-1 top-1 grid size-6 place-items-center rounded-full bg-teal text-xs font-bold text-white">{st.game}</span>
                  ) : null}
                  {st?.tone === "ban" ? <X className="absolute right-1 top-1 size-6 rounded-full bg-danger p-0.5 text-white" aria-hidden /> : null}
                  {st?.tone === "decider" ? <Shuffle className="absolute right-1 top-1 size-6 rounded-full bg-mustard p-1 text-white" aria-hidden /> : null}
                  <span className="block truncate px-1.5 pt-1 text-[11px] font-medium sm:text-xs">{m.name}</span>
                  <span className={cn("block truncate px-1.5 pb-1 text-[10px] sm:text-[11px]", st?.tone === "ban" ? "text-danger" : "text-muted-foreground")}>{st?.label ?? "\u00a0"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {done ? (
        <button type="button" onClick={() => copy("recap")} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:border-info">
          {copied === "recap" ? <Check className="size-4 text-teal-text" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied === "recap" ? L.copied : L.recap}
        </button>
      ) : null}
    </div>
  );
}
