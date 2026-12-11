import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VIEWPORT } from "../scripts/lib/browser.ts";
import { readSnapshot } from "../scripts/lib/capture.ts";
import { serveDebugBuild } from "../scripts/lib/serve.ts";
import type { ServedSite } from "../scripts/lib/serve.ts";

/** The most a build and a browser start may take inside `beforeAll`. */
const SETUP_TIMEOUT_MS = 180_000;

/** The most one scripted session may take. */
const SESSION_TIMEOUT_MS = 60_000;

/** A card the stored layout keeps in the first window, and how far it is moved. */
const CARD = "stats";
const MOVE_PX = 5;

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
  await page.goto(site.url);
  await page.waitForSelector("#nodes > [data-id]");

  return page;
}

/** The snapshot of the card `CARD` that the golden comparison is made from. */
async function snapshotOfCard(page: Page): Promise<{ readonly transform: string | null; readonly html: string }> {
  const { nodes } = await page.evaluate(readSnapshot);
  const found = nodes.find((node) => node.id === CARD);
  if (found === undefined) throw new Error(`The snapshot has no card ${CARD}`);

  return { transform: found.transform, html: found.html };
}

describe("the capture the golden comparison is made from", () => {
  it(
    "reads a card the same twice, and tells a card that moved or was restyled from one that did not",
    async () => {
      const page = await open();
      const before = await snapshotOfCard(page);
      expect(await snapshotOfCard(page)).toEqual(before);

      await page.evaluate(
        ({ id, by }) => {
          const card = document.querySelector(`#nodes > [data-id="${id}"]`);
          if (!(card instanceof SVGElement)) throw new Error("no card");
          const match = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(card.style.transform);
          card.style.transform = `translate(${String(Number(match?.[1]) + by)}px,${String(match?.[2])}px)`;
        },
        { id: CARD, by: MOVE_PX },
      );
      const moved = await snapshotOfCard(page);
      expect(moved.transform).not.toBe(before.transform);
      expect(moved.html).not.toBe(before.html);

      await page.evaluate((id) => {
        const body = document.querySelector(`#nodes > [data-id="${id}"] > rect`);
        if (!(body instanceof SVGElement)) throw new Error("no body");
        body.style.fill = "rgb(1, 2, 3)";
      }, CARD);
      const restyled = await snapshotOfCard(page);
      expect(restyled.html).not.toBe(before.html);
      await page.context().close();
    },
    SESSION_TIMEOUT_MS,
  );
});
