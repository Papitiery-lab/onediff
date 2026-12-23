import type { ReactNode } from "react";

/**
 * A long list: the first items, then the rest folded under a "see more" line. The folded items are rendered in the page
 * (details/summary, no loading on click), so they stay readable by search engines and without JavaScript (audit 23/12).
 */
export function FoldedList({
  items,
  first,
  more,
  className,
  as: Tag = "ul",
}: {
  items: ReactNode[];
  first: number;
  /** Text of the fold line, already translated (with the number of folded items). */
  more: (n: number) => string;
  className?: string;
  as?: "ul" | "tbody";
}) {
  const head = items.slice(0, first);
  const tail = items.slice(first);
  if (Tag === "tbody") return <>{items}</>;
  return (
    <>
      <ul className={className}>{head}</ul>
      {tail.length > 0 && (
        <details data-more className="mt-2">
          <summary className="inline-flex min-h-10 cursor-pointer items-center rounded-lg px-1 text-sm font-medium text-brand-text hover:underline">{more(tail.length)}</summary>
          <ul className={`${className ?? ""} mt-2`}>{tail}</ul>
        </details>
      )}
    </>
  );
}

/** Split a list into the first `first` items and the rest (no item is lost). */
export function splitFolded<T>(list: T[], first: number): [T[], T[]] {
  return [list.slice(0, first), list.slice(first)];
}
