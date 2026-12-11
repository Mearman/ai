import { chromium } from "playwright";
import type { Browser, BrowserContext, Page } from "playwright";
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

/** The zoom at which a card's title bar starts to carry a pin button, and a zoom well inside that level and below the one where a card fills the window. */
const CLOSE_UP_ZOOM = 1.3;
const COMFORTABLE_ZOOM = 2;

/** The zoom below which the cards collapse to blocks, and a zoom inside the cards level between that and the close-up one. */
const OVERVIEW_ZOOM = 0.6;

/** A zoom inside the cards level, where the title bar shows and the pin is not yet full size. */
const CARDS_ZOOM = 0.7;

/** One notch of the mouse wheel, and the most notches a zoom may take. */
const WHEEL_STEP = -240;
const WHEEL_LIMIT = 40;

/** A gentle wheel notch for following the pin, the most it may move between two notches as a fraction of the card's height, and how far down and along the card the title bar's right end is at least. */
const GLIDE_WHEEL_STEP = -40;
const MAX_PIN_STEP = 0.35;
const BAR_END = 0.7;
const BAR_HEIGHT = 0.7;

/** The smallest side, in pixels, of the pin button's hit area when zoomed in. */
const MIN_HIT_SIDE = 24;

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

async function open(context: BrowserContext, url: string): Promise<Page> {
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await page.waitForSelector("#nodes > [data-id]");

  return page;
}

async function desktop(): Promise<BrowserContext> {
  return browser.newContext({ viewport: VIEWPORT });
}

/** The zoom and offset of the drawing. */
async function view(page: Page): Promise<{ readonly k: number; readonly x: number; readonly y: number }> {
  return page.evaluate(() => {
    const transform = document.querySelector("#vp")?.getAttribute("transform") ?? "";
    const [x = 0, y = 0, k = 1] = (transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);

    return { x, y, k };
  });
}

/** Zooms with the wheel on the card until the zoom reaches `k`, which keeps the card under the pointer. */
async function zoomOnCard(page: Page, id: string, k: number): Promise<void> {
  const box = await page.locator(`#nodes > [data-id="${id}"]`).boundingBox();
  if (box === null) throw new Error(`Card ${id} is not on screen`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await wheelUntil(page, k, WHEEL_LIMIT);
  expect((await view(page)).k).toBeGreaterThanOrEqual(k);
}

/** Turns the wheel one notch at a time until the zoom reaches `k` or `notches` are used. */
async function wheelUntil(page: Page, k: number, notches: number): Promise<void> {
  if (notches === 0 || (await view(page)).k >= k) return;
  await page.mouse.wheel(0, WHEEL_STEP);
  await wheelUntil(page, k, notches - 1);
}

/** The ids of the cards and the pin buttons on them that carry the pinned state. */
async function pinnedIds(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("#nodes > [data-id]")]
      .filter((el) => [...el.classList].some((name) => name.includes("pinned")))
      .map((el) => el.getAttribute("data-id") ?? ""),
  );
}

const pinButton = (page: Page, id: string) => page.locator(`#nodes > [data-pin-id="${id}"]`);

