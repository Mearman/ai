/* Searches for the layout of the concept graph and prints it as the data module the page ships.
   Usage: node scripts/precompute-layout.ts > src/data/precomputed-layout.ts */
import { buildGraph } from "../src/graph/graph.ts";
import { searchLayout } from "../src/layout/search/search.ts";
import { formatStoredLayout } from "./lib/format-stored-layout.ts";

process.stdout.write(formatStoredLayout(searchLayout(buildGraph())));
