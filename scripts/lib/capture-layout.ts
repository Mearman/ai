/* Captures what the original page computed for the layout: card positions, every edge's routed path with and
   without hops, and the stored-layout export. Reads the page from a URL and identifies elements by id and data
   attributes only. */
import { chromium } from "playwright";
import { VIEWPORT } from "./browser.ts";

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

export interface CapturedLayout {
  readonly nodes: readonly { readonly id: string; readonly depth: number; readonly row: number; readonly slot: number; readonly x: number; readonly y: number }[];
  readonly edges: readonly { readonly from: string; readonly to: string; readonly d: string; readonly dPlain: string; readonly pts: readonly (readonly [number, number])[] }[];
  readonly stored: unknown;
}

/**
 * Reads the layout the page at `url` computed and drew.
 * @param url - The address of the original page, or of a copy of it with another stored layout.
 * @returns The cards, the routed edges and the page's own export of its stored layout.
 * @throws Error - When the page raises an error or does not expose its graph.
 */
export async function captureLayout(url: string): Promise<CapturedLayout> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: VIEWPORT });
    const errors: string[] = [];
    page.on("pageerror", (error) => {
      errors.push(String(error));
    });
    await page.goto(url);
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
    if (errors.length > 0) throw new Error(`page errors: ${errors.join("; ")}`);

    return captured;
  } finally {
    await browser.close();
  }
}
