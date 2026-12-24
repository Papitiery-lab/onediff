"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { Check, Pencil, Plus } from "lucide-react";
import { saveWeeklySlot } from "@/app/[locale]/aoe4/progression/actions";

type Choice = { key: string; title: string; group: string };

/**
 * One of the 3 weekly goal cards (Martin, 15/12): a click on the card opens the list of goals, and the choice is
 * saved at once. The card can stay empty. `children` is the goal card, or nothing for an empty card.
 */
export function GoalSlot({
  index,
  current,
  choices,
  groups,
  labels,
  row = false,
  children,
}: {
  index: number;
  current: string;
  choices: Choice[];
  groups: { key: string; label: string }[];
  labels: { choose: string; change: string; auto: string; autoHelp: string; none: string; saving: string };
  /** In a list: the goal keeps its own click (it opens its detail), and one aligned button changes it. */
  row?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const choose = (value: string) => {
    setOpen(false);
    if (value === current) return;
    start(async () => {
      await saveWeeklySlot(index, value);
      router.refresh();
    });
  };

  const item = (value: string, title: string, help?: string) => (
    <li key={value}>
      <button
        type="button"
        role="menuitemradio"
        aria-checked={value === current}
        onClick={() => choose(value)}
        className="flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
      >
        <Check className={`mt-0.5 size-4 shrink-0 ${value === current ? "text-brand-text" : "invisible"}`} aria-hidden />
        <span className="min-w-0">
          <span className="block">{title}</span>
          {help && <span className="block text-xs text-muted-foreground">{help}</span>}
        </span>
      </button>
    </li>
  );

  return (
    <div ref={box} className={`relative ${pending ? "animate-pulse" : ""}`}>
      {children && row ? (
        <div className="flex items-start gap-1">
          {children}
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={labels.change}
            title={labels.change}
            onClick={() => setOpen((o) => !o)}
            className="mt-2.5 grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Pencil className="size-4" aria-hidden />
          </button>
        </div>
      ) : children ? (
        <div
          className="group h-full cursor-pointer [&>*:first-child]:h-full"
          onClick={(e) => {
            // The pro tip link inside the card keeps working.
            if (!(e.target as HTMLElement).closest("a")) setOpen((o) => !o);
          }}
        >
          {children}
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={labels.change}
            title={labels.change}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((o) => !o);
            }}
            className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full border bg-card text-muted-foreground shadow-sm transition-colors group-hover:border-brand/60 group-hover:text-foreground hover:bg-muted"
          >
            <Pencil className="size-3.5" aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex h-full min-h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-brand/60 hover:text-foreground"
        >
          <Plus className="size-5" aria-hidden />
          {pending ? labels.saving : labels.choose}
        </button>
      )}
      {open && (
        <div role="menu" className="absolute inset-x-0 top-full z-[var(--z-popover)] mt-1 max-h-[22rem] min-w-64 overflow-y-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg">
          <ul>
            {item("auto", labels.auto, labels.autoHelp)}
            {item("none", labels.none)}
          </ul>
          {groups.map((g) => {
            const items = choices.filter((c) => c.group === g.key);
            return items.length === 0 ? null : (
              <div key={g.key} className="mt-1 border-t pt-1">
                <p className="px-2.5 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">{g.label}</p>
                <ul>{items.map((c) => item(c.key, c.title))}</ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
