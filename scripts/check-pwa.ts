/* Checks that the site is an installable, offline-capable PWA: Chromium's own installability
   verdict and manifest parse (DevTools protocol), the service worker and its precache, the
   maskable icon's safe zone, the page in a standalone window, and a reload with the network off
   that still renders every concept card.
   Usage: pnpm build && pnpm check:pwa [base-url [screenshot-directory]]
   Without a base URL it serves the production build in dist; with one (for example
   https://mearman.github.io/ai/) it checks that deployed site. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, BrowserContext, Page } from "playwright";
import { z } from "zod";
import { measureSafeZone } from "./lib/icon-safe-zone.ts";
import { serveBuild } from "./lib/serve.ts";

const TITLE = "Machine learning and neural networks, from first principles: dependency graph";
const CARDS = 139;
const MIN_ICONS = 3;
const HTTP_OK = 200;
const SCOPE = "/ai/";
const CARD_SELECTOR = "[data-id]";
const FETCH_HANDLER = /addEventListener\(\s*["']fetch["']/;
const WORKBOX_IMPORT = /\["\.\/(workbox-[^"]+)"\]/g;

const HEX_BASE = 16;
const HEX_CHANNEL_DIGITS = 2;
const BACKGROUND_TOLERANCE = 8;
const SAFE_RADIUS_RATIO = 0.4;
const CORNER_BLOCK = 16;
const MIN_GLYPH_PIXELS = 1000;
const SETTLE_MS = 1000;
const WINDOWS = [
  { name: "mobile", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: "desktop", viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false },
] as const;

type AppWindow = (typeof WINDOWS)[number];

const manifestSchema = z.object({
  id: z.string(),
  display: z.string(),
  start_url: z.string(),
  scope: z.string(),
  background_color: z.string(),
  icons: z.array(z.object({ src: z.string(), purpose: z.string().optional() })),
});

interface WorkerInfo {
  readonly scope: string;
  readonly state: string;
  readonly script: string;
}

const failures: string[] = [];

function check(condition: boolean, message: string): void {
  if (!condition) failures.push(message);
  console.log(`${condition ? "ok  " : "FAIL"} ${message}`);
}

/** Parses `#rrggbb` into its three channels. */
function parseHex(colour: string): readonly [number, number, number] {
  const digits = colour.replace("#", "");
  const channel = (index: number): number =>
    Number.parseInt(digits.slice(index * HEX_CHANNEL_DIGITS, (index + 1) * HEX_CHANNEL_DIGITS), HEX_BASE);

  return [channel(0), channel(1), channel(2)];
}

/** Chromium's verdict on whether the page can be installed, and how it parsed the manifest. */
async function checkInstallability(context: BrowserContext, page: Page): Promise<z.infer<typeof manifestSchema>> {
  const session = await context.newCDPSession(page);
  const { installabilityErrors } = await session.send("Page.getInstallabilityErrors");
  check(
    installabilityErrors.length === 0,
    `Chromium reports no installability errors (${installabilityErrors.map((error) => error.errorId).join(",")})`,
  );
  const app = await session.send("Page.getAppManifest");
  check(app.errors.length === 0, `Chromium parses the manifest without errors (${app.errors.map((error) => error.message).join("; ")})`);
  if (app.data === undefined) throw new Error("Chromium returned no manifest data");
  const manifest = manifestSchema.parse(JSON.parse(app.data));
  check(
    manifest.id === SCOPE && manifest.start_url === SCOPE && manifest.scope === SCOPE && manifest.display === "standalone",
    `the manifest id, start_url and scope are ${SCOPE} and it is standalone`,
  );

  return manifest;
}

/** The page is under service worker control, which installability and the offline fallback rely on. */
async function checkControlled(page: Page): Promise<void> {
  const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);
  check(controlled, "the service worker controls the page");
}

/** The maskable icon keeps its whole glyph inside the safe zone and fills the corners with the background. */
async function checkMaskableIcon(page: Page, manifestUrl: string, manifest: z.infer<typeof manifestSchema>): Promise<void> {
  const icon = manifest.icons.find((candidate) => candidate.purpose === "maskable");
  if (icon === undefined) throw new Error("The manifest declares no maskable icon");
  const report = await page.evaluate(measureSafeZone, {
    src: new URL(icon.src, manifestUrl).href,
    background: parseHex(manifest.background_color),
    tolerance: BACKGROUND_TOLERANCE,
    safeRadiusRatio: SAFE_RADIUS_RATIO,
    cornerBlock: CORNER_BLOCK,
  });
  check(report.glyphPixels >= MIN_GLYPH_PIXELS, `the maskable icon draws a glyph (${String(report.glyphPixels)} pixels)`);
  check(report.outsideSafeZone === 0, `no maskable glyph pixel lies outside the safe zone (${String(report.outsideSafeZone)} of ${String(report.width)} wide)`);
  check(report.cornerMismatches === 0, `the maskable icon corners are the background colour (${String(report.cornerMismatches)} differ)`);
}

/**
 * The page in a phone-sized and a desktop-sized window, as an installed app's window would be. Chromium cannot
 * emulate the `display-mode` media feature, so this checks the layout at those sizes; the page has no
 * display-mode specific styling, and the manifest's `display` is checked through the protocol above.
 */
async function checkAppWindows(browser: Readonly<Browser>, url: string, directory: string): Promise<void> {
  await Promise.all(WINDOWS.map(async (window: Readonly<AppWindow>) => checkAppWindow(browser, url, directory, window)));
}

