// Captures the rendered graph of a page into a JSON fixture: the layout
// (node positions, routed edge paths) in both arrangements and each node's
// concept visual. Usage: node scripts/capture-golden.mjs <page-url> <out.json>
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [url, out] = process.argv.slice(2);
if (url === undefined || out === undefined) throw new Error("usage: capture-golden.mjs <url> <out.json>");

const sha = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
await page.goto(url);
await page.waitForSelector("#nodes > .node");

const snapshot = () =>
  page.evaluate(() => {
    // Class names are build-specific, so a node is described by its structure and the computed
    // style of every element in it, which is what a class name exists to produce.
    const properties = ["fill", "stroke", "stroke-width", "opacity", "display", "font-size", "font-weight", "fill-opacity", "visibility"];
    const appearance = (root) =>
      [root, ...root.querySelectorAll("*")]
        .map((element) => {
          const attributes = [...element.attributes]
            .filter((attribute) => attribute.name !== "class")
            .map((attribute) => `${attribute.name}=${attribute.value}`)
            .sort()
            .join(";");
          const computed = getComputedStyle(element);
          return `${element.tagName}[${attributes}]{${properties.map((property) => computed.getPropertyValue(property)).join(",")}}`;
        })
        .join("\n");
    const nodes = [...document.querySelectorAll("#nodes > .node")].map((node) => ({
      id: node.getAttribute("data-id"),
      label: node.getAttribute("aria-label"),
      transform: node.getAttribute("transform"),
      html: appearance(node),
    }));
    const paths = (selector) => [...document.querySelectorAll(selector)].map((path) => path.getAttribute("d"));
    return { nodes, edges: paths("#edges > path"), timelineEdges: paths("#tledges path") };
  });

const summarise = (shot) => ({
  nodes: shot.nodes.map(({ id, label, transform, html }) => ({ id, label, transform, htmlHash: sha(html) })),
  edges: shot.edges,
  timelineEdges: shot.timelineEdges,
});

const result = {};
for (const scheme of ["light", "dark"]) {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  await page.reload();
  await page.waitForSelector("#nodes > .node");
  const deps = summarise(await snapshot());
  await page.click('#modes button[data-m="time"]');
  await page.waitForTimeout(1500);
  const time = summarise(await snapshot());
  result[scheme] = { deps, time };
}
await browser.close();
if (errors.length > 0) throw new Error(`page errors: ${errors.join("; ")}`);
writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`);
console.log(`nodes ${result.light.deps.nodes.length}, edges ${result.light.deps.edges.length}, timeline edges ${result.light.time.timelineEdges.length}`);
