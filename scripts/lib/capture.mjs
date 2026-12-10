// Captures what a page renders: card positions, routed edge paths and the computed style of every card
// element, in the dependency layout and in the timeline, in both colour schemes. Works on the original
// single-file page and on the built site, so it identifies elements by id and data attributes only.
import { createHash } from "node:crypto";
import { chromium } from "playwright";

const sha = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

/** @returns {Promise<{nodes: number, edges: number, timelineEdges: number, light: object, dark: object}>} */
export async function capture(url) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(url);
    await page.waitForSelector("#nodes > [data-id]");

    const snapshot = () =>
      page.evaluate(() => {
        // Class names are build-specific, so a node is described by its structure and the computed
        // style of every element in it, which is what a class name exists to produce. Inline custom
        // property names are build-specific too, so only their values are kept.
        const properties = ["fill", "stroke", "stroke-width", "opacity", "display", "font-size", "font-weight", "fill-opacity", "visibility"];
        const appearance = (root) =>
          [root, ...root.querySelectorAll("*")]
            .map((element) => {
              const attributes = [...element.attributes]
                .filter((attribute) => attribute.name !== "class")
                .map((attribute) => `${attribute.name}=${attribute.name === "style" ? attribute.value.replace(/--[\w-]+:/g, "--var:") : attribute.value}`)
                .sort()
                .join(";");
              const computed = getComputedStyle(element);
              return `${element.tagName}[${attributes}]{${properties.map((property) => computed.getPropertyValue(property)).join(",")}}`;
            })
            .join("\n");
        const nodes = [...document.querySelectorAll("#nodes > [data-id]")].map((node) => ({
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
      await page.waitForSelector("#nodes > [data-id]");
      const deps = summarise(await snapshot());
      await page.click('#modes button[data-m="time"]');
      await page.waitForTimeout(1500);
      const time = summarise(await snapshot());
      result[scheme] = { deps, time };
    }
    if (errors.length > 0) throw new Error(`page errors: ${errors.join("; ")}`);
    return result;
  } finally {
    await browser.close();
  }
}
