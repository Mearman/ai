/* Holds a published site open in a browser and checks that a page which stays open picks up a newly deployed version by itself.
   It records the build id of the page it loaded, waits until the site deploys a different build, then does what a returning user
   does (the document becomes visible and the window regains focus) and waits for the held page to switch to the new build without
   being navigated by this script. It needs a deploy to happen while it runs, so it is not part of CI.
   Usage: node scripts/check-live-update.ts [page-url] [--window <minutes>] */
import { chromium } from "playwright";
import type { Page } from "playwright";
import { VIEWPORT } from "./lib/browser.ts";

const DEFAULT_URL = "https://mearman.github.io/ai/";

/** The state the held page starts with, which it must still have after it has switched. */
const START_FRAGMENT = "#pin=linalg,backprop&sel=stats";

/** How often the deployed site is asked for its build id, and how long the page may take to switch once it has been told to look. */
const POLL_MS = 10_000;
const SWITCH_WAIT_MS = 180_000;
const SWITCH_POLL_MS = 2000;

/** The default length of the overall window, in minutes, in which a new deploy has to appear. */
const DEFAULT_WINDOW_MINUTES = 55;
const MS_PER_MINUTE = 60_000;
const MS_PER_SECOND = 1000;

const EXIT_OK = 0;
const EXIT_NOT_SWITCHED = 1;
const EXIT_NO_DEPLOY = 2;

const BUILD_ID_PATTERN = /name="build-id" content="([0-9a-f]+)"/;

function argumentValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);

  return index === -1 ? undefined : process.argv[index + 1];
}

function pageUrl(): string {
  const [first] = process.argv.slice(2);

  return first === undefined || first.startsWith("--") ? DEFAULT_URL : first;
}

async function deployedBuildId(site: string): Promise<string> {
  const response = await fetch(`${site}?probe=${String(Date.now())}`, { cache: "no-store" });
  const [, id] = BUILD_ID_PATTERN.exec(await response.text()) ?? [];

  return id ?? "(none)";
}

async function pageBuildId(page: Page): Promise<string> {
  try {
    return await page.evaluate(() => document.querySelector('meta[name="build-id"]')?.getAttribute("content") ?? "(none)");
  } catch {
    // The page is between documents while it reloads.
    return "(reloading)";
  }
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Resolves when the deployed build differs from the held one, or undefined once the deadline has passed. */
async function newerDeploy(site: string, held: string, deadline: number): Promise<string | undefined> {
  if (Date.now() > deadline) return undefined;
  await sleep(POLL_MS);
  const deployed = await deployedBuildId(site);

  return deployed === held ? newerDeploy(site, held, deadline) : deployed;
}

/** Resolves when the page runs the expected build, or false once the wait is over. */
async function switched(page: Page, expected: string, deadline: number): Promise<boolean> {
  if (Date.now() > deadline) return false;
  await sleep(SWITCH_POLL_MS);

  return (await pageBuildId(page)) === expected ? true : switched(page, expected, deadline);
}

async function main(): Promise<number> {
  const site = pageUrl();
  const windowMinutes = Number(argumentValue("--window") ?? DEFAULT_WINDOW_MINUTES);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
    let navigations = 0;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations += 1;
    });
    await page.goto(`${site}${START_FRAGMENT}`);
    await page.waitForSelector("#nodes > [data-id]");
    const held = await pageBuildId(page);
    const loadNavigations = navigations;
    console.log(`${new Date().toISOString()} held page build id ${held}, deployed ${await deployedBuildId(site)}`);

    const deployed = await newerDeploy(site, held, Date.now() + windowMinutes * MS_PER_MINUTE);
    if (deployed === undefined) {
      console.log(`${new Date().toISOString()} no newer deploy within ${String(windowMinutes)} minutes`);

      return EXIT_NO_DEPLOY;
    }
    console.log(`${new Date().toISOString()} deploy ${deployed} is live, the page still runs ${await pageBuildId(page)}`);
    await page.evaluate(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    console.log(`${new Date().toISOString()} dispatched visibilitychange and focus on the held page`);

    if (!(await switched(page, deployed, Date.now() + SWITCH_WAIT_MS))) {
      console.log(`${new Date().toISOString()} the page did not switch within ${String(SWITCH_WAIT_MS / MS_PER_SECOND)} s, it still runs ${await pageBuildId(page)}`);

      return EXIT_NOT_SWITCHED;
    }
    const hash = await page.evaluate(() => location.hash);
    const pinned = await page.locator("#pinned-list > *").count();
    const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);
    console.log(
      `${new Date().toISOString()} the page switched ${held} -> ${deployed} by itself, navigations by this script ${String(loadNavigations)}, ` +
        `address ${hash}, pinned items ${String(pinned)}, controlled by a worker ${String(controlled)}`,
    );

    return EXIT_OK;
  } finally {
    await browser.close();
  }
}

process.exit(await main());
