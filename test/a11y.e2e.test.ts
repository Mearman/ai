import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import type { Browser, BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VIEWPORT } from "../scripts/lib/browser.ts";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";
import type { Theme } from "../src/styles/theme-selectors.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 60_000;

const THEMES: readonly Theme[] = ["light", "dark"];

/** A card, its accessible name, and the card and edge that the sessions pin. */
const CARD = "linalg";
const CARD_LABEL = "Linear algebra";
const CARD_NAME = `${CARD_LABEL}, Math & information`;
const PINNED_ADDRESS = "#pin=linalg,backprop&edge=prob~stats";

/** The controls in the order keyboard focus reaches them, up to and including the first card. */
const FOCUS_ORDER = [
  "Search concepts",
  "Dependencies",
  "Timeline",
  "Auto",
  "Light",
  "Dark",
  "Areas",
  "Zoom in",
  "Zoom out",
  "Fit whole graph",
  CARD_NAME,
];

/** A phone: a narrow touch screen, as a pinch-and-tap device reports it. */
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } as const;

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

async function open(address: string, options: { readonly scheme?: Theme } = {}): Promise<{ readonly page: Page; readonly context: BrowserContext }> {
  const context = await browser.newContext({ colorScheme: options.scheme ?? "light", reducedMotion: "reduce", viewport: VIEWPORT });
  const page = await context.newPage();
  await page.goto(site.url + address);
  await page.waitForSelector("#nodes > [data-id]");

  return { page, context };
}

/** Opens the Areas panel from the touch screen when it is closed. */
async function openPanel(page: Page): Promise<void> {
  if ((await page.locator("#tog").getAttribute("aria-expanded")) === "false") await page.locator("#tog").tap();
  expect(await page.locator("#tog").getAttribute("aria-expanded")).toBe("true");
}

/** Presses Tab once for each remaining name and returns the names of the elements that took focus, in order. */
async function tabThrough(page: Page, names: readonly string[]): Promise<readonly (string | null)[]> {
  if (names.length === 0) return [];
  await page.keyboard.press("Tab");
  const reached = await focusedName(page);

  return [reached, ...(await tabThrough(page, names.slice(1)))];
}

/** The accessible name of the element that has keyboard focus, read from its label or its text. */
async function focusedName(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (element === null) throw new Error("Nothing has focus");

    return element.getAttribute("aria-label") ?? element.textContent;
  });
}

describe("assistive technology", () => {
  it(
    "is given the toolbar, the Pin button and the cards by name, role and state",
    async () => {
      const { page, context } = await open("");
      const toolbar = await page.locator("#hud").ariaSnapshot();
      expect(toolbar).toContain('- searchbox "Search concepts"');
      expect(toolbar).toContain('- group "Arrange concepts by":\n  - button "Dependencies" [pressed]\n  - button "Timeline"');
      expect(toolbar).toContain('- group "Colour theme":\n  - button "Auto" [pressed]\n  - button "Light"\n  - button "Dark"');
      expect(toolbar).toContain('- button "Pin" [disabled]');
      expect(toolbar).toContain('- button "Areas"');
      expect(toolbar).not.toContain("Pinned");
      expect(await page.locator(`#nodes > [data-id="${CARD}"]`).ariaSnapshot()).toBe(`- button "${CARD_NAME}"`);
      expect(await page.locator("#svg").getAttribute("role")).toBe("group");
      expect(await page.locator(`#nodes > [data-id="${CARD}"]`).getAttribute("role")).toBe("button");
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "hears a pin and an unpin, and a pinned card is named as pinned",
    async () => {
      const { page, context } = await open("");
      const status = page.locator("#announce");
      await page.locator(`#nodes > [data-id="${CARD}"]`).focus();
      await page.keyboard.press("Enter");
      expect(await page.locator("#hud").ariaSnapshot()).toContain('- button "Pin"\n');
      await page.locator("#pin").click();

      expect(await page.locator("#hud").ariaSnapshot()).toContain('- button "Pin" [pressed]');
      expect(await status.textContent()).toBe("Pinned Linear algebra");
      expect(await page.locator(`#nodes > [data-id="${CARD}"]`).getAttribute("aria-label")).toBe(`${CARD_NAME}, pinned`);

      await page.locator("#tog").click();
      const panel = await page.locator("#hud").ariaSnapshot();
      expect(panel).toContain("- text: Pinned");
      expect(panel).toContain('- button "Linear algebra"');
      expect(panel).toContain('- button "Unpin Linear algebra": ×');
      await page.getByRole("button", { name: "Unpin Linear algebra" }).click();
      expect(await status.textContent()).toBe("Unpinned Linear algebra");
      expect(await page.locator(`#nodes > [data-id="${CARD}"]`).getAttribute("aria-label")).toBe(CARD_NAME);

      await page.locator(`#nodes > [data-id="${CARD}"]`).focus();
      await page.keyboard.press("p");
      expect(await status.textContent()).toBe("Pinned Linear algebra");
      await page.locator("#clrpins").click();
      expect(await status.textContent()).toBe("Cleared all pins");
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "reaches the controls before the cards from the keyboard, and Escape clears the selection",
    async () => {
      const { page, context } = await open("");
      expect(await tabThrough(page, FOCUS_ORDER)).toEqual(FOCUS_ORDER);

      await page.keyboard.press("Enter");
      expect(await page.locator("#pin").isEnabled()).toBe(true);
      await page.keyboard.press("Escape");
      expect(await page.locator("#pin").isDisabled()).toBe(true);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  for (const scheme of THEMES) {
    it(
      `finds no accessibility violation on the page with the Areas panel open and pins set, in ${scheme}`,
      async () => {
        const { page, context } = await open(PINNED_ADDRESS, { scheme });
        await page.locator("#tog").click();
        const result = await new AxeBuilder({ page }).analyze();
        expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
        await context.close();
      },
      SESSION_TIMEOUT_MS,
    );

    it(
      `finds no accessibility violation in a maximised card, in ${scheme}`,
      async () => {
        const { page, context } = await open(`#${CARD}`, { scheme });
        const result = await new AxeBuilder({ page }).analyze();
        expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
        await context.close();
      },
      SESSION_TIMEOUT_MS,
    );
  }
});

describe("a touch screen", () => {
  it(
    "selects a card, pins it from the button, and lists, opens and clears the pin",
    async () => {
      const context = await browser.newContext({ ...PHONE, colorScheme: "light", reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(site.url);
      await page.waitForSelector("#nodes > [data-id]");
      await page.locator("#zfit").tap();

      const centre = await page.evaluate((id) => {
        const rect = document.querySelector(`#nodes > [data-id="${id}"]`)?.getBoundingClientRect();
        if (rect === undefined) throw new Error(`No card ${id}`);

        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      }, CARD);
      await page.touchscreen.tap(centre.x, centre.y);
      expect(await page.locator("#pin").isEnabled()).toBe(true);

      await page.locator("#pin").tap();
      expect(await page.locator("#pin").getAttribute("aria-pressed")).toBe("true");
      expect(new URL(page.url()).hash).toBe(`#sel=${CARD}&pin=${CARD}`);

      await openPanel(page);
      expect(await page.locator("#pinned-list > span").count()).toBe(1);
      await page.getByRole("button", { name: CARD_LABEL, exact: true }).tap();
      expect(await page.locator("#pin").getAttribute("aria-pressed")).toBe("true");

      await openPanel(page);
      await page.locator("#clrpins").tap();
      expect(await page.locator("#pinned-list > span").count()).toBe(0);
      expect(new URL(page.url()).hash).toBe(`#${CARD}`);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );
});
