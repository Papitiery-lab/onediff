import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Only for the large-scale audit (extract.audit.ts): kept out of the normal test run.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  test: { include: ["scripts/aoe4-audit/*.audit.ts"], root: fileURLToPath(new URL("../..", import.meta.url)) },
});
