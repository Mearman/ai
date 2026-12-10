// Records the original page's render as the golden fixture.
// Usage: node scripts/capture-golden.mjs <page-url> <out.json>
import { writeFileSync } from "node:fs";
import { capture } from "./lib/capture.mjs";

const [url, out] = process.argv.slice(2);
if (url === undefined || out === undefined) throw new Error("usage: capture-golden.mjs <url> <out.json>");
const result = await capture(url);
writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`);
console.log(`nodes ${result.light.deps.nodes.length}, edges ${result.light.deps.edges.length}, timeline edges ${result.light.time.timelineEdges.length}`);
