import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VIEWPORT } from "../scripts/lib/browser.ts";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 90_000;

/** A card the stored layout keeps in the first window, and the zoom at which it fills the window. */
const CARD = "stats";
const FILLS_WINDOW = 8;

/** One notch of the mouse wheel, and the most notches a zoom may take. */
const WHEEL_STEP = -240;
const WHEEL_LIMIT = 60;

/** The gap the controls keep from the edges of the window, and the rounding the layout may leave. */
const CORNER_GAP = 12;
const PIXEL_TOLERANCE = 1;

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

async function open(): Promise<Page> {
  const page = await (await browser.newContext({ viewport: VIEWPORT })).newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(site.url);
  await page.waitForSelector("#nodes > [data-id]");

  return page;
}

async function zoomOf(page: Page): Promise<number> {
  return page.evaluate(() => {
    const transform = document.querySelector("#vp")?.getAttribute("transform") ?? "";
    const [, , k = 1] = (transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);

    return k;
  });
}

async function zoomTo(page: Page, k: number, notches: number): Promise<void> {
  if (notches === 0 || (await zoomOf(page)) >= k) return;
  await page.mouse.wheel(0, WHEEL_STEP);
  await zoomTo(page, k, notches - 1);
}

/** Zooms in on the card until it fills the window. */
async function zoomIntoCard(page: Page): Promise<void> {
  const box = await page.locator(`#nodes > [data-id="${CARD}"]`).boundingBox();
  if (box === null) throw new Error(`Card ${CARD} is not on screen`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await zoomTo(page, FILLS_WINDOW, WHEEL_LIMIT);
}

/** How far the corner's box, whatever it shows, is from the window's bottom and right edges. */
async function cornerGaps(page: Page): Promise<{ readonly right: number; readonly bottom: number }> {
  return page.evaluate(() => {
    const box = document.querySelector("#minihost")?.getBoundingClientRect();
    if (box === undefined) throw new Error("No minimap host");

    return { right: window.innerWidth - box.right, bottom: window.innerHeight - box.bottom };
  });
}

describe("the minimap", () => {
  it(
    "sits in the bottom right corner, level with the other controls' margin",
    async () => {
      const page = await open();
      const gaps = await cornerGaps(page);
      expect(Math.abs(gaps.right - CORNER_GAP)).toBeLessThanOrEqual(PIXEL_TOLERANCE);
      expect(Math.abs(gaps.bottom - CORNER_GAP)).toBeLessThanOrEqual(PIXEL_TOLERANCE);
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "minimises to an icon in the same corner and opens again, by the button",
    async () => {
      const page = await open();
      const toggle = page.locator("#minitog");
      await page.locator("#mini").waitFor({ state: "visible" });
      expect(await toggle.getAttribute("aria-expanded")).toBe("true");

      await toggle.click();
      await page.locator("#mini").waitFor({ state: "hidden" });
      expect(await toggle.getAttribute("aria-expanded")).toBe("false");
      expect(await toggle.getAttribute("aria-label")).toBe("Show minimap");
      const gaps = await cornerGaps(page);
      expect(Math.abs(gaps.right - CORNER_GAP)).toBeLessThanOrEqual(PIXEL_TOLERANCE);
      expect(Math.abs(gaps.bottom - CORNER_GAP)).toBeLessThanOrEqual(PIXEL_TOLERANCE);

      await toggle.click();
      await page.locator("#mini").waitFor({ state: "visible" });
      expect(await toggle.getAttribute("aria-label")).toBe("Hide minimap");
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "minimises to the icon when zoomed to a card and comes back when zooming out, unless the user had minimised it",
    async () => {
      const page = await open();
      await zoomIntoCard(page);
      await page.locator("#mini").waitFor({ state: "hidden" });
      expect(await page.locator("#minitog").getAttribute("aria-label")).toBe("Show minimap");

      await page.locator("#zfit").click();
      await page.locator("#mini").waitFor({ state: "visible" });

      await page.locator("#minitog").click();
      await zoomIntoCard(page);
      await page.locator("#zfit").click();
      await page.locator("#mini").waitFor({ state: "hidden" });
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );
});
