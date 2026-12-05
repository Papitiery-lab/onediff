import { io } from "next/cache";
import { Baby, Coffee, Moon, Swords, Zap } from "lucide-react";
import { loadStartTimes } from "@/games/aoe4/gamification/load";
import { rhythmBadges } from "@/games/aoe4/gamification/rhythm";
import { BadgeGrid } from "./badge-grid";

const ICONS = { no_life: Zap, casual: Coffee, daddy: Baby, night_owl: Moon, weekend_warrior: Swords };

/** Rhythm badges: when and how much the player plays, on the last weeks. */
export async function RhythmBadges({ profileIds }: { profileIds: number[] }) {
  const { times } = await loadStartTimes(profileIds);
  // The badges depend on the current time: read it at request time, not while prerendering.
  await io();
  const badges = rhythmBadges(times, new Date());
  const earned = badges.filter((b) => b.earned).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {earned > 0 ? `${earned} badge${earned > 1 ? "s" : ""} de rythme en ce moment. ` : ""}
        Ils suivent quand et combien tu joues sur les dernières semaines, à l&apos;heure de Paris.
      </p>
      <BadgeGrid badges={badges} icons={ICONS} />
    </div>
  );
}
