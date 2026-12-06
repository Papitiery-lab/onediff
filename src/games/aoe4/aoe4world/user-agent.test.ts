import { describe, expect, it } from "vitest";
import { AOE4WORLD_USER_AGENT } from "./user-agent";

describe("aoe4world User-Agent", () => {
  it("names 1DIFF, gives a contact, and avoids the words aoe4world blocks", () => {
    expect(AOE4WORLD_USER_AGENT).toMatch(/^1DIFF\//);
    expect(AOE4WORLD_USER_AGENT).toMatch(/contact: Discord Papitiery/);
    expect(AOE4WORLD_USER_AGENT.toLowerCase()).not.toMatch(/bot|spider/);
  });
});
