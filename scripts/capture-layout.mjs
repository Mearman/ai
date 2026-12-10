// Records what the original page computed for the layout: card positions, every edge's routed path with and
// without hops, and the stored-layout export. The page is read from the commit that held the original single-file
// version. Usage: node scripts/capture-layout.mjs <out.json>
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const ORIGINAL_COMMIT = "2961972";
const out = process.argv[2];
if (out === undefined) throw new Error("usage: capture-layout.mjs <out.json>");

const html = execFileSync("git", ["show", `${ORIGINAL_COMMIT}:index.html`], { encoding: "utf8", maxBuffer: 1 << 26 });
const dir = mkdtempSync(join(tmpdir(), "ai-original-"));
const file = join(dir, "index.html");
writeFileSync(file, html);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
await page.goto(`file://${file}`);
await page.waitForSelector("#nodes > .node");
const captured = await page.evaluate(() => {
  const graph = window.__graph;
  return {
    nodes: graph.nodes.map((n) => ({ id: n.id, depth: n.d, row: n.col, slot: n.s, x: n.x, y: n.y })),
    edges: graph.edges.map((e) => ({ from: e.from, to: e.to, d: e.d, dPlain: e.dPlain, pts: e.pts })),
    stored: graph.exportLayout(),
  };
});
await browser.close();
if (errors.length > 0) throw new Error(`page errors: ${errors.join("; ")}`);
writeFileSync(out, `${JSON.stringify(captured, null, 1)}\n`);
console.log(`nodes ${captured.nodes.length}, edges ${captured.edges.length}`);
