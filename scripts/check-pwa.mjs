// Serves the production build, lets the service worker install, then reloads the page with the
// network off and checks it still renders every concept card.
// Usage: pnpm build && pnpm check:pwa
import { chromium } from "playwright";
import { serveBuild } from "./lib/serve.mjs";

const TITLE = "Machine learning and neural networks, from first principles: dependency graph";
const CARDS = 139;

const { url, close } = await serveBuild();
const browser = await chromium.launch();
const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
  console.log(`${condition ? "ok  " : "FAIL"} ${message}`);
};

try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForSelector("[data-id]");

  const worker = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const active = registration.active;
    if (active === null) throw new Error("The service worker has no active worker");
    if (active.state !== "activated") {
      await new Promise((resolve) => {
        active.addEventListener("statechange", () => {
          if (active.state === "activated") resolve(undefined);
        });
      });
    }
    return { scope: registration.scope, state: active.state, script: active.scriptURL };
  });
  check(worker.state === "activated", `service worker is activated (${worker.state})`);
  check(worker.scope === new URL("./", url).href, `service worker scope is ${worker.scope}`);

  // Workbox keeps its fetch handler in the module the worker loads, so read both files.
  const scriptText = await page.evaluate(async (script) => (await fetch(script)).text(), worker.script);
  const loaded = [...scriptText.matchAll(/\["\.\/(workbox-[^"]+)"\]/g)].map((match) => new URL(`${match[1]}.js`, worker.script).href);
  check(loaded.length > 0, "the worker loads the workbox module");
  let fetchHandler = /addEventListener\(\s*["']fetch["']/.test(scriptText);
  for (const file of loaded) {
    const text = await page.evaluate(async (target) => (await fetch(target)).text(), file);
    if (/addEventListener\(\s*["']fetch["']/.test(text)) fetchHandler = true;
  }
  check(fetchHandler, "the service worker registers a fetch handler");

  const manifestHref = await page.evaluate(() => document.querySelector('link[rel="manifest"]')?.href ?? null);
  check(manifestHref !== null, `manifest is linked (${manifestHref})`);
  const manifest = await page.evaluate(async (href) => (await fetch(href)).json(), manifestHref);
  check(manifest.display === "standalone" && manifest.start_url === "/ai/" && manifest.scope === "/ai/", "manifest is standalone with start_url and scope /ai/");
  const iconStatuses = await page.evaluate(
    async ({ href, icons }) => Promise.all(icons.map(async (icon) => (await fetch(new URL(icon.src, href))).status)),
    { href: manifestHref, icons: manifest.icons },
  );
  check(manifest.icons.length >= 3 && iconStatuses.every((status) => status === 200), `every manifest icon is served (${iconStatuses.join(",")})`);
  check(manifest.icons.some((icon) => icon.purpose === "maskable"), "a maskable icon is declared");

  // Let the precache finish before cutting the network.
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    let count = 0;
    for (const name of names) count += (await (await caches.open(name)).keys()).length;
    return count;
  });
  check(cached > 0, `precache holds ${cached} entries`);

  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector("[data-id]");
  const offline = await page.evaluate(() => ({ title: document.title, cards: document.querySelectorAll("[data-id]").length }));
  check(offline.title === TITLE, `offline reload has the title (${offline.title})`);
  check(offline.cards === CARDS, `offline reload renders ${offline.cards} cards`);

  const fresh = await context.newPage();
  await fresh.goto(url);
  await fresh.waitForSelector("[data-id]");
  check((await fresh.evaluate(() => document.querySelectorAll("[data-id]").length)) === CARDS, "a new tab opened offline renders every card");
} finally {
  await browser.close();
  await close();
}
if (failures.length > 0) {
  console.log(`${failures.length} checks failed`);
  process.exit(1);
}
console.log("PWA checks passed");
