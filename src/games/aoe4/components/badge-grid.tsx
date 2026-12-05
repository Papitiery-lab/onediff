import { Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type GridBadge = { key: string; name: string; rule: string; earned: boolean; detail: string; progress: number };

/** Badges that come and go: earned ones first, the others with how to get them and a progress bar. */
export function BadgeGrid({ badges, icons }: { badges: GridBadge[]; icons: Record<string, LucideIcon> }) {
  const sorted = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress);
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {sorted.map((b) => {
        const Icon = icons[b.key] ?? Sparkles;
        return (
          <li key={b.key} className={`flex gap-3 rounded-xl border p-3 ${b.earned ? "border-brand/50 bg-card" : "bg-card/60"}`}>
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-lg border-2 ${b.earned ? "border-brand bg-brand text-on-brand" : "border-dashed border-muted-foreground/50 text-muted-foreground"}`}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className={`font-medium ${b.earned ? "" : "text-muted-foreground"}`}>{b.name}</p>
              <p className="text-xs text-muted-foreground">{b.earned ? b.detail : b.rule}</p>
              {!b.earned && (
                <div
                  className="h-1.5 w-full overflow-hidden bg-muted"
                  role="progressbar"
                  aria-valuenow={Math.round(b.progress * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={b.detail}
                >
                  <div className="h-full bg-brand" style={{ width: `${Math.round(b.progress * 100)}%` }} />
                </div>
              )}
              {!b.earned && <p className="text-xs text-muted-foreground">{b.detail}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
