import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

type Ask = { method: string; url: string; mode: string; destination: string };
/** Runs public/sw.js as the browser does and tells whether it answers a request itself. */
function answers(path: string, destination: string): boolean {
  const on: Record<string, (e: unknown) => void> = {};
  const self = { addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; }, location: { origin: "https://onediff.app" } };
  const cache = { match: async () => ({}), put: () => {} };
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self, URL, caches: { open: async () => cache }, fetch: async () => ({ ok: true, clone: () => ({}) }) });
  let taken = false;
  const request: Ask = { method: "GET", url: `https://onediff.app${path}`, mode: "same-origin", destination };
  on.fetch({ request, respondWith: () => { taken = true; } });
  return taken;
}

describe("the service worker", () => {
  it("never keeps the start file of a web worker, whose name stays the same from one build to the next", () => {
    expect(answers("/_next/static/chunks/turbopack-worker-1hrsqshz0gfey.js", "worker")).toBe(false);
    expect(answers("/_next/static/chunks/turbopack-worker-1hrsqshz0gfey.js", "")).toBe(false);
  });
  it("keeps the other build files, and leaves the data alone", () => {
    expect(answers("/_next/static/chunks/0abc.js", "script")).toBe(true);
    expect(answers("/api/dofus/builds", "")).toBe(false);
  });
});
