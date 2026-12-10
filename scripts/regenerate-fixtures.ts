/* Rewrites the golden and layout fixtures from the original renderer given this repository's stored layout.
   Run it after the stored layout changes. Usage: node scripts/regenerate-fixtures.ts */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FIXTURE_INDENT } from "./lib/browser.ts";
import { capture } from "./lib/capture.ts";
import { captureLayout } from "./lib/capture-layout.ts";
import { originalPageWithStoredLayout } from "./lib/original-page.ts";

const file = join(mkdtempSync(join(tmpdir(), "ai-original-")), "index.html");
writeFileSync(file, originalPageWithStoredLayout());
const url = `file://${file}`;
const fixture = (name: string): URL => new URL(`../test/${name}`, import.meta.url);

const golden = await capture(url);
writeFileSync(fixture("golden.json"), `${JSON.stringify(golden, null, FIXTURE_INDENT)}\n`);
const layout = await captureLayout(url);
writeFileSync(fixture("layout-original.json"), `${JSON.stringify(layout, null, FIXTURE_INDENT)}\n`);
console.log(`golden: ${String(golden.light.deps.nodes.length)} cards, ${String(golden.light.deps.edges.length)} edges; layout: ${String(layout.edges.length)} routed edges`);
