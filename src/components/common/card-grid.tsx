import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { NewTag } from "./new-tag";
import { taggable } from "@/core/site/is-new";

export type CardGridItem = { href: string; title: string; text: string; icon: LucideIcon; tone: string; since?: string };

/**
 * The landing page template of a tab (Tools, Learn…): a grid of cards with an icon, a title and one line.
 * `featured` is the index of the single card that gets the stacked shadow.
 */
export function CardGrid({ items, featured = 0 }: { items: CardGridItem[]; featured?: number }) {
  const fresh = taggable(items);
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item, i) => {
        const { href, title, text, icon: Icon, tone } = item;
        return (
        <li key={href}>
          <Link
            href={href}
            className={cn(
              "group block h-full rounded-xl border border-border bg-gradient-to-b from-muted/50 to-card p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-info motion-reduce:hover:translate-y-0",
              i === featured && "shadow-stack mr-2.5 mb-2.5",
            )}
          >
            <div className="flex items-center gap-3">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
                <Icon className="size-5" aria-hidden />
              </span>
              <h2 className="flex-1 text-lg font-semibold">
                {title}
                {fresh.has(item) && <NewTag since={item.since} mode="card" />}
              </h2>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-info-text" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </Link>
        </li>
        );
      })}
    </ul>
  );
}