/** One window of {@link checkAppWindows}: renders the page at its size and saves a screenshot. */
async function checkAppWindow(browser: Readonly<Browser>, url: string, directory: string, window: Readonly<AppWindow>): Promise<void> {
  const context = await browser.newContext({ viewport: window.viewport, isMobile: window.isMobile, hasTouch: window.hasTouch });
  try {
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForSelector(CARD_SELECTOR);
    await page.waitForTimeout(SETTLE_MS);
    const cards = await page.evaluate((selector) => document.querySelectorAll(selector).length, CARD_SELECTOR);
    check(cards === CARDS, `the ${window.name} window renders ${String(cards)} cards`);
    const file = join(directory, `window-${window.name}.png`);
    await page.screenshot({ path: file });
    console.log(`     screenshot ${file}`);
  } finally {
    await context.close();
  }
}

const [baseArgument, shotArgument] = process.argv.slice(2);

/** The address of a deployed site, ending in a slash so relative references resolve inside it. */
function siteAddress(base: string): string {
  const { href } = new URL(base);

  return href.endsWith("/") ? href : `${href}/`;
}

const site = baseArgument === undefined ? await serveBuild() : { url: siteAddress(baseArgument), close: async () => Promise.resolve() };
const { url } = site;
const shotDirectory = shotArgument ?? mkdtempSync(join(tmpdir(), "ai-pwa-"));
const browser = await chromium.launch();

try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForSelector(CARD_SELECTOR);

  const worker: WorkerInfo = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const active = registration.active;
    if (active === null) throw new Error("The service worker has no active worker");
    if (active.state !== "activated") {
      await new Promise<void>((resolve) => {
        active.addEventListener("statechange", () => {
          if (active.state === "activated") resolve();
        });
      });
    }

    return { scope: registration.scope, state: active.state, script: active.scriptURL };
  });
  check(worker.state === "activated", `service worker is activated (${worker.state})`);
  check(worker.scope === new URL("./", url).href, `service worker scope is ${worker.scope}`);

  const fetchText = async (target: string): Promise<string> =>
    page.evaluate(async (href) => (await fetch(href)).text(), target);

  // Workbox keeps its fetch handler in the module the worker loads, so read both files.
  const scriptText = await fetchText(worker.script);
  const loaded = [...scriptText.matchAll(WORKBOX_IMPORT)].map((match) => new URL(`${match[1] ?? ""}.js`, worker.script).href);
  check(loaded.length > 0, "the worker loads the workbox module");
  const sources = [scriptText, ...(await Promise.all(loaded.map(fetchText)))];
  check(sources.some((text) => FETCH_HANDLER.test(text)), "the service worker registers a fetch handler");

  const manifestHref = await page.evaluate(() => {
    const link = document.querySelector('link[rel="manifest"]');

    return link instanceof HTMLLinkElement ? link.href : null;
  });
  check(manifestHref !== null, `manifest is linked (${String(manifestHref)})`);
  if (manifestHref === null) throw new Error("The page links no manifest");
  const manifest = manifestSchema.parse(JSON.parse(await fetchText(manifestHref)));
  check(
    manifest.display === "standalone" && manifest.start_url === SCOPE && manifest.scope === SCOPE,
    `manifest is standalone with start_url and scope ${SCOPE}`,
  );
  const iconStatuses = await page.evaluate(
    async ({ href, sources: icons }) => Promise.all(icons.map(async (src) => (await fetch(new URL(src, href))).status)),
    { href: manifestHref, sources: manifest.icons.map((icon) => icon.src) },
  );
  check(
    manifest.icons.length >= MIN_ICONS && iconStatuses.every((status) => status === HTTP_OK),
    `every manifest icon is served (${iconStatuses.join(",")})`,
  );
  check(manifest.icons.some((icon) => icon.purpose === "maskable"), "a maskable icon is declared");

  // A reload puts the page under the worker's control, which Chromium's installability check needs.
  await page.reload();
  await page.waitForSelector(CARD_SELECTOR);
  await checkControlled(page);
  const parsed = await checkInstallability(context, page);
  await checkMaskableIcon(page, manifestHref, parsed);
  await checkAppWindows(browser, url, shotDirectory);

  // Let the precache finish before cutting the network.
  const cached = await page.evaluate(async () => {
    const entries = await Promise.all(
      (await caches.keys()).map(async (name) => (await (await caches.open(name)).keys()).length),
    );

    return entries.reduce((total, count) => total + count, 0);
  });
  check(cached > 0, `precache holds ${String(cached)} entries`);

  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector(CARD_SELECTOR);
  const offline = await page.evaluate((selector) => ({ title: document.title, cards: document.querySelectorAll(selector).length }), CARD_SELECTOR);
  check(offline.title === TITLE, `offline reload has the title (${offline.title})`);
  check(offline.cards === CARDS, `offline reload renders ${String(offline.cards)} cards`);

  const fresh = await context.newPage();
  await fresh.goto(url);
  await fresh.waitForSelector(CARD_SELECTOR);
  const freshCards = await fresh.evaluate((selector) => document.querySelectorAll(selector).length, CARD_SELECTOR);
  check(freshCards === CARDS, "a new tab opened offline renders every card");
} finally {
  await browser.close();
  await site.close();
}
if (failures.length > 0) {
  console.log(`${String(failures.length)} checks failed`);
  process.exitCode = 1;
} else {
  console.log("PWA checks passed");
}
