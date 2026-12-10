import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, BrowserContext, Page } from "playwright";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveSwappable } from "../scripts/lib/swappable-server.ts";
import type { SwappableServer } from "../scripts/lib/swappable-server.ts";

const SETUP_TIMEOUT_MS = 300_000;
const TEST_TIMEOUT_MS = 90_000;
/** How long a page has to notice a new deployment and switch to it. */
const SWITCH_TIMEOUT_MS = 30_000;
/** Long enough for several of the page's quiet-moment checks, which run every 250 ms. */
const HOLD_MS = 2_000;
/** Enough zoom steps to move the camera well away from where the page starts. */
const ZOOM_STEPS = 3;
/** Lets a button press's zoom settle before the camera is read. */
const SETTLE_MS = 1_500;
/** A test build checks for a new version every second and has no gap between checks. */
const TEST_CHECK_INTERVAL_MS = "1000";
const TEST_MIN_GAP_MS = "0";
const OLD_BUILD = "build-old";
const NEW_BUILD = "build-new";
const VIEWPORT = { width: 1400, height: 900 } as const;
/** A point on the empty canvas, clear of the toolbar and of the cards at the zoom the tests use. */
const CANVAS_POINT = { x: 700, y: 520 } as const;
const ADDRESS = "#pin=linalg&sel=stats";

let browser: Browser;
let server: SwappableServer;
let oldRoot = "";
let newRoot = "";

/** Builds the site as one named version, with test timings for the update checks. */
async function buildVersion(id: string): Promise<string> {
  const outDir = mkdtempSync(join(tmpdir(), `ai-update-${id}-`));
  const previousEnv = process.env.NODE_ENV;
  // Vitest sets NODE_ENV to "test", and the PWA plugin then writes a worker with an empty precache.
  process.env.NODE_ENV = "production";
  process.env.BUILD_ID = id;
  process.env.UPDATE_CHECK_INTERVAL_MS = TEST_CHECK_INTERVAL_MS;
  process.env.UPDATE_MIN_GAP_MS = TEST_MIN_GAP_MS;
  try {
    await build({ logLevel: "silent", build: { outDir, emptyOutDir: true } });
  } finally {
    if (previousEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv;
    delete process.env.BUILD_ID;
    delete process.env.UPDATE_CHECK_INTERVAL_MS;
    delete process.env.UPDATE_MIN_GAP_MS;
  }

  return outDir;
}

beforeAll(async () => {
  oldRoot = await buildVersion(OLD_BUILD);
  newRoot = await buildVersion(NEW_BUILD);
  server = await serveSwappable(oldRoot);
  browser = await chromium.launch();
}, SETUP_TIMEOUT_MS);

afterAll(async () => {
  await browser.close();
  await server.close();
});

async function buildOf(page: Page): Promise<string | null> {
  return page.locator('meta[name="build-id"]').getAttribute("content");
}

async function timelinePressed(page: Page): Promise<string | null> {
  return page.locator('#modes button[data-m="time"]').getAttribute("aria-pressed");
}

async function cameraOf(page: Page): Promise<string | null> {
  return page.locator("svg > g").first().getAttribute("transform");
}

/** Opens the old version, waits until its worker controls the page, and counts the controller changes that follow. */
async function openOld(context: BrowserContext, path: string): Promise<Page> {
  server.swapRoot(oldRoot);
  const page = await context.newPage();
  await page.goto(`${server.url}${path}`);
  await page.waitForSelector("#nodes > [data-id]");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.evaluate(() => {
    Reflect.set(window, "controllerChanges", 0);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      Reflect.set(window, "controllerChanges", Number(Reflect.get(window, "controllerChanges")) + 1);
    });
  });

  return page;
}

async function newContext(): Promise<BrowserContext> {
  return browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce" });
}

/** Counts the navigations the page makes from now on. */
function countNavigations(page: Page): () => number {
  let count = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) count++;
  });

  return () => count;
}

describe("a page that stays open", () => {
  it(
    "switches to a newly deployed version by itself when it becomes visible, keeping what the address holds",
    async () => {
      const context = await newContext();
      const page = await openOld(context, ADDRESS);
      expect(await buildOf(page)).toBe(OLD_BUILD);
      const hash = await page.evaluate(() => location.hash);
      const pinned = await page.locator("#pinned-list > *").count();
      expect(pinned).toBe(1);
      const navigations = countNavigations(page);

      server.swapRoot(newRoot);
      await page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect.poll(async () => buildOf(page), { timeout: SWITCH_TIMEOUT_MS }).toBe(NEW_BUILD);

      expect(navigations()).toBe(1);
      expect(await page.evaluate(() => location.hash)).toBe(hash);
      expect(await page.locator("#pinned-list > *").count()).toBe(pinned);
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector("#nodes > [data-id]");
      expect(await buildOf(page)).toBe(NEW_BUILD);
      await context.close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "keeps the camera, which the address does not hold, when nothing is selected",
    async () => {
      const context = await newContext();
      const page = await openOld(context, "#pin=linalg");
      const startCamera = await cameraOf(page);
      await page.getByRole("button", { name: "Zoom in" }).click({ clickCount: ZOOM_STEPS });
      await page.waitForTimeout(SETTLE_MS);
      const camera = await cameraOf(page);
      expect(camera).not.toBe(startCamera);

      server.swapRoot(newRoot);
      await page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect.poll(async () => buildOf(page), { timeout: SWITCH_TIMEOUT_MS }).toBe(NEW_BUILD);
      await page.waitForTimeout(SETTLE_MS);

      expect(await cameraOf(page)).toBe(camera);
      await context.close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "keeps the timeline arrangement, which the address does not hold",
    async () => {
      const context = await newContext();
      const page = await openOld(context, "");
      await page.locator('#modes button[data-m="time"]').click();
      expect(await timelinePressed(page)).toBe("true");

      server.swapRoot(newRoot);
      await page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect.poll(async () => buildOf(page), { timeout: SWITCH_TIMEOUT_MS }).toBe(NEW_BUILD);

      expect(await timelinePressed(page)).toBe("true");
      await context.close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "notices a new deployment on its timer when nothing prompts it",
    async () => {
      const context = await newContext();
      const page = await openOld(context, "");
      server.swapRoot(newRoot);
      await expect.poll(async () => buildOf(page), { timeout: SWITCH_TIMEOUT_MS }).toBe(NEW_BUILD);
      await context.close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "does not switch while a pointer is down, and switches when it is released",
    async () => {
      const context = await newContext();
      const page = await openOld(context, "");
      await page.mouse.move(CANVAS_POINT.x, CANVAS_POINT.y);
      await page.mouse.down();

      server.swapRoot(newRoot);
      await page.waitForFunction(() => Reflect.get(window, "controllerChanges") === 1, null, { timeout: SWITCH_TIMEOUT_MS });
      await page.waitForTimeout(HOLD_MS);
      expect(await buildOf(page)).toBe(OLD_BUILD);

      await page.mouse.up();
      await expect.poll(async () => buildOf(page), { timeout: SWITCH_TIMEOUT_MS }).toBe(NEW_BUILD);
      await context.close();
    },
    TEST_TIMEOUT_MS,
  );
});
