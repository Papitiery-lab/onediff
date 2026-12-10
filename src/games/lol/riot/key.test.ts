import { afterEach, expect, it } from "vitest";
import { riotKey } from "./client";

afterEach(() => delete process.env.RIOT_API_KEY);

it("keeps a single key when it was pasted several times", () => {
  process.env.RIOT_API_KEY = "RGAPI-aaaa-bbbb\nRGAPI-aaaa-bbbb\r\nRGAPI-aaaa-bbbb";
  expect(riotKey()).toBe("RGAPI-aaaa-bbbb");
});
it("strips quotes and spaces, and is null when empty", () => {
  process.env.RIOT_API_KEY = ' "RGAPI-1-2" ';
  expect(riotKey()).toBe("RGAPI-1-2");
  process.env.RIOT_API_KEY = "  ";
  expect(riotKey()).toBeNull();
});
