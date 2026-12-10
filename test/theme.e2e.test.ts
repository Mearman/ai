import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { build, preview } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { THEME_STORAGE_KEY } from "../src/app/theme.ts";
import { chromePalette } from "../src/styles/palette.ts";
import type { Theme } from "../src/styles/theme-selectors.ts";
import { visualPalette } from "../src/visuals/palette.ts";

const SETUP_TIMEOUT_MS = 180_000;
const TEST_TIMEOUT_MS = 60_000;
const HEX_RADIX = 16;
const HEX_COLOUR = /^#(..)(..)(..)$/;
const MAX_ZOOM_STEPS = 40;
const SETTLE_MS = 400;

let browser: Browser;
let url = "";
let closeServer: () => Promise<void>;

beforeAll(async () => {
  const outDir = mkdtempSync(join(tmpdir(), "ai-theme-e2e-"));
  await build({ logLevel: "silent", build: { outDir, emptyOutDir: true } });
  const server = await preview({ build: { outDir }, preview: { port: 0, open: false } });
  const local = server.resolvedUrls?.local[0];
  if (local === undefined) throw new Error("The preview server has no local URL");
  url = local;
  closeServer = async () => server.close();
  browser = await chromium.launch();
}, SETUP_TIMEOUT_MS);

afterAll(async () => {
  await browser.close();
  await closeServer();
});

/** The computed form of a hex colour, as `getComputedStyle` reports it. */
function rgb(hex: string): string {
  const match = HEX_COLOUR.exec(hex);
  if (match === null) throw new Error(`not a six-digit hex colour: ${hex}`);

  return `rgb(${match.slice(1).map((part) => Number.parseInt(part, HEX_RADIX)).join(", ")})`;
}

async function open(system: Theme, path = ""): Promise<Page> {
  const context = await browser.newContext({ colorScheme: system, reducedMotion: "reduce", viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${url}${path}`);
  await page.waitForSelector("#nodes > [data-id]");

  return page;
}

async function pageBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

/** The ink of a card's title, which is drawn at every level of detail. */
async function cardInk(page: Page): Promise<string> {
  return page.evaluate(() => {
    const title = document.querySelector("#nodes > [data-id] > text");
    if (title === null) throw new Error("no card title");

    return getComputedStyle(title).fill;
  });
}

async function themeColour(page: Page): Promise<string> {
  return page.evaluate(() => document.querySelector('meta[name="theme-color"]')?.getAttribute("content") ?? "");
}

async function choose(page: Page, label: string): Promise<void> {
  await page.click(`#theme button:text-is("${label}")`);
}

async function expectTheme(page: Page, theme: Theme): Promise<void> {
  expect(await pageBackground(page)).toBe(rgb(chromePalette[theme].bg));
  expect(await cardInk(page)).toBe(rgb(chromePalette[theme].fg));
  // The theme colour is set from a media-query change event, which arrives a task after the style recalculation.
  await expect.poll(async () => themeColour(page)).toBe(chromePalette[theme].bg);
}

async function expectThemeColour(page: Page, label: string, expected: Theme): Promise<void> {
  await choose(page, label);
  await expect.poll(async () => themeColour(page)).toBe(chromePalette[expected].bg);
  expect(await page.locator('meta[name="theme-color"]').count()).toBe(1);
}

async function zoomToDetail(page: Page, stepsLeft: number): Promise<void> {
  if ((await page.textContent("#lod")) === "Detail") return;
  if (stepsLeft === 0) throw new Error("the card never reached the detail level");
  await page.click("#zin");

  return zoomToDetail(page, stepsLeft - 1);
}

async function expectMaximisedCard(page: Page, theme: Theme): Promise<void> {
  await choose(page, theme === "dark" ? "Dark" : "Light");
  await zoomToDetail(page, MAX_ZOOM_STEPS);
  await page.waitForTimeout(SETTLE_MS);
  const painted = await page.evaluate(() => {
    const card = document.querySelector('#nodes > [data-id="linalg"]');
    if (card === null) throw new Error("no card");
    const [, prose] = [...card.querySelectorAll("foreignObject p")];
    const [, surface] = [...card.querySelectorAll(":scope > rect")];
    if (prose === undefined || surface === undefined) throw new Error("no maximised card");

    return { text: getComputedStyle(prose).color, fill: getComputedStyle(surface).fill };
  });
  expect(painted.fill).toBe(rgb(visualPalette[theme].bg));
  expect(painted.text).toBe(rgb(chromePalette[theme].fg));
}

describe("theme control", () => {
  it(
    "follows the system in Auto, live",
    async () => {
      const page = await open("light");
      await expectTheme(page, "light");
      expect(await page.getAttribute("html", "data-theme")).toBeNull();
      await page.emulateMedia({ colorScheme: "dark" });
      await expectTheme(page, "dark");
      await page.emulateMedia({ colorScheme: "light" });
      await expectTheme(page, "light");
      await page.context().close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "keeps a chosen theme against the system, across a reload, and returns to Auto",
    async () => {
      const page = await open("dark");
      await expectTheme(page, "dark");
      await choose(page, "Light");
      await expectTheme(page, "light");
      expect(await page.getAttribute("html", "data-theme")).toBe("light");
      expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBe("light");
      await page.reload();
      await page.waitForSelector("#nodes > [data-id]");
      await expectTheme(page, "light");
      expect(await page.getAttribute('#theme button:text-is("Light")', "aria-pressed")).toBe("true");
      await choose(page, "Auto");
      await expectTheme(page, "dark");
      expect(await page.getAttribute("html", "data-theme")).toBeNull();
      expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBeNull();
      await page.context().close();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "keeps Dark against a light system across a reload",
    async () => {
      const page = await open("light");
      await choose(page, "Dark");
      await expectTheme(page, "dark");
      await page.reload();
      await page.waitForSelector("#nodes > [data-id]");
      await expectTheme(page, "dark");
      await page.emulateMedia({ colorScheme: "dark" });
      await page.emulateMedia({ colorScheme: "light" });
      await expectTheme(page, "dark");
      await page.context().close();
    },
    TEST_TIMEOUT_MS,
  );

  for (const system of ["light", "dark"] as const) {
    it(
      `keeps one theme colour that matches the effective theme in every mode on a ${system} system`,
      async () => {
        const page = await open(system);
        await expectThemeColour(page, "Auto", system);
        await expectThemeColour(page, "Light", "light");
        await expectThemeColour(page, "Dark", "dark");
        await page.context().close();
      },
      TEST_TIMEOUT_MS,
    );
  }

  it(
    "draws the maximised card in the chosen theme",
    async () => {
      const page = await open("light", "#linalg");
      await expectMaximisedCard(page, "dark");
      await expectMaximisedCard(page, "light");
      await page.context().close();
    },
    TEST_TIMEOUT_MS,
  );
});
