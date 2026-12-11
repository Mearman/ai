import { z } from "zod";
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

/** A card the stored layout keeps in the first window. */
const CARD = "stats";

/** The wheel notches turned in the gesture, and the size of each. */
const GESTURE_NOTCHES = 24;
const WHEEL_STEP = -40;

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

/** Turns the wheel over the card, one notch at a time, `notches` times. */
async function zoomGesture(page: Page, notches: number): Promise<void> {
  if (notches === 0) return;
  await page.mouse.wheel(0, WHEEL_STEP);
  await zoomGesture(page, notches - 1);
}

describe("the structure that keeps a zoom step cheap", () => {
  it(
    "gives every card its own svg root, so the browser lays a card out apart from the others",
    async () => {
      const page = await open();
      const crowded = await page.evaluate(() => [...document.querySelectorAll("svg")].filter((root) => root.querySelectorAll("[data-id]").length > 1).length);
      expect(crowded).toBe(0);
      const roots = await page.evaluate(() => [...document.querySelectorAll("#nodes > [data-id]")].filter((card) => card instanceof SVGSVGElement).length);
      expect(roots).toBe(await page.locator("#nodes > [data-id]").count());
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "moves the cards with the camera by a CSS transform on their wrapper, and writes no transform to anything that holds them",
    async () => {
      const page = await open();
      const box = await page.locator(`#nodes > [data-id="${CARD}"]`).boundingBox();
      if (box === null) throw new Error(`Card ${CARD} is not on screen`);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.evaluate(() => {
        const writes: string[] = [];
        Reflect.set(window, "transformWrites", writes);
        new MutationObserver((records) => {
          for (const record of records) {
            if (record.target instanceof Element && record.target.querySelector("[data-id]") !== null) writes.push(`${record.target.tagName}#${record.target.id}`);
          }
        }).observe(document.getElementById("plane") ?? document.body, { attributes: true, attributeFilter: ["transform"], subtree: true });
      });
      const before = await page.evaluate(() => document.getElementById("world")?.style.transform);
      await zoomGesture(page, GESTURE_NOTCHES);
      const after = await page.evaluate(() => document.getElementById("world")?.style.transform);
      expect(after).not.toBe(before);
      expect(z.array(z.string()).parse(await page.evaluate((): unknown => Reflect.get(window, "transformWrites")))).toEqual([]);
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );
});
