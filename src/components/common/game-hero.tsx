import type { ReactNode } from "react";
import { HeroBackdrop } from "@/components/common/hero-backdrop";

/**
 * The top of every game home, one template for the 9 games (UI/UX plan, lot 3, Martin 14/12):
 * the game's glow, a title of the same size everywhere, an optional line under it, then the search or the main buttons.
 */
export function GameHero({ game, title, lead, children }: { game: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative isolate pt-6 text-center sm:pt-10">
      <HeroBackdrop game={game} />
      <h1 className="hero-title text-4xl font-extrabold tracking-tight sm:text-[52px]">{title}</h1>
      {lead && <div className="mx-auto mt-3 max-w-2xl text-muted-foreground">{lead}</div>}
      {children && <div className="mt-6">{children}</div>}
    </section>
  );
}
