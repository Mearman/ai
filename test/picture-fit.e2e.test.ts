import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VIEWPORT } from "../scripts/lib/browser.ts";
import { originalPageWithStoredLayout } from "../scripts/lib/original-page.ts";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 90_000;

/** Cards whose pictures differ in kind: curves, a network, a matrix, a graph and a chart with labels. */
const CARDS = ["stats", "backprop", "linalg", "prob", "sgd"] as const;

/** The width of a picture's own coordinate space, which no point of the drawing lies further than from the origin. */
const PICTURE_WIDTH = 320;

/**
 * How far a picture's fitted scale may differ from the original page's, as a fraction: the fit comes from the same
 * measured extent in the same slot, so only floating point rounding may remain. The translate then differs by that
 * fraction of the furthest the drawing reaches, so its tolerance follows from the scale's. The measurement drifted by
 * about a thousandth when the drawing was measured without the camera's zoom, which is far outside both.
 */
const SCALE_TOLERANCE = 1e-6;
const TRANSLATE_TOLERANCE = SCALE_TOLERANCE * PICTURE_WIDTH;

/** Polls to wait for the maximised card to settle, and the gap between them. */
const SETTLE_POLLS = 40;
const SETTLE_GAP_MS = 100;

interface Fit {
  readonly x: number;
  readonly y: number;
  readonly s: number;
}

let site: ServedSite;
let browser: Browser;
let directory: string;
let originalUrl: string;

beforeAll(async () => {
  site = await serveDebugBuild();
  browser = await chromium.launch();
  directory = mkdtempSync(join(tmpdir(), "picture-fit-"));
  const file = join(directory, "original.html");
  writeFileSync(file, originalPageWithStoredLayout());
  originalUrl = `file://${file}`;
}, SETUP_TIMEOUT_MS);

afterAll(async () => {
  await browser.close();
  await site.close();
  rmSync(directory, { recursive: true, force: true });
});

/** The picture's fitted transform in the maximised card, read once it has stopped changing. Runs one page at a time. */
async function maximisedFit(url: string, id: string): Promise<Fit> {
  const page: Page = await (await browser.newContext({ viewport: VIEWPORT })).newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${url}#${id}`);
  await page.waitForSelector(`#nodes > [data-id="${id}"]`);
  /* the picture sits just before the card's explanation, in both structures */
  const read = async (): Promise<string | null> =>
    page.evaluate((cardId) => {
      const card = document.querySelector(`#nodes > [data-id="${cardId}"]`);
      const text = card?.querySelector("foreignObject");

      return text?.previousElementSibling?.getAttribute("transform") ?? null;
    }, id);
  const settle = async (polls: number, last: string | null): Promise<string> => {
    if (polls === 0) throw new Error(`The picture of ${id} did not settle`);
    await page.waitForTimeout(SETTLE_GAP_MS);
    const now = await read();
    if (now !== null && now === last) return now;

    return settle(polls - 1, now);
  };
  const transform = await settle(SETTLE_POLLS, null);
  await page.context().close();
  const numbers = (transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const [x, y, s] = numbers;
  if (x === undefined || y === undefined || s === undefined) throw new Error(`No fitted transform for ${id}: ${transform}`);

  return { x, y, s };
}

describe("the picture in a maximised card", () => {
  it.each(CARDS)(
    "is fitted to its slot exactly as the original page fits it: %s",
    async (id) => {
      const original = await maximisedFit(originalUrl, id);
      const built = await maximisedFit(site.url, id);
      expect(Math.abs(built.s - original.s)).toBeLessThan(SCALE_TOLERANCE);
      expect(Math.abs(built.x - original.x)).toBeLessThan(TRANSLATE_TOLERANCE);
      expect(Math.abs(built.y - original.y)).toBeLessThan(TRANSLATE_TOLERANCE);
    },
    SESSION_TIMEOUT_MS,
  );
});
