/* Captures what a page renders: card positions, routed edge paths and the computed style of every card
   element, in the dependency layout and in the timeline, in both colour schemes. Works on the original
   single-file page and on the built site, so it identifies elements by id and data attributes only. */
import { createHash } from "node:crypto";
import { chromium, type Page } from "playwright";
import { z } from "zod";
import { VIEWPORT, type ColourScheme } from "./browser.ts";

/** Time the timeline arrangement takes to settle after the switch, with reduced motion. */
const TIMELINE_SETTLE_MS = 1500;

/** Length of the hex digest that stands for a card's appearance. */
const HASH_LENGTH = 16;

const nodeSchema = z.object({
  id: z.string().nullable(),
  label: z.string().nullable(),
  transform: z.string().nullable(),
  htmlHash: z.string(),
});

const arrangementSchema = z.object({
  nodes: z.array(nodeSchema),
  edges: z.array(z.string().nullable()),
  timelineEdges: z.array(z.string().nullable()),
});

const schemeSchema = z.object({ deps: arrangementSchema, time: arrangementSchema });

/** The rendering of a page in each colour scheme and arrangement; the shape of `test/golden.json`. */
export const captureSchema = z.object({ light: schemeSchema, dark: schemeSchema });

export type Capture = z.infer<typeof captureSchema>;

/** One card as read from the page, with its appearance still spelled out. */
interface RawNode {
  readonly id: string | null;
  readonly label: string | null;
  readonly transform: string | null;
  readonly html: string;
}

interface RawSnapshot {
  readonly nodes: readonly RawNode[];
  readonly edges: readonly (string | null)[];
  readonly timelineEdges: readonly (string | null)[];
}

const digest = (text: string): string => createHash("sha256").update(text).digest("hex").slice(0, HASH_LENGTH);

const summarise = (shot: RawSnapshot): Capture["light"]["deps"] => ({
  nodes: shot.nodes.map(({ id, label, transform, html }) => ({ id, label, transform, htmlHash: digest(html) })),
  edges: [...shot.edges],
  timelineEdges: [...shot.timelineEdges],
});

/** Reads the cards and edge paths the page currently shows. Runs in the page. */
export const readSnapshot = (): RawSnapshot => {
  /* Class names are build-specific, so a node is described by its structure and the computed
     style of every element in it, which is what a class name exists to produce. Inline custom
     property names are build-specific too, so only their values are kept. */
  const properties = ["fill", "stroke", "stroke-width", "opacity", "display", "font-size", "font-weight", "fill-opacity", "visibility"];
  /* The original page draws a card as a group placed by a transform attribute. This build draws it as its own svg root placed by a CSS transform,
     so the card's root is read as the group it stands for: same tag, same transform, none of the size and box properties an svg root adds. */
  const translation = (card: Element): string | null => {
    const attribute = card.getAttribute("transform");
    if (attribute !== null) return attribute;
    const match = /translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/.exec(card instanceof HTMLElement || card instanceof SVGElement ? card.style.transform : "");

    return match === null ? null : `translate(${match[1] ?? ""},${match[2] ?? ""})`;
  };
  const appearance = (root: Element): string =>
    [root, ...root.querySelectorAll("*")]
      .map((element) => {
        const isCard = element === root;
        /* a picture left out of the drawing because its card is far outside the window is still the same picture:
           what marks it is not part of the card's appearance */
        const culled = element.hasAttribute("data-culled");
        const own = [...element.attributes]
          .filter((attribute) => attribute.name !== "class" && !(culled && (attribute.name === "display" || attribute.name === "data-culled")))
          .filter((attribute) => !(isCard && element.tagName === "svg" && (attribute.name === "width" || attribute.name === "height")))
          .map((attribute) => ({
            name: attribute.name,
            value: attribute.name === "style" ? attribute.value.replace(/transform:[^;]*;\s*/, "").replace(/--[\w-]+:/g, "--var:") : attribute.value,
          }));
        const placed = isCard && element.getAttribute("transform") === null ? [{ name: "transform", value: translation(element) ?? "" }] : [];
        const attributes = [...own, ...placed]
          .filter((attribute) => !(attribute.name === "style" && attribute.value === ""))
          .map((attribute) => `${attribute.name}=${attribute.value}`)
          .sort()
          .join(";");
        /* what the picture's style would be in the drawing: lift the mark while reading it */
        const mark = element.getAttribute("display");
        if (culled) element.removeAttribute("display");
        const computed = getComputedStyle(element);
        const values = properties.map((property) => (isCard && property === "display" && computed.display !== "none" ? "inline" : computed.getPropertyValue(property))).join(",");
        if (culled && mark !== null) element.setAttribute("display", mark);

        return `${isCard ? "g" : element.tagName}[${attributes}]{${values}}`;
      })
      .join("\n");
  const nodes = [...document.querySelectorAll("#nodes > [data-id]")].map((node) => ({
    id: node.getAttribute("data-id"),
    label: node.getAttribute("aria-label"),
    transform: translation(node),
    html: appearance(node),
  }));
  const paths = (selector: string): (string | null)[] => [...document.querySelectorAll(selector)].map((path) => path.getAttribute("d"));

  return { nodes, edges: paths("#edges > path"), timelineEdges: paths("#tledges path") };
};

/** Renders the page in one colour scheme, in the dependency layout and then in the timeline. */
async function captureScheme(page: Page, scheme: ColourScheme): Promise<Capture["light"]> {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  await page.reload();
  await page.waitForSelector("#nodes > [data-id]");
  const deps = summarise(await page.evaluate(readSnapshot));
  await page.click('#modes button[data-m="time"]');
  await page.waitForTimeout(TIMELINE_SETTLE_MS);
  const time = summarise(await page.evaluate(readSnapshot));

  return { deps, time };
}

/** Renders the page at `url` in both colour schemes and both arrangements and records what it shows. */
export async function capture(url: string): Promise<Capture> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: VIEWPORT });
    const errors: string[] = [];
    page.on("pageerror", (error) => {
      errors.push(String(error));
    });
    await page.goto(url);
    await page.waitForSelector("#nodes > [data-id]");
    const light = await captureScheme(page, "light");
    const dark = await captureScheme(page, "dark");
    if (errors.length > 0) throw new Error(`page errors: ${errors.join("; ")}`);

    return { light, dark };
  } finally {
    await browser.close();
  }
}
