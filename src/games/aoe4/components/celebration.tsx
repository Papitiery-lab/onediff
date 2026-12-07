"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { X } from "lucide-react";
import { MasteryBadge } from "./mastery-badge";
import { BadgeEmblem } from "./badge-emblem";
import { useTranslations } from "next-intl";

gsap.registerPlugin(useGSAP);

export type CelebrationItem = {
  kind: "gained" | "lost" | "start";
  label: string;
  tier: string | null;
  /** Emblem of a badge other than a mastery (its glyph), shown in place of the medal. */
  glyph?: string | null;
  /** What the badge is and why it came (Martin, 06/12: « Progrès » alone said nothing). */
  detail?: string;
};

/**
 * What changed since the last visit: new steps pop in with a small bounce, badges to win back come
 * in quietly. Motion is skipped for people who ask for less of it.
 */
export function Celebration({ items }: { items: CelebrationItem[] }) {
  const tx = useTranslations("Aoe4Celebration");
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(true);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tl = gsap.timeline();
      tl.from("[data-pop]", { scale: 0.4, rotate: -12, opacity: 0, duration: 0.5, ease: "back.out(2.2)", stagger: 0.12 });
      tl.from("[data-line]", { y: 8, opacity: 0, duration: 0.25, stagger: 0.08 }, "<0.1");
      tl.to("[data-spark]", { scale: 1.6, opacity: 0, duration: 0.7, ease: "power2.out", stagger: 0.12 }, "<");
    },
    { scope: root },
  );
  if (!open) return null;
  const gained = items.filter((i) => i.kind === "gained");
  const lost = items.filter((i) => i.kind === "lost");
  const start = items.find((i) => i.kind === "start");
  return (
    <section ref={root} aria-live="polite" className="relative rounded-xl border border-border bg-card p-4">
      <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-2 p-1 text-muted-foreground hover:text-foreground" aria-label={tx("close")}>
        <X className="size-4" />
      </button>
      {start && (
        <p data-line className="pr-6 font-medium">
          {tx("yourCollectionStartsWith")}{" "}{start.label}{tx("theNextTiersWillBe")}</p>
      )}
      {gained.length > 0 && (
        <>
          <p data-line className="mb-3 pr-6 font-pixel text-sm uppercase">
            {gained.length > 1 ? `${gained.length} nouveaux badges` : "Nouveau badge"}
          </p>
          <ul className="flex flex-wrap gap-4">
            {gained.map((g) => (
              <li key={g.label} className="flex items-center gap-2">
                <span data-pop className="relative inline-flex">
                  <span data-spark aria-hidden className="absolute inset-0 rounded-full bg-brand/40" />
                  {g.glyph ? (
                    <BadgeEmblem glyph={g.glyph} tier={g.tier} earned size={32} />
                  ) : g.tier ? (
                    <MasteryBadge tier={g.tier} size={32} />
                  ) : (
                    <span className="relative flex size-8 items-center justify-center rounded-full bg-brand text-on-brand">★</span>
                  )}
                </span>
                <span data-line className="min-w-0">
                  <span className="block font-medium">{g.label}</span>
                  {g.detail && <span className="block text-xs text-muted-foreground">{g.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {lost.length > 0 && (
        <p data-line className="mt-3 text-sm text-muted-foreground">
          {tx("toWinBack")}{" "}{lost.map((l) => l.label).join(", ")}{tx("theyComeBackAsSoon")}</p>
      )}
    </section>
  );
}
