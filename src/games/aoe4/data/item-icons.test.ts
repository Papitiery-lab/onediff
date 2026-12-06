import { describe, expect, it } from "vitest";
import { pbgidItems, stepPicture } from "./item-icons";
import { buildSteps } from "../analysis/game";
import type { SummaryPlayer } from "../aoe4world/types";

const D = "https://data.aoe4world.com/images";
// Trimmed from data.aoe4world all-optimized files (units, buildings, technologies, upgrades).
const index = pbgidItems({
  upgrades: [{ id: "elite-mohe-tribesman", icon: `${D}/upgrades/elite-mohe-tribesman-4.png`, variations: [{ pbgid: 9004123 }] }],
  technologies: [
    { id: "royal-bloodlines", icon: `${D}/technologies/royal-bloodlines-3.png`, variations: [{ pbgid: 2035317 }] },
    { id: "teutonic-order", icon: `${D}/technologies/teutonic-order-3.png`, variations: [{ pbgid: 5000211 }] },
  ],
  units: [{ id: "hobelar", icon: `${D}/units/hobelar-2.png`, variations: [{ pbgid: 5000087, icon: `${D}/units/hobelar-2.png` }, { pbgid: 5000089, icon: `${D}/units/hobelar-4.png` }] }],
  buildings: [],
});

const item = (icon: string, pbgid: number, type: string, at = 60) => ({ id: icon, icon, pbgid, type, finished: [at], constructed: [], destroyed: [] });
const player = (civilization: string, ...buildOrder: ReturnType<typeof item>[]) =>
  ({ civilization, buildOrder }) as unknown as SummaryPlayer;

describe("stepPicture", () => {
  it("finds the picture of upgrades, new civ items and Templar commanderies through the game id (pbgid)", () => {
    const steps = buildSteps(
      player(
        "jin_dynasty",
        item("icons/races/jin/upgrades/elite_horse_archer", 9004123, "Upgrade", 10),
      ),
    ).concat(
      buildSteps(player("french", item("icons/races/french/upgrades/bloodlines", 2035317, "Upgrade", 20))),
      buildSteps(player("knights_templar", item("icons/races/templar/commanderieflags/civ_icon_medium_teutonic_knights", 5000211, "Unknown", 30))),
      buildSteps(player("house_of_lancaster", item("icons/races/lancaster/units/hobelar_age4", 5000089, "Unit", 40))),
    );
    const civs = ["jin_dynasty", "french", "knights_templar", "house_of_lancaster"];
    const pics = steps.map((s, i) => stepPicture(index, new Map(), s, civs[i]));
    expect(pics.map((p) => p.img)).toEqual([
      `${D}/upgrades/elite-mohe-tribesman-4.png`,
      `${D}/technologies/royal-bloodlines-3.png`,
      `${D}/technologies/teutonic-order-3.png`,
      `${D}/units/hobelar-4.png`,
    ]);
    // Names the dictionary did not know come from the same entry, in French.
    expect(pics[1].label).toBe("Lignées royales");
    expect(pics[2].label).not.toMatch(/civ icon/i);
  });

  it("keeps the dictionary picture and name when the game id is unknown", () => {
    const icons = new Map([["batiments:house", `${D}/buildings/house-1.png`]]);
    const [s] = buildSteps(player("english", item("icons/races/common/buildings/house", 1, "Building")));
    expect(stepPicture(index, icons, s, "english")).toEqual({ img: `${D}/buildings/house-1.png`, label: s.label });
  });
});
