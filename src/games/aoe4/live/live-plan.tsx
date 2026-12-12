"use client";

import { useEffect, useState } from "react";
import { TeamPlanCard } from "@/games/aoe4/components/team-plan-card";
import type { PlanView } from "@/games/aoe4/tools/plan-view";
import { teamPlanHref, type LiveView } from "./live";

/**
 * The game plan of the game on screen, loaded once per game (it only changes with the civs).
 * Null while loading or when the game has no plan (not a mirror team size, several enemy teams…).
 */
export function usePlan(view: LiveView | null, lang: "fr" | "en"): PlanView | null {
  const href = view ? teamPlanHref(view) : null;
  const mine = view ? meIndex(view) : undefined;
  const [plan, setPlan] = useState<{ href: string; view: PlanView } | null>(null);

  useEffect(() => {
    if (!href) return;
    let stop = false;
    fetch(`/api/aoe4/plan?${href.split("?")[1]}&lang=${lang}${mine !== undefined ? `&me=${mine}` : ""}`)
      .then((r) => (r.ok ? (r.json() as Promise<PlanView>) : null))
      .then((v) => !stop && v && setPlan({ href, view: v }))
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [href, lang, mine]);

  return href && plan?.href === href ? plan.view : null;
}

/** Index of the viewer in their team, or undefined. */
export const meIndex = (view: LiveView) => {
  const me = view.allies.findIndex((p) => p.profileId === view.viewer);
  return me >= 0 ? me : undefined;
};

/** Game plan card for the game on screen: both teams filled in from aoe4world, the viewer's player highlighted. */
export function LivePlan({ view, lang, plan }: { view: LiveView; lang: "fr" | "en"; plan?: PlanView | null }) {
  const own = usePlan(plan === undefined ? view : null, lang);
  const shown = plan === undefined ? own : plan;
  if (!shown) return null;
  return <TeamPlanCard view={shown} me={meIndex(view)} compact />;
}
