"use client";

import { useEffect, useState } from "react";
import { TeamPlanCard } from "@/games/aoe4/components/team-plan-card";
import type { PlanView } from "@/games/aoe4/tools/plan-view";
import { teamPlanHref, type LiveView } from "./live";

/**
 * Game plan for the game on screen: both teams filled in from aoe4world, the viewer's player
 * highlighted. Loads once per game (the plan only changes with the civs).
 */
export function LivePlan({ view, lang }: { view: LiveView; lang: "fr" | "en" }) {
  const href = teamPlanHref(view);
  const [plan, setPlan] = useState<{ href: string; view: PlanView } | null>(null);

  useEffect(() => {
    if (!href) return;
    let stop = false;
    fetch(`/api/aoe4/plan?${href.split("?")[1]}&lang=${lang}`)
      .then((r) => (r.ok ? (r.json() as Promise<PlanView>) : null))
      .then((v) => !stop && v && setPlan({ href, view: v }))
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [href, lang]);

  if (!href || plan?.href !== href) return null;
  const me = view.allies.findIndex((p) => p.profileId === view.viewer);
  return <TeamPlanCard view={plan.view} me={me >= 0 ? me : undefined} compact />;
}
