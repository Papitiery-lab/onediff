import type { ReactNode } from "react";

/**
 * In place of a lone grey sentence: the small "1" of the logo, the sentence, and an action when there is one
 * (mockup « Gabarit commun à toutes les pages »).
 */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/1diff-un-nuit.svg" alt="" width={48} height={60} className="h-[60px] w-auto" />
      <p className="max-w-md text-muted-foreground">{children}</p>
      {action}
    </div>
  );
}
