import { ChevronDown, ChevronUp, Crown, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { canEdit, type Board, type Match, type Slot, type Table } from "@/games/aoe4/tourney/engine";
import { bestOfFor, type TourneyState } from "@/games/aoe4/tourney/store";

/** Texts of the board, read once by the page (ICU values filled here with `fill`). */
export type BoardLabels = Record<
  | "final" | "semi" | "quarter" | "round" | "grandFinal" | "thirdPlace" | "winners" | "losers" | "bracket" | "group" | "groups" | "swiss" | "roundRobin" | "table"
  | "winnerOf" | "loserOf" | "placeOf" | "bye" | "matchN" | "bo" | "openRoom" | "joinRoom" | "seeRoom" | "enterScore" | "save" | "clear" | "locked" | "played"
  | "wins" | "losses" | "games" | "buchholz" | "champion" | "toPlay" | "waiting" | "roundOf",
  string
>;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

type Ctx = {
  id: string;
  state: TourneyState;
  board: Board;
  L: BoardLabels;
  /** Number shown for each match ("Match 7"), in play order. */
  numbers: Map<string, number>;
  /** The viewer's entrant index, or null. */
  me: number | null;
  owner: boolean;
  action: (form: FormData) => Promise<void>;
};

const GROUP = (i: number) => String.fromCharCode(65 + i);

function slotName(c: Ctx, m: Match, side: 0 | 1): { name: string; known: boolean } {
  const e = m.entrants[side];
  if (e !== null) return { name: c.state.entrants[e].name, known: true };
  const slot: Slot = m.slots[side];
  // Nobody comes on this side: an empty place in the tree, or the loser of a match that was not played.
  if (slot === null || m.status === "bye") return { name: c.L.bye, known: false };
  if ("from" in slot) return { name: fill(slot.take === "W" ? c.L.winnerOf : c.L.loserOf, { n: c.numbers.get(slot.from) ?? "?" }), known: false };
  if ("group" in slot) return { name: fill(c.L.placeOf, { rank: slot.rank + 1, group: GROUP(slot.group) }), known: false };
  return { name: "…", known: false };
}

function MatchCard({ c, m }: { c: Ctx; m: Match }) {
  const { L, state, board } = c;
  const bo = bestOfFor(state, board, m.id);
  const link = state.rooms[m.id];
  const mine = c.me !== null && m.entrants.includes(c.me);
  const editable = c.owner && canEdit(board, m.id);
  const need = Math.ceil(bo / 2);
  return (
    <div data-motion="1" className={`rounded-lg border bg-card text-sm ${m.status === "ready" ? "border-info/50" : "border-border"} ${m.status === "bye" ? "opacity-60" : ""}`}>
      <p className="flex items-center justify-between gap-2 border-b border-border px-2.5 py-1 text-xs text-muted-foreground">
        <span>{fill(L.matchN, { n: c.numbers.get(m.id) ?? "" })}</span>
        <span className="tabular-nums">{m.status === "bye" ? L.bye : fill(L.bo, { n: bo })}</span>
      </p>
      <ul>
        {([0, 1] as const).map((side) => {
          const s = slotName(c, m, side);
          const e = m.entrants[side];
          const won = m.winner !== null && e === m.winner;
          return (
            <li key={side} className={`flex items-center gap-2 px-2.5 py-1.5 ${side ? "border-t border-border/60" : ""}`}>
              {e !== null ? <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{e + 1}</span> : <span className="w-5 shrink-0" />}
              <span className={`min-w-0 flex-1 truncate ${s.known ? (won ? "font-semibold" : m.status === "done" ? "text-muted-foreground" : "") : "text-xs italic text-muted-foreground"}`}>{s.name}</span>
              {m.score ? <span className={`tabular-nums ${won ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{m.score[side]}</span> : null}
            </li>
          );
        })}
      </ul>
      {(m.status === "ready" || m.status === "done") && (link || mine || editable) ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border px-2.5 py-2">
          {link ? (
            <Link href={`/aoe4/outils/draft/${link.room}`} className="inline-flex min-h-9 items-center rounded-md border border-border px-2.5 text-xs font-semibold hover:border-info">
              {mine && m.status === "ready" ? L.joinRoom : L.seeRoom}
            </Link>
          ) : mine && m.status === "ready" ? (
            <form action={c.action}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="match" value={m.id} />
              <button name="do" value="room" className="inline-flex min-h-9 items-center rounded-md bg-brand px-2.5 text-xs font-semibold text-on-brand hover:opacity-90">{L.openRoom}</button>
            </form>
          ) : null}
          {editable ? (
            <details className="min-w-0 flex-1">
              <summary className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border px-2.5 text-xs font-semibold hover:border-info">{L.enterScore}</summary>
              <form action={c.action} className="mt-2 flex flex-wrap items-center gap-1.5">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="match" value={m.id} />
                {([0, 1] as const).map((side) => (
                  <input
                    key={side} type="number" name={side ? "b" : "a"} min={0} max={need} required inputMode="numeric" defaultValue={m.score?.[side] ?? ""}
                    aria-label={slotName(c, m, side).name}
                    className="h-9 w-12 rounded-md border border-border bg-background px-1 text-center text-sm tabular-nums focus-visible:border-info focus-visible:outline-none"
                  />
                ))}
                <button name="do" value="report" className="inline-flex h-9 items-center rounded-md bg-brand px-2.5 text-xs font-semibold text-on-brand">{L.save}</button>
                {m.status === "done" ? (
                  <button name="do" value="clear" formNoValidate className="inline-flex h-9 items-center rounded-md border border-border px-2.5 text-xs font-semibold hover:border-danger">{L.clear}</button>
                ) : null}
              </form>
            </details>
          ) : c.owner && m.status === "done" ? (
            <span className="text-xs text-muted-foreground">{L.locked}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** A knockout stage: one column a round, side by side; it scrolls sideways on a phone. */
function Bracket({ c, title, matches, roundName }: { c: Ctx; title: string; matches: Match[]; roundName: (round: number, last: number) => string }) {
  const shown = matches.filter((m) => m.status !== "void");
  if (!shown.length) return null;
  const rounds = [...new Set(shown.map((m) => m.round))].sort((a, b) => a - b);
  const last = Math.max(...matches.map((m) => m.round));
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {rounds.map((r) => (
          <div key={r} className="flex w-60 shrink-0 snap-start flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{roundName(r, last)}</h3>
            <div className="flex flex-1 flex-col justify-around gap-2">
              {shown.filter((m) => m.round === r).map((m) => (
                <MatchCard key={m.id} c={c} m={m} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Standings({ c, table, swiss }: { c: Ctx; table: Table; swiss: boolean }) {
  const { L } = c;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th className="w-8 px-2 py-1.5 text-right font-medium">#</th>
            <th className="px-2 py-1.5 text-left font-medium">{table.group !== undefined ? fill(L.group, { group: GROUP(table.group) }) : L.table}</th>
            <th className="px-2 py-1.5 text-right font-medium">{L.wins}</th>
            <th className="px-2 py-1.5 text-right font-medium">{L.losses}</th>
            <th className="px-2 py-1.5 text-right font-medium">{L.games}</th>
            {swiss ? <th className="px-2 py-1.5 text-right font-medium">{L.buchholz}</th> : null}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={r.e} className={`border-b border-border/60 last:border-0 ${c.me === r.e ? "bg-info/10" : ""}`}>
              <td className="px-2 py-1.5 text-right tabular-nums text-muted-foreground">{i + 1}</td>
              <td className="max-w-40 truncate px-2 py-1.5 font-medium">{c.state.entrants[r.e].name}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{r.wins}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{r.losses}</td>
              <td className="px-2 py-1.5 text-right tabular-nums text-muted-foreground">{r.gamesFor}-{r.gamesAgainst}</td>
              {swiss ? <td className="px-2 py-1.5 text-right tabular-nums text-muted-foreground">{r.buchholz}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A league stage (group, Swiss, round robin): its matches round by round. */
function Rounds({ c, matches }: { c: Ctx; matches: Match[] }) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  return (
    <div className="space-y-3">
      {rounds.map((r) => (
        <div key={r} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{fill(c.L.round, { n: r })}</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {matches.filter((m) => m.round === r).map((m) => (
              <MatchCard key={m.id} c={c} m={m} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The running tournament: champion, tables, then every stage with its matches. */
export function TourneyBoard(props: Omit<Ctx, "numbers">) {
  const { board, L, state } = props;
  const playable = board.matches.filter((m) => m.status !== "void" && m.status !== "bye");
  const c: Ctx = { ...props, numbers: new Map(playable.map((m, i) => [m.id, i + 1])) };
  const of = (stage: Match["stage"], prefix?: string) => board.matches.filter((m) => m.stage === stage && (!prefix || m.id.startsWith(prefix)));
  const knockout = (round: number, last: number) => {
    const left = last - round;
    return left === 0 ? L.final : left === 1 ? L.semi : left === 2 ? L.quarter : fill(L.roundOf, { n: 2 ** left, players: 2 ** (left + 1) });
  };
  const numbered = (round: number) => fill(L.round, { n: round });
  const third = board.matches.filter((m) => m.stage === "T");
  const left = playable.filter((m) => m.status === "ready").length;
  return (
    <div className="space-y-6">
      {board.champion !== null ? (
        <p className="flex items-center gap-2 rounded-xl border border-mustard/50 bg-mustard/12 px-4 py-3 text-base font-semibold">
          <Crown className="size-5 text-mustard-text" aria-hidden /> {fill(L.champion, { name: state.entrants[board.champion].name })}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{left ? fill(L.toPlay, { n: left }) : L.waiting}</p>
      )}
      {board.kind === "groups" ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{L.groups}</h2>
          {board.tables.map((t) => (
            <div key={t.group} className="space-y-3">
              <Standings c={c} table={t} swiss={false} />
              <details open={!t.complete}>
                <summary className="cursor-pointer text-sm font-semibold text-info-text">{fill(L.group, { group: GROUP(t.group!) })} · {L.played}</summary>
                <div className="mt-2">
                  <Rounds c={c} matches={of("G").filter((m) => m.group === t.group)} />
                </div>
              </details>
            </div>
          ))}
        </section>
      ) : null}
      {board.kind === "swiss" || board.kind === "roundrobin" ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{board.kind === "swiss" ? fill(L.swiss, { n: board.rounds }) : L.roundRobin}</h2>
          <Standings c={c} table={board.tables[0]} swiss={board.kind === "swiss"} />
          <Rounds c={c} matches={of(board.kind === "swiss" ? "S" : "R")} />
        </section>
      ) : null}
      {board.kind === "single" ? <Bracket c={c} title={L.bracket} matches={of("W")} roundName={knockout} /> : null}
      {board.kind === "groups" ? <Bracket c={c} title={L.bracket} matches={of("W", "P")} roundName={knockout} /> : null}
      {board.kind === "double" ? (
        <>
          <Bracket c={c} title={L.winners} matches={of("W")} roundName={knockout} />
          <Bracket c={c} title={L.losers} matches={of("L")} roundName={numbered} />
          <Bracket c={c} title={L.grandFinal} matches={of("F")} roundName={() => L.grandFinal} />
        </>
      ) : null}
      {third.length && third[0].status !== "void" ? (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{L.thirdPlace}</h2>
          <div className="max-w-60">
            <MatchCard c={c} m={third[0]} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

/** Seed list before the start, with the organizer's arrows. */
export function EntrantList({ id, state, owner, me, action, labels }: { id: string; state: TourneyState; owner: boolean; me: number | null; action: (form: FormData) => Promise<void>; labels: { up: string; down: string; remove: string; you: string; byHand: string } }) {
  const btn = "inline-flex size-9 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-info hover:text-foreground disabled:opacity-30";
  return (
    <ol className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
      {state.entrants.map((e, i) => (
        <li key={i} className="flex items-center gap-2 px-3 py-1.5">
          <span className="w-6 shrink-0 text-right tabular-nums text-muted-foreground">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate font-medium">
            {e.name}
            {me === i ? <span className="ml-2 rounded bg-info/15 px-1.5 py-0.5 text-xs text-info-text">{labels.you}</span> : null}
            {e.userId === null ? <span className="ml-2 text-xs font-normal text-muted-foreground">{labels.byHand}</span> : null}
          </span>
          {owner ? (
            <form action={action} className="flex shrink-0 gap-1">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="index" value={i} />
              <button name="do" value="up" disabled={i === 0} aria-label={labels.up} className={btn}><ChevronUp className="size-4" aria-hidden /></button>
              <button name="do" value="down" disabled={i === state.entrants.length - 1} aria-label={labels.down} className={btn}><ChevronDown className="size-4" aria-hidden /></button>
              <button name="do" value="remove" aria-label={labels.remove} className={btn}><X className="size-4" aria-hidden /></button>
            </form>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
