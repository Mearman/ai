/* Serves the production build, lets the service worker install, then reloads the page with the
   network off and checks it still renders every concept card.
   Usage: pnpm build && pnpm check:pwa */
import { chromium } from "playwright";
import { z } from "zod";
import { serveBuild } from "./lib/serve.ts";

const TITLE = "Machine learning and neural networks, from first principles: dependency graph";
const CARDS = 139;
const MIN_ICONS = 3;
const HTTP_OK = 200;
const SCOPE = "/ai/";
const CARD_SELECTOR = "[data-id]";
const FETCH_HANDLER = /addEventListener\(\s*["']fetch["']/;
const WORKBOX_IMPORT = /\["\.\/(workbox-[^"]+)"\]/g;

const manifestSchema = z.object({
  display: z.string(),
  start_url: z.string(),
  scope: z.string(),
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

const { url, close } = await serveBuild();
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
  await close();
}
if (failures.length > 0) {
  console.log(`${String(failures.length)} checks failed`);
  process.exitCode = 1;
} else {
  console.log("PWA checks passed");
}
