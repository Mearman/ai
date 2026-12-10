import type { StoredLayout } from "../../src/layout/types.ts";

/** Matches a two-number array that `JSON.stringify` spread over four lines. */
const SPREAD_PAIR = /\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]/g;

/** The data module the page ships for a layout search result, with each lane and port pair on one line. */
export function formatStoredLayout(found: StoredLayout): string {
  const json = JSON.stringify(found, null, 2).replace(SPREAD_PAIR, "[$1, $2]");

  return `/** The layout search result for the concept graph, keyed by \`sig\`, the concept ids and edges it was computed for. */\nexport const precomputedLayout = ${json};\n`;
}
