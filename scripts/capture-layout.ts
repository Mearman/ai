/* Records what the original page computed for the layout, with this repository's stored layout in place of the one
   it shipped with. Usage: node scripts/capture-layout.ts <out.json> */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FIXTURE_INDENT } from "./lib/browser.ts";
import { captureLayout } from "./lib/capture-layout.ts";
import { originalPageWithStoredLayout } from "./lib/original-page.ts";

const out = process.argv[2];
if (out === undefined) throw new Error("usage: capture-layout.ts <out.json>");

const file = join(mkdtempSync(join(tmpdir(), "ai-original-")), "index.html");
writeFileSync(file, originalPageWithStoredLayout());
const captured = await captureLayout(`file://${file}`);
writeFileSync(out, `${JSON.stringify(captured, null, FIXTURE_INDENT)}\n`);
console.log(`nodes ${String(captured.nodes.length)}, edges ${String(captured.edges.length)}`);
