import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import classes from "../../data/classes.json";
import { HEROES } from "./classes";
import { HeroFigure } from "./hero-figure";

const draw = (cls: string, sex: "m" | "f", icons = {}) => renderToStaticMarkup(<HeroFigure cls={cls} sex={sex} icons={icons} label="x" />);
const item = (ic: number) => `https://api.dofusdu.de/dofus3/v1/img/item/${ic}-128.png`;

describe("class drawings", () => {
  it("has its own drawing for every class, different for him and for her", () => {
    for (const { s } of classes) {
      expect(HEROES[s], s).toBeDefined();
      expect(draw(s, "m")).not.toBe(draw(s, "f"));
    }
  });
  it("wears the hat, the shield and the pet, and a cape in the item's colours", () => {
    const html = draw("iop", "m", { hat: item(1), shield: item(2), pet: item(3), cloak: item(16298) });
    for (const ic of [1, 2, 3]) expect(html).toContain(item(ic));
    expect(html).not.toContain(item(16298));
    expect(html).toContain("#689492");
  });
});
