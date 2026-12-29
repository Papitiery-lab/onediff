"use client";

import { useState } from "react";
import type { Build } from "../model";
import type { Fighter, Setup } from "../poutch/setup";
import { DuelUi } from "./duel-ui";
import { PoutchUi } from "./poutch-ui";

/** The training page: the Poutch, or a Kolizeum fight once one is started. Leaving the fight brings the same character back to the Poutch. */
export function FightUi() {
  const [fight, setFight] = useState<{ n: number; setup: Setup; pasted: Build | null } | null>(null);
  const [back, setBack] = useState<Fighter | null>(null);
  if (!fight) return <PoutchUi start={back} onFight={(setup, pasted) => setFight({ n: 1, setup, pasted })} />;
  return <DuelUi key={fight.n} setup={fight.setup} pasted={fight.pasted} onFight={(setup, trial = fight.pasted) => setFight({ n: fight.n + 1, setup, pasted: trial })} onPoutch={() => { setBack(fight.pasted && fight.setup.seats[0].buildId === fight.pasted.id ? null : fight.setup.seats[0]); setFight(null); }} />;
}
