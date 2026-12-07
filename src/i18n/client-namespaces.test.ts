import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [p] : [];
  });
}

describe("client components and their messages", () => {
  it("every namespace read by a client component is sent to the browser (else the page shows the raw key, e.g. « Predictions.signIn »)", () => {
    const layout = readFileSync(join(SRC, "app/[locale]/layout.tsx"), "utf8");
    const list = /const CLIENT_NAMESPACES = \[([^\]]*)\]/.exec(layout)?.[1] ?? "";
    const sent = new Set([...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
    const missing: string[] = [];
    for (const f of files(SRC)) {
      const text = readFileSync(f, "utf8");
      if (!/^\s*["']use client["']/.test(text)) continue;
      for (const m of text.matchAll(/useTranslations\("([A-Za-z0-9_]+)/g)) {
        if (!sent.has(m[1])) missing.push(`${f.replace(SRC, "src")} → ${m[1]}`);
      }
    }
    // A page can also wrap a client component in its own provider (the Pokémon arena does): those are listed here.
    const own = new Set(["PokemonArena", "Tft"]);
    expect(missing.filter((x) => !own.has(x.split("→ ")[1]))).toEqual([]);
  });
});
