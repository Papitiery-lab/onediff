import { Clapperboard } from "lucide-react";
import { CopyButton } from "@/components/common/copy-button";
import type { EndStrip, StripTone } from "@/games/aoe4/analysis/end-strip";

/** 4:58, short enough for three ages on one line of a phone. */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;

const TONE: Record<StripTone, string> = { good: "text-success", even: "text-foreground", bad: "text-danger" };

export type EndStripLabels = {
  aria: string;
  ages: string;
  bank: string;
  bankHint: string;
  fights: string;
  fightsValue: (won: number, lost: number) => string;
  fightsHint: string;
  villagers: string;
  villagersValue: (mine: number, theirs: number) => string;
  villagersHint: string;
};

/**
 * The whole game on one line, above the tabs (Martin, 18/12, idea from Age Up Coach): ages, average bank,
 * fights won and lost, villagers lost before 30:00. 2 columns on a phone, 4 from sm. No script.
 */
export function EndStripView({ strip, labels, locale }: { strip: EndStrip; labels: EndStripLabels; locale: string }) {
  const cells: { key: string; label: string; value: React.ReactNode; hint?: string; tone?: StripTone }[] = [
    {
      key: "ages",
      label: labels.ages,
      value: (
        <span className="flex flex-wrap gap-x-2">
          {strip.ages.map((a) => (
            <span key={a.age} className={a.at === null ? "text-muted-foreground" : ""}>
              <span className="font-pixel text-xs text-muted-foreground">{a.age}</span> {a.at === null ? "–" : clock(a.at)}
            </span>
          ))}
        </span>
      ),
    },
  ];
  if (strip.bank) cells.push({ key: "bank", label: labels.bank, value: strip.bank.value.toLocaleString(locale), hint: labels.bankHint, tone: strip.bank.tone });
  if (strip.fights) cells.push({ key: "fights", label: labels.fights, value: labels.fightsValue(strip.fights.won, strip.fights.lost), hint: labels.fightsHint, tone: strip.fights.tone });
  if (strip.villagersLost)
    cells.push({
      key: "villagers",
      label: labels.villagers,
      value: labels.villagersValue(strip.villagersLost.mine, strip.villagersLost.theirs),
      hint: labels.villagersHint,
      tone: strip.villagersLost.tone,
    });
  return (
    <dl aria-label={labels.aria} data-reveal className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-4">
      {cells.map((c, i) => (
        <div key={c.key} title={c.hint} className={`min-w-0 px-3 py-2 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t border-border sm:border-t-0" : ""} ${i > 0 ? "sm:border-l" : ""}`}>
          <dt className="truncate text-xs text-muted-foreground">{c.label}</dt>
          <dd className={`mt-0.5 text-sm font-semibold tabular-nums ${c.tone ? TONE[c.tone] : ""}`}>{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type ReplayLabels = {
  summary: string;
  intro: string;
  steps: [string, string, string];
  copy: string;
  copied: string;
  stats: string;
  help: string;
  note: string;
};

/**
 * How to watch the game again in AoE IV (Martin, 18/12). A replay is a list of orders that only the game can play
 * again, not a video: no MP4 is possible. The official Stats page gives the file (when the player shares their
 * history); the launch option is ready to copy. A closed <details>: nothing to load until it is opened.
 */
export function ReplayGuide({ gameId, labels }: { gameId: number; labels: ReplayLabels }) {
  const option = `-dev -replay playback:AgeIV_Replay_${gameId}`;
  return (
    <details className="group text-sm">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
        <Clapperboard className="size-3.5" aria-hidden /> {labels.summary}
      </summary>
      <div className="mt-2 max-w-xl space-y-2 rounded-xl border border-border bg-card p-3">
        <p className="text-muted-foreground">{labels.intro}</p>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>
            {labels.steps[0]}{" "}
            <a href="https://www.ageofempires.com/stats/ageiv/" target="_blank" rel="noopener noreferrer" className="font-medium text-brand-text underline-offset-4 hover:underline">
              {labels.stats} ↗
            </a>
          </li>
          <li>
            {labels.steps[1]} <code className="break-all rounded bg-muted px-1 py-0.5 text-xs">Documents\My Games\Age of Empires IV\playback</code>
          </li>
          <li>
            {labels.steps[2]}
            <span className="mt-1 flex flex-wrap items-center gap-2">
              <code className="break-all rounded bg-muted px-1.5 py-1 text-xs">{option}</code>
              <CopyButton text={option} label={labels.copy} done={labels.copied} />
            </span>
          </li>
        </ol>
        <p className="text-xs text-muted-foreground">
          {labels.note}{" "}
          <a href="https://support.ageofempires.com/hc/en-us/articles/34920298779540-Downloading-Replay-Files-through-the-Age-of-Empires-Stats-page" target="_blank" rel="noopener noreferrer" className="text-brand-text underline-offset-4 hover:underline">
            {labels.help} ↗
          </a>
        </p>
      </div>
    </details>
  );
}