describe("the pin button on a card's title bar", () => {
  it(
    "is absent at the default zoom, appears when zoomed in and goes again when zoomed out",
    async () => {
      const context = await desktop();
      const page = await open(context, site.url);
      expect(await page.locator("#nodes > [data-pin-id]").count()).toBe(0);
      expect((await view(page)).k).toBeLessThan(CLOSE_UP_ZOOM);

      await zoomOnCard(page, CARD, COMFORTABLE_ZOOM);
      await pinButton(page, CARD).waitFor({ state: "visible" });
      expect(await pinButton(page, CARD).getAttribute("aria-label")).toBe("Pin Statistics & estimation");
      expect(await pinButton(page, CARD).getAttribute("aria-pressed")).toBe("false");

      await page.locator("#zfit").click();
      expect(await pinButton(page, CARD).isVisible()).toBe(false);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "pins and unpins the card from a click, leaving the selection and the view alone, and shares the pin in the address",
    async () => {
      const context = await desktop();
      const page = await open(context, site.url);
      await zoomOnCard(page, CARD, COMFORTABLE_ZOOM);
      const before = await view(page);
      expect(await page.evaluate(() => location.hash)).toBe("");

      await pinButton(page, CARD).click();
      expect(await pinnedIds(page)).toEqual([CARD]);
      expect(await pinButton(page, CARD).getAttribute("aria-pressed")).toBe("true");
      expect(await view(page)).toEqual(before);
      expect(new URL(page.url()).hash).toBe(`#pin=${CARD}`);
      expect(await page.locator("#pin").isDisabled()).toBe(true);

      await pinButton(page, CARD).click();
      expect(await pinnedIds(page)).toEqual([]);
      expect(await pinButton(page, CARD).getAttribute("aria-pressed")).toBe("false");
      expect(new URL(page.url()).hash).toBe("");
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "keeps the title clear of the button and gives the button a hit area a finger can use",
    async () => {
      const context = await desktop();
      const page = await open(context, site.url);
      await zoomOnCard(page, CARD, COMFORTABLE_ZOOM);
      const button = await pinButton(page, CARD).boundingBox();
      const title = await page.locator(`#nodes > [data-id="${CARD}"] > text[class*="nodeTitle"]`).boundingBox();
      if (button === null || title === null) throw new Error("The title bar is not on screen");
      expect(button.width).toBeGreaterThanOrEqual(MIN_HIT_SIDE);
      expect(button.height).toBeGreaterThanOrEqual(MIN_HIT_SIDE);
      expect(title.x + title.width).toBeLessThanOrEqual(button.x + 1);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "is reached by Tab right after its card and toggles from Enter and Space",
    async () => {
      const context = await desktop();
      const page = await open(context, site.url);
      await zoomOnCard(page, CARD, COMFORTABLE_ZOOM);
      await page.locator(`#nodes > [data-id="${CARD}"]`).focus();
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement?.getAttribute("data-pin-id"))).toBe(CARD);

      await page.keyboard.press("Enter");
      expect(await pinnedIds(page)).toEqual([CARD]);
      await page.keyboard.press(" ");
      expect(await pinnedIds(page)).toEqual([]);
      await page.keyboard.press("p");
      expect(await pinnedIds(page)).toEqual([CARD]);
      expect(await page.locator("#announce").first().textContent()).toContain("Pinned");
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "pins from a tap on a touch screen",
    async () => {
      const context = await browser.newContext({ viewport: VIEWPORT, hasTouch: true });
      const page = await open(context, site.url);
      await zoomOnCard(page, CARD, COMFORTABLE_ZOOM);
      const before = await view(page);
      await pinButton(page, CARD).tap();
      expect(await pinnedIds(page)).toEqual([CARD]);
      expect(await view(page)).toEqual(before);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "shows the pinned state on the title bar at every zoom where the bar shows, with no marker on the card itself",
    async () => {
      const context = await desktop();
      const page = await open(context, `${site.url}#pin=${CARD}`);
      expect(await page.locator(`#nodes > [data-id="${CARD}"] > g[class*="nodePin"]`).count()).toBe(0);

      await zoomOnCard(page, CARD, CARDS_ZOOM);
      const cards = (await view(page)).k;
      expect(cards).toBeGreaterThan(OVERVIEW_ZOOM);
      expect(cards).toBeLessThan(CLOSE_UP_ZOOM);
      expect(await pinButton(page, CARD).isVisible()).toBe(true);
      expect(await pinButton(page, CARD).getAttribute("aria-pressed")).toBe("true");

      await zoomOnCard(page, CARD, COMFORTABLE_ZOOM);
      expect(await pinButton(page, CARD).isVisible()).toBe(true);
      expect(await pinButton(page, CARD).getAttribute("aria-pressed")).toBe("true");
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "keeps a pin at the right end of the title bar as the zoom grows, never moving it",
    async () => {
      const context = await desktop();
      const page = await open(context, `${site.url}#pin=${CARD}`);
      const card = page.locator(`#nodes > [data-id="${CARD}"]`);
      const box = await card.boundingBox();
      if (box === null) throw new Error("The card is not on screen");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

      /* where the pin sits within the card, from 0 at its top left corner to 1 at its bottom right */
      const placeWithinCard = async (): Promise<{ readonly x: number; readonly y: number }> => {
        const cardBox = await card.boundingBox();
        const pin = await pinButton(page, CARD).boundingBox();
        if (cardBox === null || pin === null) throw new Error("The pin is not on screen");

        return { x: (pin.x + pin.width / 2 - cardBox.x) / cardBox.width, y: (pin.y + pin.height / 2 - cardBox.y) / cardBox.height };
      };

      /* one gentle notch at a time, collecting where the pin is after each, until the zoom reaches the comfortable one or the notches run out */
      const sample = async (notches: number, found: readonly { readonly x: number; readonly y: number }[]): Promise<readonly { readonly x: number; readonly y: number }[]> => {
        const { k } = await view(page);
        if (notches === 0 || k >= COMFORTABLE_ZOOM) return found;
        await page.mouse.wheel(0, GLIDE_WHEEL_STEP);
        /* below the overview zoom the cards are flat blocks with no title bar to carry a pin */
        const seen = k < OVERVIEW_ZOOM ? found : [...found, await placeWithinCard()];

        return sample(notches - 1, seen);
      };
      const places = await sample(WHEEL_LIMIT, []);
      expect(places.length).toBeGreaterThan(1);
      /* on the bar at every sample, at its right end, and the card's own growth moves it only a little between notches */
      for (const place of places) {
        expect(place.y).toBeGreaterThan(BAR_HEIGHT);
        expect(place.x).toBeGreaterThan(BAR_END);
      }
      const steps = places.slice(1).map((place, i) => Math.abs(place.y - (places[i]?.y ?? place.y)));
      expect(Math.max(...steps)).toBeLessThan(MAX_PIN_STEP);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "shows no corner marker on the maximised card, whose own buttons show the pinned state",
    async () => {
      const context = await desktop();
      const page = await open(context, `${site.url}#pin=${CARD}&sel=${CARD}`);
      const mark = page.locator(`#nodes > [data-id="${CARD}"] > g[class*="nodePin"]`);
      const twin = page.locator("foreignObject button[data-pin-id]");
      await twin.waitFor({ state: "visible" });
      expect(await twin.getAttribute("aria-pressed")).toBe("true");
      expect(await mark.isVisible()).toBe(false);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    "has a twin beside the heading of the maximised card that shows the same state",
    async () => {
      const context = await desktop();
      const page = await open(context, `${site.url}#${CARD}`);
      const twin = page.locator("foreignObject button[data-pin-id]");
      await twin.waitFor({ state: "visible" });
      expect(await twin.getAttribute("aria-pressed")).toBe("false");
      await twin.click();
      expect(await pinnedIds(page)).toEqual([CARD]);
      expect(await twin.getAttribute("aria-pressed")).toBe("true");
      expect(await pinButton(page, CARD).isVisible()).toBe(false);
      const heading = await page.locator("foreignObject h2").boundingBox();
      const twinBox = await twin.boundingBox();
      if (heading === null || twinBox === null) throw new Error("The heading is not on screen");
      expect(twinBox.x).toBeGreaterThanOrEqual(heading.x + heading.width);
      await twin.click();
      expect(await pinnedIds(page)).toEqual([]);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );
});
