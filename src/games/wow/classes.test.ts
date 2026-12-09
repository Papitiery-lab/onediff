import { describe, expect, it } from "vitest";
import { CLASSES, CLASS_SPECS, classFromSlug, classSlug, buildHref } from "./classes";
import { SPEC_ICON_FILES } from "./spec-icons";

describe("classes", () => {
  it("has 13 classes and every known spec icon belongs to one", () => {
    expect(CLASSES).toHaveLength(13);
    for (const k of Object.keys(SPEC_ICON_FILES)) {
      const [c, s] = k.split("|");
      expect(CLASS_SPECS[c]).toContain(s);
    }
  });
  it("round-trips slugs and builds links", () => {
    expect(classSlug("Death Knight")).toBe("death-knight");
    expect(classFromSlug("death-knight")).toBe("Death Knight");
    expect(classFromSlug("nope")).toBeNull();
    expect(buildHref("Hunter", "Beast Mastery")).toBe("/wow/mythique-plus/builds?classe=Hunter&spec=Beast+Mastery");
  });
});
