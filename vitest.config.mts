import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Deterministic, non-UTC timezone so civil-date shift bugs surface in tests.
process.env.TZ = "America/Sao_Paulo";

const rootDir = path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, "/");

// Windows drive letters are case-insensitive, but Node/Vite compare module URLs as strings. When the CLI
// is launched from a lowercase cwd (`c:\...`, common in VS Code terminals), the worker loads `vitest` from
// file:///c:/... while test files resolve it as file:///C:/..., creating two copies of `vitest` whose
// runner state differs ("Vitest failed to find the current suite"). Point test imports of `vitest` at the
// same copy the CLI itself was loaded from (argv[1] keeps the launch casing).
function launchedVitestEntry() {
  const cli = process.argv[1];
  if (!cli || !/[\\/]vitest[\\/]vitest\.m?js$/.test(cli)) return undefined;
  const entry = path.join(path.dirname(cli), "dist", "index.js");
  return fs.existsSync(entry) ? entry : undefined;
}
const vitestEntry = launchedVitestEntry();

export default defineConfig({
  resolve: {
    alias: [
      // Regex (not a bare "@" key) so scoped packages like "@vitest/*" are not rewritten.
      { find: /^@\//, replacement: `${rootDir}/` },
      ...(vitestEntry ? [{ find: /^vitest$/, replacement: vitestEntry }] : []),
    ],
  },
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts"],
      exclude: ["lib/**/*.test.ts"],
    },
  },
});
