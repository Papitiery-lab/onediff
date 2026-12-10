import { describe, expect, it } from "vitest";
import { donateUrl } from "./donate";

describe("donateUrl", () => {
  it("accepts https links only", () => {
    expect(donateUrl("https://ko-fi.com/onediff")).toBe("https://ko-fi.com/onediff");
    expect(donateUrl("http://ko-fi.com/x")).toBeNull();
    expect(donateUrl("javascript:alert(1)")).toBeNull();
    expect(donateUrl("")).toBeNull();
    expect(donateUrl(undefined)).toBeNull();
  });
});
