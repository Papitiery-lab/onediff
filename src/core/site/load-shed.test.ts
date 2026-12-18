import { describe, expect, it } from "vitest";
import { busyResponse, shouldShed } from "./load-shed";

describe("load shedding", () => {
  it("never refuses the API", () => {
    expect(shouldShed("/api/aoe4/warm")).toBe(false);
  });
  it("lets pages through while memory is fine", () => {
    expect(shouldShed("/aoe4")).toBe(false);
  });
  it("answers 503 with Retry-After", () => {
    const r = busyResponse();
    expect(r.status).toBe(503);
    expect(r.headers.get("Retry-After")).toBe("10");
  });
});
