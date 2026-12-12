/* Rewrites the layout fixture from the original renderer given this repository's stored layout.
   Run it after the stored layout changes. Usage: node scripts/regenerate-fixtures.ts */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FIXTURE_INDENT } from "./lib/browser.ts";
import { captureLayout } from "./lib/capture-layout.ts";
import { originalPageWithStoredLayout } from "./lib/original-page.ts";

const file = join(mkdtempSync(join(tmpdir(), "ai-original-")), "index.html");
writeFileSync(file, originalPageWithStoredLayout());
const url = `file://${file}`;
const fixture = (name: string): URL => new URL(`../test/${name}`, import.meta.url);

const layout = await captureLayout(url);
writeFileSync(fixture("layout-original.json"), `${JSON.stringify(layout, null, FIXTURE_INDENT)}\n`);
console.log(`layout: ${String(layout.nodes.length)} cards, ${String(layout.edges.length)} routed edges`);
