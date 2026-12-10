/* Records the original page's render as the golden fixture.
   Usage: node scripts/capture-golden.ts <page-url> <out.json> */
import { writeFileSync } from "node:fs";
import { FIXTURE_INDENT } from "./lib/browser.ts";
import { capture } from "./lib/capture.ts";

const [url, out] = process.argv.slice(2);
if (url === undefined || out === undefined) throw new Error("usage: capture-golden.ts <url> <out.json>");
const result = await capture(url);
writeFileSync(out, `${JSON.stringify(result, null, FIXTURE_INDENT)}\n`);
console.log(`nodes ${String(result.light.deps.nodes.length)}, edges ${String(result.light.deps.edges.length)}, timeline edges ${String(result.light.time.timelineEdges.length)}`);
