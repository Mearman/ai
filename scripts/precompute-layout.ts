// Searches for the layout of the concept graph and prints it as the data module the page ships.
// Usage: node scripts/precompute-layout.ts > src/data/precomputed-layout.ts
import { buildGraph } from "../src/graph/index.ts";
import { searchLayout } from "../src/layout/search/index.ts";

const found = searchLayout(buildGraph());
process.stdout.write(
  `/** The layout search result for the concept graph, keyed by \`sig\`, the concept ids and edges it was computed for. */\nexport const precomputedLayout = ${JSON.stringify(found, null, 2)};\n`,
);
