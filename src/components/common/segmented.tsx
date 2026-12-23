import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Switch between two or three exclusive views (Ladder | Pro players, PvE | PvP…): a framed control, the active segment lit with a game-coloured underline. */
export function Segmented({ label, items, current }: { label: string; items: { id: string; href: string; label: string; title?: string }[]; current: string }) {
  return (
    <nav aria-label={label} className="inline-flex rounded-xl border border-border bg-card/60 p-1">
      {items.map((i) => (
        <Link
          key={i.id}
          href={i.href}
          title={i.title}
          aria-current={current === i.id ? "page" : undefined}
          className={cn("inline-flex min-h-10 items-center rounded-lg px-4 text-sm transition-colors", current === i.id ? "bg-background font-semibold shadow-[inset_0_-2px_0_var(--band-accent,var(--brand))]" : "text-muted-foreground hover:text-foreground")}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
