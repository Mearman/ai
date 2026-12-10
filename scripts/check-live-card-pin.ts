/* Opens the page in a browser, in light and dark, zooms in on a card until its title bar carries the pin button, presses the button and checks
   the card is pinned (its outline in the pin colour, the Pinned list, the address and the button's pressed state), that the view did not move,
   and that pressing again unpins it. It reads only computed styles and attributes, so it works on a production build as well as a debug one.
   Usage: node scripts/check-live-card-pin.ts [page-url] */
import { chromium } from "playwright";
import type { Page } from "playwright";
import { chromePalette } from "../src/styles/palette.ts";
import { COLOUR_SCHEMES, VIEWPORT } from "./lib/browser.ts";
import { computedRgb } from "./lib/colour.ts";

const DEFAULT_URL = "https://mearman.github.io/ai/";

/** A card the first window holds, and the zoom above which a card's title bar carries a pin button. */
const CARD = "stats";
const CLOSE_UP_ZOOM = 1.3;

/** One notch of the mouse wheel, and the most notches a zoom may take. */
const WHEEL_STEP = -240;
const WHEEL_LIMIT = 40;

const PIN_STROKE_WIDTH = "3px";

async function zoomOf(page: Page): Promise<number> {
  return page.evaluate(() => {
    const transform = document.querySelector("#nodes")?.parentElement?.getAttribute("transform") ?? "";

    return Number((transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? [])[2] ?? 1);
  });
}

async function transformOf(page: Page): Promise<string> {
  return page.evaluate(() => document.querySelector("#nodes")?.parentElement?.getAttribute("transform") ?? "");
}

/** Turns the wheel one notch at a time until the zoom is above the close-up level or the notches are used. */
async function zoomIn(page: Page, notches: number): Promise<void> {
  if (notches === 0 || (await zoomOf(page)) > CLOSE_UP_ZOOM) return;
  await page.mouse.wheel(0, WHEEL_STEP);
  await zoomIn(page, notches - 1);
}

async function cardOutline(page: Page): Promise<{ readonly stroke: string; readonly width: string }> {
  return page.evaluate((id) => {
    const outline = document.querySelector(`#nodes > [data-id="${id}"] > rect`);
    if (outline === null) throw new Error(`No outline for card ${id}`);
    const style = getComputedStyle(outline);

    return { stroke: style.stroke, width: style.strokeWidth };
  }, CARD);
}

async function checkScheme(url: string, scheme: (typeof COLOUR_SCHEMES)[number]): Promise<readonly string[]> {
  const browser = await chromium.launch();
  const failures: string[] = [];
  try {
    const context = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce", viewport: VIEWPORT });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForSelector("#nodes > [data-id]");
    if ((await page.locator("#nodes > [data-pin-id]").count()) !== 0) failures.push(`${scheme}: pin buttons exist at the default zoom`);

    const box = await page.locator(`#nodes > [data-id="${CARD}"]`).boundingBox();
    if (box === null) throw new Error(`Card ${CARD} is not on screen`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await zoomIn(page, WHEEL_LIMIT);
    const zoom = await zoomOf(page);
    if (zoom <= CLOSE_UP_ZOOM) throw new Error(`The zoom stayed at ${String(zoom)}`);

    const button = page.locator(`#nodes > [data-pin-id="${CARD}"]`);
    await button.waitFor({ state: "visible", timeout: 10_000 });
    const before = await transformOf(page);
    await button.click();

    const pin = computedRgb(chromePalette[scheme].pin);
    const paint = await cardOutline(page);
    if (paint.stroke !== pin || paint.width !== PIN_STROKE_WIDTH) failures.push(`${scheme}: the card is drawn ${paint.stroke} ${paint.width}, expected ${pin} ${PIN_STROKE_WIDTH}`);
    if ((await button.getAttribute("aria-pressed")) !== "true") failures.push(`${scheme}: the button does not report pressed after a click`);
    if (new URL(page.url()).hash !== `#pin=${CARD}`) failures.push(`${scheme}: the address is ${new URL(page.url()).hash}, expected #pin=${CARD}`);
    if ((await transformOf(page)) !== before) failures.push(`${scheme}: pressing the button moved the view`);
    await page.locator("#tog").click();
    const listed = await page.locator("#pinned-list > span").count();
    if (listed !== 1) failures.push(`${scheme}: the Pinned list shows ${String(listed)} items, expected 1`);
    await page.locator("#tog").click();

    await button.click();
    if ((await button.getAttribute("aria-pressed")) !== "false") failures.push(`${scheme}: the button still reports pressed after a second click`);
    if (new URL(page.url()).hash !== "") failures.push(`${scheme}: the address is ${new URL(page.url()).hash} after unpinning, expected none`);
    console.log(`${scheme}: zoom ${zoom.toFixed(2)}, card ${CARD} pinned from its title bar (${paint.stroke} ${paint.width}), ${String(listed)} listed, view unchanged, unpinned again`);
    await context.close();
  } finally {
    await browser.close();
  }

  return failures;
}

const url = process.argv[2] ?? DEFAULT_URL;
const failures = (await Promise.all(COLOUR_SCHEMES.map(async (scheme) => checkScheme(url, scheme)))).flat();
for (const failure of failures) console.log(failure);
console.log(`${url}: ${String(failures.length)} failures`);
process.exit(failures.length === 0 ? 0 : 1);
