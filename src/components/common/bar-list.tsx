import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BarItem = { key: string; icon?: ReactNode; name: ReactNode; sub?: string; /** 0 to 100 */ value: number; display: string };

/**
 * A "name + percentage" list as horizontal bars (lot D): icon, name with the count under it, a bar (teal when good, coral when bad),
 * the percentage in mono on the right. `tone` picks the colour; `min`/`max` set the scale of the bar (default 30 to 70 %).
 */
export function BarList({ items, tone, min = 30, max = 70, className }: { items: BarItem[]; tone: "good" | "bad"; min?: number; max?: number; className?: string }) {
  return (
    <ul className={cn("space-y-3", className)}>
      {items.map((i) => {
        const w = Math.max(4, Math.min(100, ((i.value - min) / (max - min)) * 100));
        return (
          <li key={i.key} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[auto_minmax(0,9rem)_minmax(0,1fr)_auto]">
            <span className="row-span-2 sm:row-span-1">{i.icon}</span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{i.name}</span>
              {i.sub && <span className="block text-xs text-muted-foreground">{i.sub}</span>}
            </span>
            <span aria-hidden className="col-start-2 h-2 rounded-full bg-muted sm:col-start-auto">
              <span className={cn("block h-full rounded-full", tone === "good" ? "bg-teal" : "bg-danger")} style={{ width: `${w}%` }} />
            </span>
            <span className={cn("col-start-2 font-mono text-base font-bold tabular-nums sm:col-start-auto", tone === "good" ? "text-teal-text" : "text-danger")}>{i.display}</span>
          </li>
        );
      })}
    </ul>
  );
}
