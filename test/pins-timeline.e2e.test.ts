import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { computedRgb } from "../scripts/lib/colour.ts";
import { VIEWPORT } from "../scripts/lib/browser.ts";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";
import { chromePalette } from "../src/styles/palette.ts";
import type { Theme } from "../src/styles/theme-selectors.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 60_000;

/** The pinned card, the pinned edge and the card that is selected instead. */
const PINNED_CARD = "linalg";
const PINNED_EDGE = "prob~stats";
const SELECTED_CARD = "backprop";

/** The stroke width of a pinned card or edge, in the dependency and the timeline arrangement. */
const PIN_STROKE_WIDTH = "3px";

/** The directory the screenshots are written to when it is set, so they can be looked at. */
const SHOT_DIRECTORY = process.env.PIN_SHOT_DIR;

const THEMES: readonly Theme[] = ["light", "dark"];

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

async function openTimeline(system: Theme): Promise<Page> {
  const context = await browser.newContext({ colorScheme: system, reducedMotion: "reduce", viewport: VIEWPORT });
  const page = await context.newPage();
  await page.goto(`${site.url}#pin=${PINNED_CARD}&edge=${PINNED_EDGE}`);
  await page.waitForSelector("#nodes > [data-id]");
  await page.locator('#modes button[data-m="time"]').click();
  await page.waitForSelector("#tledges path");
  /* switching arrangement clears the selection, so the other card is selected from the keyboard in the timeline */
  await page.locator(`#nodes > [data-id="${SELECTED_CARD}"]`).focus();
  await page.keyboard.press("Enter");

  return page;
}

/** The computed paint of the pinned timeline edges and of the pinned card's outline. */
async function pinnedPaint(page: Page): Promise<{
  readonly edges: readonly { readonly stroke: string; readonly width: string; readonly opacity: string }[];
  readonly card: { readonly stroke: string; readonly width: string };
}> {
  return page.evaluate((id) => {
    const edges = [...document.querySelectorAll("#tledges path")]
      .filter((path) => [...path.classList].some((name) => name.includes("pinned")))
      .map((path) => {
        const style = getComputedStyle(path);

        return { stroke: style.stroke, width: style.strokeWidth, opacity: style.opacity };
      });
    const outline = document.querySelector(`#nodes > [data-id="${id}"] > rect`);
    if (outline === null) throw new Error(`No outline for card ${id}`);
    const style = getComputedStyle(outline);

    return { edges, card: { stroke: style.stroke, width: style.strokeWidth } };
  }, PINNED_CARD);
}

describe("pins in the timeline arrangement", () => {
  for (const theme of THEMES) {
    it(
      `keep the pin colour and full opacity while another card is selected, in ${theme}`,
      async () => {
        const page = await openTimeline(theme);
        const pin = computedRgb(chromePalette[theme].pin);

        const paint = await pinnedPaint(page);
        expect(paint.edges).toEqual([{ stroke: pin, width: PIN_STROKE_WIDTH, opacity: "1" }]);
        expect(paint.card).toEqual({ stroke: pin, width: PIN_STROKE_WIDTH });

        const classes = await page.evaluate(
          (ids) => ({
            selected: [...(document.querySelector(`#nodes > [data-id="${ids.selected}"]`)?.classList ?? [])].join(" "),
            pinned: [...(document.querySelector(`#nodes > [data-id="${ids.pinned}"]`)?.classList ?? [])].join(" "),
            edges: [...document.querySelectorAll("#tledges path")].map((path) => [...path.classList].join(" ")),
          }),
          { selected: SELECTED_CARD, pinned: PINNED_CARD },
        );
        expect(classes.selected).toContain("sel");
        expect(classes.pinned).toContain("pinned");
        expect(classes.pinned).not.toContain("dim");
        expect(classes.edges.some((names) => names.includes("pinned"))).toBe(true);
        expect(classes.edges.some((names) => names.includes("pre") || names.includes("post"))).toBe(true);
        expect(classes.edges.some((names) => names.includes("dim"))).toBe(false);

        if (SHOT_DIRECTORY !== undefined) {
          /* the keyboard selection flies to the card, so the view is fitted again to show the whole timeline */
          await page.locator("#zfit").click();
          await page.screenshot({ path: join(SHOT_DIRECTORY, `timeline-pins-${theme}.png`) });
        }
        await page.context().close();
      },
      SESSION_TIMEOUT_MS,
    );
  }

  it(
    "are drawn when nothing else is selected and go away when unpinned",
    async () => {
      const context = await browser.newContext({ reducedMotion: "reduce", viewport: VIEWPORT });
      const page = await context.newPage();
      await page.goto(`${site.url}#pin=${PINNED_CARD}&edge=${PINNED_EDGE}`);
      await page.waitForSelector("#nodes > [data-id]");
      await page.locator('#modes button[data-m="time"]').click();
      await page.waitForSelector("#tledges path");
      expect((await pinnedPaint(page)).edges).toHaveLength(1);

      await page.locator("#tog").click();
      await page.locator("#clrpins").click();
      expect((await pinnedPaint(page)).edges).toHaveLength(0);
      await context.close();
    },
    SESSION_TIMEOUT_MS,
  );
});
