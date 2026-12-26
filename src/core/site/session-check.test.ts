import { beforeEach, describe, expect, it, vi } from "vitest";

const query = vi.fn();
vi.mock("@neondatabase/serverless", () => ({ neon: () => ({ query }) }));

import { resetSessionCheck, sessionIsValid } from "./session-check";

describe("sessionIsValid", () => {
  beforeEach(() => {
    resetSessionCheck();
    query.mockReset();
    vi.stubEnv("DATABASE_URL", "postgres://test");
  });

  it("accepts a cookie that matches a live session, and asks the database once", async () => {
    query.mockResolvedValue([{ "?column?": 1 }]);
    expect(await sessionIsValid("real")).toBe(true);
    expect(await sessionIsValid("real")).toBe(true);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][1][0]).not.toBe("real");
  });

  it("refuses a made-up cookie", async () => {
    query.mockResolvedValue([]);
    expect(await sessionIsValid("faux")).toBe(false);
  });

  it("lets a visitor through when the lookup fails, and without a database", async () => {
    query.mockRejectedValue(new Error("network"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sessionIsValid("any")).toBe(true);
    log.mockRestore();
    vi.stubEnv("DATABASE_URL", "");
    expect(await sessionIsValid("any")).toBe(true);
  });
});
