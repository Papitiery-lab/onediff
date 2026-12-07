import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [p] : [];
  });
}

const resolveImport = (from: string, spec: string): string | null => {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? join(dirname(from), spec) : null;
  if (!base) return null;
  return [`${base}.tsx`, `${base}.ts`, join(base, "index.tsx"), join(base, "index.ts")].find((c) => existsSync(c)) ?? null;
};

describe("client components and their messages", () => {
  it("every namespace read by a client component (or a component it imports) is sent to the browser, else the page shows the raw key", () => {
    const layout = readFileSync(join(SRC, "app/[locale]/layout.tsx"), "utf8");
    const list = /const CLIENT_NAMESPACES = \[([^\]]*)\]/.exec(layout)?.[1] ?? "";
    const sent = new Set([...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
    const all = files(SRC);
    const text = new Map(all.map((f) => [f, readFileSync(f, "utf8")]));
    const isClient = (f: string) => /^\s*["']use client["']/.test(text.get(f) ?? "");
    const missing = new Set<string>();
    const seen = new Set<string>();
    // A page can also wrap a client component in its own provider (the Pokémon arena and the TFT pages do): listed here.
    const own = new Set(["PokemonArena", "Tft"]);
    const visit = (f: string) => {
      if (seen.has(f)) return;
      seen.add(f);
      const src = text.get(f) ?? "";
      for (const m of src.matchAll(/useTranslations\("([A-Za-z0-9_]+)/g)) {
        if (!sent.has(m[1]) && !own.has(m[1])) missing.add(`${f.replace(SRC, "src")} → ${m[1]}`);
      }
      for (const m of src.matchAll(/from "([^"]+)"/g)) {
        const r = resolveImport(f, m[1]);
        if (r && text.has(r) && !isClient(r)) visit(r);
        else if (r && text.has(r)) visit(r);
      }
    };
    for (const f of all) if (isClient(f)) visit(f);
    expect([...missing]).toEqual([]);
  });
});
