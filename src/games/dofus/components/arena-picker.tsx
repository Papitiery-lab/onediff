"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { ARENAS, type Arena } from "../poutch/arenas";
import { iso, TRAINING, type Cell } from "../poutch/grid";

const W = 8;
const tile = (c: Cell) => { const p = iso(c, W); return `M${p.x} ${p.y + W / 4}l${W / 2} ${-W / 4}l${W / 2} ${W / 4}l${-W / 2} ${W / 4}z`; };
const parse = (k: string): Cell => { const [x, y] = k.split(",").map(Number); return { x, y }; };

/** A map seen from above: its floor, its obstacles, and where each side starts. */
export function ArenaPlan({ arena, className }: { arena: Arena | null; className?: string }) {
  const { cells, wide, tall } = arena?.field ?? TRAINING;
  return (
    <svg viewBox={`-1 -1 ${(wide * W) / 2 + 2} ${((tall + 1) * W) / 4 + 2}`} className={className} aria-hidden>
      <path d={cells.map(tile).join("")} fill="currentColor" opacity={0.38} />
      {arena && (
        <>
          <path d={[...arena.walls].map(parse).map(tile).join("")} fill="currentColor" />
          {([[arena.me, "#22c55e"], [arena.dummy, "#ef4444"]] as const).map(([c, color]) => { const p = iso(c, W); return <circle key={color} cx={p.x + W / 2} cy={p.y + W / 4} r={4} fill={color} />; })}
        </>
      )}
    </svg>
  );
}

/** The Kolizeum arenas to choose from, each recognised by its plan. `null` is the training field. With a `size` of team, the arenas played at that size come first. */
export function ArenaPicker({ value, size, onChange }: { value: number | null; size?: number; onChange: (id: number | null) => void }) {
  const t = useTranslations("Dofus");
  const fits = (a: Arena | null) => !a || size === undefined || a.team === size > 1;
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-2">
      <div role="radiogroup" aria-label={t("poutchMap")} className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {[null, ...ARENAS.filter(fits), ...ARENAS.filter((a) => !fits(a))].map((a) => {
          const on = value === (a?.id ?? null);
          return (
            <button key={a?.id ?? 0} type="button" role="radio" aria-checked={on} onClick={() => onChange(a?.id ?? null)} className={cn("flex flex-col items-center justify-between gap-1 rounded-lg border p-1.5 text-xs", on ? "border-info bg-info/15 font-semibold ring-1 ring-info" : "border-border bg-background hover:border-info/50")}>
              <ArenaPlan arena={a} className={cn("h-16 w-full", !on && !fits(a) && "opacity-45")} />
              <span className="leading-tight">{a ? t("poutchArena", { n: a.name }) : t("poutchTraining")}</span>
              <span className="text-muted-foreground">{a ? t(a.team ? "poutchArenaTeam" : "poutchArenaDuel") : t("poutchArenaFree")}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t("poutchMapNote")}</p>
    </div>
  );
}
