/* Opens a shared pin address in a browser, in light and dark, selects another card, and checks that the pinned cards and edge carry the pin
   colour and that the Pinned list shows them. It reads only computed styles and ids, so it works on a production build as well as a debug one.
   Usage: node scripts/check-live-pins.ts [page-url] */
import { chromium } from "playwright";
import type { Page } from "playwright";
import { chromePalette } from "../src/styles/palette.ts";
import { COLOUR_SCHEMES, VIEWPORT } from "./lib/browser.ts";
import { computedRgb } from "./lib/colour.ts";

const DEFAULT_URL = "https://mearman.github.io/ai/";
const PINNED_CARDS = ["linalg", "backprop"] as const;
const PINNED_EDGE = "prob~stats";
const SELECTED_CARD = "prob";
const PINNED_COUNT = 3;
const PIN_STROKE_WIDTH = "3px";

interface Paint {
  readonly stroke: string;
  readonly width: string;
}

async function cardOutline(page: Page, id: string): Promise<Paint> {
  return page.evaluate((cardId) => {
    const outline = document.querySelector(`#nodes > [data-id="${cardId}"] > rect`);
    if (outline === null) throw new Error(`No outline for card ${cardId}`);
    const style = getComputedStyle(outline);

    return { stroke: style.stroke, width: style.strokeWidth };
  }, id);
}

async function edgesPaintedWith(page: Page, colour: string): Promise<number> {
  return page.evaluate((stroke) => [...document.querySelectorAll("#edges > path")].filter((path) => getComputedStyle(path).stroke === stroke).length, colour);
}

async function checkScheme(url: string, scheme: (typeof COLOUR_SCHEMES)[number]): Promise<readonly string[]> {
  const browser = await chromium.launch();
  const failures: string[] = [];
  try {
    const context = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce", viewport: VIEWPORT });
    const page = await context.newPage();
    await page.goto(`${url}#pin=${PINNED_CARDS.join(",")}&edge=${PINNED_EDGE}`);
    await page.waitForSelector("#nodes > [data-id]");
    await page.locator(`#nodes > [data-id="${SELECTED_CARD}"]`).focus();
    await page.keyboard.press("Enter");

    const pin = computedRgb(chromePalette[scheme].pin);
    const outlines = await Promise.all(PINNED_CARDS.map(async (id) => ({ id, paint: await cardOutline(page, id) })));
    for (const { id, paint } of outlines) {
      if (paint.stroke !== pin || paint.width !== PIN_STROKE_WIDTH) failures.push(`${scheme}: card ${id} is drawn ${paint.stroke} ${paint.width}, expected ${pin} ${PIN_STROKE_WIDTH}`);
    }
    const pinnedEdges = await edgesPaintedWith(page, pin);
    if (pinnedEdges !== 1) failures.push(`${scheme}: ${String(pinnedEdges)} edges are drawn in the pin colour, expected 1`);
    const selected = await page.locator("#pin").getAttribute("aria-pressed");
    if (selected !== "false") failures.push(`${scheme}: the Pin button reports ${String(selected)} for the selected card that is not pinned`);

    await page.locator("#tog").click();
    const listed = await page.locator("#pinned-list > span").count();
    if (listed !== PINNED_COUNT) failures.push(`${scheme}: the Pinned list shows ${String(listed)} items, expected ${String(PINNED_COUNT)}`);
    console.log(`${scheme}: cards ${PINNED_CARDS.join(", ")} and edge ${PINNED_EDGE} drawn in ${pin}, ${String(listed)} listed, ${String(pinnedEdges)} pinned edge`);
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
