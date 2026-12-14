import { chromium } from "playwright";
import type { Browser, CDPSession, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 90_000;

/** A phone: a narrow touch screen. */
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } as const;

/** A finger's identifier and place on the screen. */
interface Finger {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/** Where the fingers go: the first presses, drags and holds; the second joins, spreads and leaves. */
const FIRST_DOWN: Finger = { id: 1, x: 100, y: 400 };
const FIRST_DRAGGED: Finger = { id: 1, x: 140, y: 400 };
const SECOND_DOWN: Finger = { id: 2, x: 250, y: 400 };
const SECOND_SPREAD: Finger = { id: 2, x: 330, y: 400 };

/** How far the held finger moves after the other has left, and the most the camera may then move (the same distance, plus rounding). */
const NUDGE = 1;
const ROUNDING = 1;

/** The decimal places two zoom levels must agree to when the zoom is meant not to have changed. */
const ZOOM_PLACES = 6;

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

interface Camera {
  readonly x: number;
  readonly y: number;
  readonly k: number;
}

async function cameraOf(page: Page): Promise<Camera> {
  return page.evaluate(() => {
    const transform = document.querySelector("#vp")?.getAttribute("transform") ?? "";
    const [x = 0, y = 0, k = 1] = (transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);

    return { x, y, k };
  });
}

/** Sends one touch event (a `touchEnd` lifts the fingers it lists and leaves the rest down) and waits two frames, because the browser delivers pointer moves on the next frame. */
async function touch(page: Readonly<Page>, cdp: Readonly<CDPSession>, type: "touchStart" | "touchMove" | "touchEnd", fingers: readonly Finger[]): Promise<void> {
  await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: fingers.map((f) => ({ id: f.id, x: f.x, y: f.y })) });
  await page.evaluate(async () => new Promise<void>((done) => { requestAnimationFrame(() => { requestAnimationFrame(() => { done(); }); }); }));
}

describe("touch gestures on the map", () => {
  it(
    "keeps the view where it is when one finger of a pinch lifts and the other carries on",
    async () => {
      const context = await browser.newContext(PHONE);
      const page = await context.newPage();
      await page.goto(site.url);
      await page.waitForSelector("#nodes > [data-id]");
      const cdp = await context.newCDPSession(page);

      const start = await cameraOf(page);
      await touch(page, cdp, "touchStart", [FIRST_DOWN]);
      await touch(page, cdp, "touchMove", [FIRST_DRAGGED]);
      await touch(page, cdp, "touchStart", [FIRST_DRAGGED, SECOND_DOWN]);
      await touch(page, cdp, "touchMove", [FIRST_DRAGGED, SECOND_SPREAD]);
      const pinched = await cameraOf(page);
      expect(pinched.k).toBeGreaterThan(start.k);
      await touch(page, cdp, "touchEnd", [SECOND_SPREAD]);
      const before = await cameraOf(page);
      await touch(page, cdp, "touchMove", [{ ...FIRST_DRAGGED, x: FIRST_DRAGGED.x + NUDGE }]);
      const after = await cameraOf(page);
      await touch(page, cdp, "touchEnd", []);
      await context.close();

      expect(after.k).toBeCloseTo(before.k, ZOOM_PLACES);
      expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(NUDGE + ROUNDING);
      expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(ROUNDING);
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "carries on panning with the finger that stays when the one that began the drag lifts",
    async () => {
      const context = await browser.newContext(PHONE);
      const page = await context.newPage();
      await page.goto(site.url);
      await page.waitForSelector("#nodes > [data-id]");
      const cdp = await context.newCDPSession(page);

      const start = await cameraOf(page);
      await touch(page, cdp, "touchStart", [FIRST_DOWN]);
      await touch(page, cdp, "touchMove", [FIRST_DRAGGED]);
      await touch(page, cdp, "touchStart", [FIRST_DRAGGED, SECOND_DOWN]);
      await touch(page, cdp, "touchMove", [FIRST_DRAGGED, SECOND_SPREAD]);
      expect((await cameraOf(page)).k).toBeGreaterThan(start.k);
      await touch(page, cdp, "touchEnd", [FIRST_DRAGGED]);
      const before = await cameraOf(page);
      await touch(page, cdp, "touchMove", [{ ...SECOND_SPREAD, x: SECOND_SPREAD.x + NUDGE }]);
      const after = await cameraOf(page);
      await touch(page, cdp, "touchEnd", []);
      await context.close();

      expect(after.k).toBeCloseTo(before.k, ZOOM_PLACES);
      expect(Math.abs(after.x - before.x - NUDGE)).toBeLessThanOrEqual(ROUNDING);
      expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(ROUNDING);
    },
    SESSION_TIMEOUT_MS,
  );
});
