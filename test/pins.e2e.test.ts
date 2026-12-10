import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VIEWPORT } from "../scripts/lib/browser.ts";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 60_000;

/** Cards the session pins and selects, and the edge it pins: the edge joins the two cards, which the stored layout keeps in view together. */
const PINNED_CARD = "stats";
const SELECTED_CARD = "prob";
const PINNED_EDGE_INDEX = 0;

/** The card and the edge the first session pins, which the panel lists as two chips. */
const PINNED_COUNT = 2;

let site: ServedSite;
let browser: Browser;

beforeAll(async () => {
  site = await serveDebugBuild();
  browser = await chromium.launch();
}, SETUP_TIMEOUT_MS);

afterAll(async () => {
  await browser.close();
  await site.close();
});

async function open(url: string): Promise<Page> {
  const page = await browser.newPage({ viewport: VIEWPORT });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await page.waitForSelector("#nodes > [data-id]");

  return page;
}

/** The ids of the cards and the routes of the edges that carry the pinned state class. A pinned edge is drawn last, so its position among the paths is not its index. */
async function pinned(page: Page): Promise<{ readonly nodes: string[]; readonly edges: string[] }> {
  return page.evaluate(() => {
    const has = (el: Element): boolean => [...el.classList].some((name) => name.includes("pinned"));
    const nodes = [...document.querySelectorAll("#nodes > [data-id]")].filter(has).map((el) => el.getAttribute("data-id") ?? "");
    const edges = [...document.querySelectorAll("#edges > path")].filter(has).map((el) => el.getAttribute("d") ?? "");

    return { nodes, edges };
  });
}

/** The route of the edge at `index`, as its hit path holds it. */
async function routeOf(page: Page, index: number): Promise<string> {
  return page.evaluate((i) => document.querySelectorAll("#ehits > path")[i]?.getAttribute("d") ?? "", index);
}

/** A point on the screen that lies on the edge's hit path. */
async function pointOnEdge(page: Page, index: number): Promise<{ readonly x: number; readonly y: number }> {
  return page.evaluate((i) => {
    const path = document.querySelectorAll<SVGPathElement>("#ehits > path")[i];
    const matrix = path?.getScreenCTM();
    if (path === undefined || matrix === null || matrix === undefined) throw new Error("No hit path to click");
    const mid = path.getPointAtLength(path.getTotalLength() / 2);
    const point = new DOMPoint(mid.x, mid.y).matrixTransform(matrix);

    return { x: point.x, y: point.y };
  }, index);
}

describe("pins", () => {
  it(
    "stay highlighted while another card is selected, live in the address and come back from it",
    async () => {
      const page = await open(site.url);
      expect(await pinned(page)).toEqual({ nodes: [], edges: [] });
      expect(await page.locator("#pin").isDisabled()).toBe(true);

      await page.locator(`#nodes > [data-id="${PINNED_CARD}"]`).click({ modifiers: ["Shift"] });
      const at = await pointOnEdge(page, PINNED_EDGE_INDEX);
      await page.keyboard.down("Shift");
      await page.mouse.click(at.x, at.y);
      await page.keyboard.up("Shift");
      const route = await routeOf(page, PINNED_EDGE_INDEX);
      expect(route).not.toBe("");
      expect(await pinned(page)).toEqual({ nodes: [PINNED_CARD], edges: [route] });

      await page.locator(`#nodes > [data-id="${SELECTED_CARD}"]`).click();
      expect(await page.locator("#pin").textContent()).toBe("Pin");
      const whileSelected = await pinned(page);
      expect(whileSelected).toEqual({ nodes: [PINNED_CARD], edges: [route] });
      const dimmed = await page.evaluate(
        (id) => [...(document.querySelector(`#nodes > [data-id="${id}"]`)?.classList ?? [])].some((name) => name.includes("dim")),
        PINNED_CARD,
      );
      expect(dimmed).toBe(false);

      const fragment = new URL(page.url()).hash;
      expect(fragment).toMatch(new RegExp(`^#sel=${SELECTED_CARD}&pin=${PINNED_CARD}&edge=[a-z0-9_]+~[a-z0-9_]+$`));

      const fresh = await open(site.url + fragment);
      expect(await pinned(fresh)).toEqual(whileSelected);
      expect(await fresh.locator("#pin").textContent()).toBe("Pin");
      await fresh.locator("#tog").click();
      expect(await fresh.locator("#pinned-list > span").count()).toBe(PINNED_COUNT);

      await fresh.locator("#clrpins").click();
      expect(await pinned(fresh)).toEqual({ nodes: [], edges: [] });
      expect(new URL(fresh.url()).hash).toBe(`#${SELECTED_CARD}`);
      await page.close();
      await fresh.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "toggle from the Pin button and the p key, and a bare card link still selects",
    async () => {
      const page = await open(`${site.url}#${PINNED_CARD}`);
      expect(await page.locator("#pin").isEnabled()).toBe(true);
      await page.locator("#pin").click();
      expect(await page.locator("#pin").textContent()).toBe("Pin");
      expect(await page.locator("#pin").getAttribute("aria-pressed")).toBe("true");
      expect(await pinned(page)).toEqual({ nodes: [PINNED_CARD], edges: [] });
      expect(new URL(page.url()).hash).toBe(`#sel=${PINNED_CARD}&pin=${PINNED_CARD}`);

      await page.keyboard.press("p");
      expect(await pinned(page)).toEqual({ nodes: [], edges: [] });
      expect(new URL(page.url()).hash).toBe(`#${PINNED_CARD}`);
      await page.close();
    },
    SESSION_TIMEOUT_MS,
  );
});
