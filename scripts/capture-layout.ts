/* Records what the original page computed for the layout: card positions, every edge's routed path with and
   without hops, and the stored-layout export. The page is read from the commit that held the original single-file
   version. Usage: node scripts/capture-layout.ts <out.json> */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { FIXTURE_INDENT, VIEWPORT } from "./lib/browser.ts";

const ORIGINAL_COMMIT = "2961972";

/** Largest page the `git show` output may hold. */
const MAX_PAGE_BYTES = 67_108_864;

/** A card of the original page's graph, which it exposes for inspection as `window.__graph`. */
interface OriginalNode {
  readonly id: string;
  readonly d: number;
  readonly col: number;
  readonly s: number;
  readonly x: number;
  readonly y: number;
}

interface OriginalEdge {
  readonly from: string;
  readonly to: string;
  readonly d: string;
  readonly dPlain: string;
  readonly pts: readonly (readonly [number, number])[];
}

interface OriginalGraph {
  readonly nodes: readonly OriginalNode[];
  readonly edges: readonly OriginalEdge[];
  readonly exportLayout: () => unknown;
}

declare global {
  interface Window {
    __graph?: OriginalGraph;
  }
}

const out = process.argv[2];
if (out === undefined) throw new Error("usage: capture-layout.ts <out.json>");

const html = execFileSync("git", ["show", `${ORIGINAL_COMMIT}:index.html`], { encoding: "utf8", maxBuffer: MAX_PAGE_BYTES });
const dir = mkdtempSync(join(tmpdir(), "ai-original-"));
const file = join(dir, "index.html");
writeFileSync(file, html);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEWPORT });
const errors: string[] = [];
page.on("pageerror", (error) => {
  errors.push(String(error));
});
await page.goto(`file://${file}`);
await page.waitForSelector("#nodes > .node");
const captured = await page.evaluate(() => {
  const graph = window.__graph;
  if (graph === undefined) throw new Error("the page does not expose its graph");

  return {
    nodes: graph.nodes.map((n) => ({ id: n.id, depth: n.d, row: n.col, slot: n.s, x: n.x, y: n.y })),
    edges: graph.edges.map((e) => ({ from: e.from, to: e.to, d: e.d, dPlain: e.dPlain, pts: e.pts })),
    stored: graph.exportLayout(),
  };
});
await browser.close();
if (errors.length > 0) throw new Error(`page errors: ${errors.join("; ")}`);
writeFileSync(out, `${JSON.stringify(captured, null, FIXTURE_INDENT)}\n`);
console.log(`nodes ${String(captured.nodes.length)}, edges ${String(captured.edges.length)}`);
