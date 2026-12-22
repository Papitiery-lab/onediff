import { PlayCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type VideoTip = {
  id: string;
  title: string;
  body: string;
  /** Numbered steps (a build order), when the tip has some. */
  steps?: string[];
  /** Language of the steps, when it differs from the page. */
  stepsLang?: string;
  /** Small tags under the title (phase, opponent...). */
  badges?: string[];
  link: string;
};

/**
 * A tip drawn from a creator's video, shared by the games that have a "conseils" page (Dawn of War IV,
 * soon WoW). Server component, no script: the long texts are plain and the link opens the video.
 * The creator is never named. `accent` is any CSS colour for the left bar.
 */
export function VideoTipCard({ tip, accent, videoLabel, className }: { tip: VideoTip; accent?: string; videoLabel: string; className?: string }) {
  return (
    <li className={cn("relative overflow-hidden rounded-xl border border-border bg-card/60 py-3 pr-2 pl-4", className)}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-brand" style={accent ? { background: accent } : undefined} />
      <div className="flex gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="font-medium leading-snug">{tip.title}</p>
          {!!tip.badges?.length && (
            <p className="flex flex-wrap gap-1.5">
              {tip.badges.map((b) => (
                <span key={b} className="rounded-md border border-border px-1.5 text-xs leading-5 text-muted-foreground">
                  {b}
                </span>
              ))}
            </p>
          )}
          <p className="text-sm leading-relaxed text-muted-foreground">{tip.body}</p>
          {!!tip.steps?.length && (
            <ol lang={tip.stepsLang} className="space-y-1 pt-1 text-sm leading-relaxed">
              {tip.steps.map((s, i) => (
                <li key={s} className="flex gap-2.5">
                  <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded bg-muted font-mono text-xs font-bold">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <a href={tip.link} target="_blank" rel="noopener noreferrer" aria-label={videoLabel} title={videoLabel} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <PlayCircle className="size-5" aria-hidden />
        </a>
      </div>
    </li>
  );
}

/**
 * A list of tips: the first few, then a link to the page that lists them all (so a page stays light:
 * only what is looked at is sent). Without `more`, every tip is shown.
 */
export function VideoTipList({ tips, accent, videoLabel, more, shown = 5 }: { tips: VideoTip[]; accent?: string; videoLabel: string; more?: { href: string; label: string }; shown?: number }) {
  const cut = more ? shown : tips.length;
  const rest = tips.length - cut;
  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {tips.slice(0, cut).map((t) => (
          <VideoTipCard key={t.id} tip={t} accent={accent} videoLabel={videoLabel} />
        ))}
      </ul>
      {more && rest > 0 && (
        <Link href={more.href} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
          {more.label.replace("{n}", String(rest))}
        </Link>
      )}
    </div>
  );
}
