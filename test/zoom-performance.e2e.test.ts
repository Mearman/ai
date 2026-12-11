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

/** A card the stored layout keeps in the first window, and a zoom that shows few cards at once. */
const CARD = "stats";
const ZOOMED_IN = 4;

/** One notch of the mouse wheel, and the most notches a zoom may take. */
const WHEEL_STEP = -240;
const WHEEL_LIMIT = 40;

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

/** The zoom of the drawing. */
async function zoomOf(page: Page): Promise<number> {
  return page.evaluate(() => {
    const transform = document.querySelector("#vp")?.getAttribute("transform") ?? "";
    const [, , k = 1] = (transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);

    return k;
  });
}

/** Turns the wheel on the card one notch at a time until the zoom reaches `k` or `notches` are used. */
async function zoomTo(page: Page, k: number, notches: number): Promise<void> {
  if (notches === 0 || (await zoomOf(page)) >= k) return;
  await page.mouse.wheel(0, WHEEL_STEP);
  await zoomTo(page, k, notches - 1);
}

/** How many cards have their picture left out of the drawing, and whether any card inside the window does. */
async function culled(page: Page): Promise<{ readonly count: number; readonly insideWindow: number }> {
  return page.evaluate(() => {
    const stage = document.querySelector("#svg")?.getBoundingClientRect();
    const cards = [...document.querySelectorAll<SVGSVGElement>("#nodes > [data-id]")];
    const hidden = cards.filter((card) => card.querySelector(":scope g[display='none']") !== null);
    const inside = hidden.filter((card) => {
      const r = card.getBoundingClientRect();

      return stage !== undefined && r.right > stage.left && r.left < stage.right && r.bottom > stage.top && r.top < stage.bottom;
    });

    return { count: hidden.length, insideWindow: inside.length };
  });
}

describe("zooming", () => {
  it(
    "leaves the pictures of cards far outside the window out of the drawing, and puts them back when zooming out",
    async () => {
      const page = await open();
      expect((await culled(page)).insideWindow).toBe(0);

      const box = await page.locator(`#nodes > [data-id="${CARD}"]`).boundingBox();
      if (box === null) throw new Error(`Card ${CARD} is not on screen`);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await zoomTo(page, ZOOMED_IN, WHEEL_LIMIT);
      const zoomedIn = await culled(page);
      expect(zoomedIn.count).toBeGreaterThan(0);
      expect(zoomedIn.insideWindow).toBe(0);

      await page.locator("#zfit").click();
      expect((await culled(page)).count).toBe(0);
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "follows a change of the window's size, which the cached rectangle of the stage must not outlast",
    async () => {
      const page = await open();
      await page.setViewportSize({ width: VIEWPORT.width / 2, height: VIEWPORT.height });
      await page.locator("#svg").waitFor();
      await page.locator("#zfit").click();
      /* the fitted map fits the narrowed window: the drawing is no wider than the stage */
      const after = await page.evaluate(() => ({
        stage: document.querySelector("#svg")?.getBoundingClientRect().width ?? 0,
        outline: Math.max(...[...document.querySelectorAll("#nodes > [data-id]")].map((card) => card.getBoundingClientRect().right)) - Math.min(...[...document.querySelectorAll("#nodes > [data-id]")].map((card) => card.getBoundingClientRect().left)),
      }));
      expect(after.stage).toBe(VIEWPORT.width / 2);
      expect(after.outline).toBeLessThanOrEqual(after.stage);
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );
});
