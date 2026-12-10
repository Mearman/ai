import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { build, preview } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { THEME_STORAGE_KEY } from "../src/app/theme.ts";
import { chromePalette } from "../src/styles/palette.ts";
import type { Theme } from "../src/styles/theme-selectors.ts";

const SETUP_TIMEOUT_MS = 180_000;
const TEST_TIMEOUT_MS = 60_000;
const HEX_RADIX = 16;
const HEX_COLOUR = /^#(..)(..)(..)$/;
/** How long the page's script is held back, so the window in which only the stylesheet has run is wide enough to sample. */
const SCRIPT_DELAY_MS = 500;
const MAX_SAMPLES = 600;
const SAMPLES_KEY = "flashSamples";

const sampleSchema = z.object({
  attribute: z.string().nullable(),
  root: z.string(),
  body: z.string().nullable(),
});
const samplesSchema = z.array(sampleSchema);
type Sample = z.infer<typeof sampleSchema>;

let browser: Browser;
let url = "";
let closeServer: () => Promise<void>;

beforeAll(async () => {
  const outDir = mkdtempSync(join(tmpdir(), "ai-theme-flash-"));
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

/** Runs in the page before any of its scripts: records what each frame is about to paint until the graph exists. */
function installProbe(args: { readonly key: string; readonly max: number }): void {
  const samples: Sample[] = [];
  Reflect.set(window, args.key, samples);
  const tick = (): void => {
    const root = document.documentElement;
    const body = document.body as HTMLElement | null;
    samples.push({
      attribute: root.getAttribute("data-theme"),
      root: getComputedStyle(root).backgroundColor,
      body: body === null ? null : getComputedStyle(body).backgroundColor,
    });
    if (document.querySelector("#nodes > [data-id]") === null && samples.length < args.max) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** The colour the canvas shows: the root's own background, or the body's when the root has none. */
function canvasColour(sample: Readonly<Sample>): string {
  const transparent = "rgba(0, 0, 0, 0)";
  if (sample.root !== transparent) return sample.root;

  return sample.body ?? transparent;
}

async function framesBeforeGraph(system: Theme, stored: Theme): Promise<readonly Sample[]> {
  const context = await browser.newContext({ colorScheme: system, reducedMotion: "reduce", viewport: { width: 1400, height: 900 } });
  const page: Page = await context.newPage();
  await page.goto(`${url}icon.svg`);
  await page.evaluate(([key, value]) => { localStorage.setItem(key, value); }, [THEME_STORAGE_KEY, stored] as const);
  await page.addInitScript(installProbe, { key: SAMPLES_KEY, max: MAX_SAMPLES });
  await page.route(/assets\/index-.*\.js$/, async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, SCRIPT_DELAY_MS); });
    await route.continue();
  });
  await page.goto(url);
  await page.waitForSelector("#nodes > [data-id]");
  const samples = samplesSchema.parse(await page.evaluate((key) => Reflect.get(window, key) as unknown, SAMPLES_KEY));
  await context.close();

  return samples;
}

describe("first frame with a stored choice that differs from the system", () => {
  for (const [system, stored] of [["light", "dark"], ["dark", "light"]] as const) {
    it(
      `paints ${stored} from the first frame on a ${system} system`,
      async () => {
        const frames = await framesBeforeGraph(system, stored);
        const wrong = frames.filter((frame) => canvasColour(frame) !== rgb(chromePalette[stored].bg));
        // The numbers are the evidence recorded in the issue.
        console.log(`${system} system, stored ${stored}: ${String(frames.length)} frames before the graph, ${String(wrong.length)} in the wrong colour`);
        expect(frames.length).toBeGreaterThan(0);
        expect(wrong).toEqual([]);
      },
      TEST_TIMEOUT_MS,
    );
  }
});
