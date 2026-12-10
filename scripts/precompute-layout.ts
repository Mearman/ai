// Searches for the layout of the concept graph and prints it as the data module the page ships.
// Usage: node scripts/precompute-layout.ts [--check] [> src/data/precomputed-layout.ts]
// With --check nothing is printed: the search runs and the exit code says whether it reproduces the stored layout.
import { isDeepStrictEqual } from "node:util";
import { buildGraph } from "../src/graph/index.ts";
import { searchLayout } from "../src/layout/search/index.ts";
import { storedLayout } from "../src/layout/index.ts";

const found = searchLayout(buildGraph());

if (process.argv.includes("--check")) {
  if (!isDeepStrictEqual(found, storedLayout)) {
    console.error("the search does not reproduce the stored layout: run `pnpm precompute-layout` and commit the result");
    process.exit(1);
  }
  console.error("the search reproduces the stored layout");
} else {
  process.stdout.write(
    `/** The layout search result for the concept graph, keyed by \`sig\`, the concept ids and edges it was computed for. */\nexport const precomputedLayout = ${JSON.stringify(found, null, 2)};\n`,
  );
}
