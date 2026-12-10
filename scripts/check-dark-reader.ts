/* Loads the real Dark Reader extension into Chromium and checks that it darkens a control page and leaves this page alone.
   Usage: node scripts/check-dark-reader.ts [page-url | --local]
   With no argument it checks the published site; --local serves the production build in dist. */
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type { BrowserContext } from "playwright";
import { chromePalette } from "../src/styles/palette.ts";
import { serveBuild } from "./lib/serve.ts";
import { VIEWPORT } from "./lib/browser.ts";

const DARK_READER_VERSION = "4.9.137";
const EXTENSION_ZIP_URL = `https://github.com/darkreader/darkreader/releases/download/v${DARK_READER_VERSION}/darkreader-chrome-mv3.zip`;
/** The digest GitHub publishes for the release asset; the download is untrusted until it matches. */
const EXTENSION_ZIP_SHA256 = "029070f4935db942e1ccba2ede0ae54049918b9a8d70741d192195f0c8fac65b";
const CONTROL_URL = "https://example.com/";
const PUBLISHED_URL = "https://mearman.github.io/ai/";
const WORKER_TIMEOUT_MS = 15_000;
/** Dark Reader analyses a page after it loads; this is long enough for its styles to appear on the control page. */
const SETTLE_MS = 6000;
const HEX_RADIX = 16;
const HEX_COLOUR = /^#(..)(..)(..)$/;

interface Probe {
  readonly styles: number;
  readonly mode: string | null;
  readonly background: string;
}

/** The computed form of a hex colour, as `getComputedStyle` reports it. */
function rgb(hex: string): string {
  const match = HEX_COLOUR.exec(hex);
  if (match === null) throw new Error(`not a six-digit hex colour: ${hex}`);

  return `rgb(${match.slice(1).map((part) => Number.parseInt(part, HEX_RADIX)).join(", ")})`;
}

/** Unpacks a zip file into a directory with the system `unzip`. */
async function unzip(zipPath: string, directory: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    execFile("unzip", ["-q", zipPath, "-d", directory], (error) => {
      if (error === null) resolve();
      else reject(new Error(`unzip failed: ${error.message}`));
    });
  });
}

/** Downloads the extension, checks its digest and unpacks it into a fresh directory, which is returned. */
async function fetchExtension(): Promise<string> {
  const response = await fetch(EXTENSION_ZIP_URL);
  if (!response.ok) throw new Error(`download failed: ${String(response.status)} ${EXTENSION_ZIP_URL}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== EXTENSION_ZIP_SHA256) throw new Error(`Dark Reader ${DARK_READER_VERSION} digest is ${digest}, expected ${EXTENSION_ZIP_SHA256}`);
  const zipDirectory = await mkdtemp(join(tmpdir(), "dark-reader-zip-"));
  const extensionDirectory = await mkdtemp(join(tmpdir(), "dark-reader-extension-"));
  const zipPath = join(zipDirectory, "extension.zip");
  await writeFile(zipPath, bytes);
  await unzip(zipPath, extensionDirectory);

  return extensionDirectory;
}

async function launchWithExtension(extension: string): Promise<BrowserContext> {
  const profile = await mkdtemp(join(tmpdir(), "dark-reader-profile-"));
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    viewport: VIEWPORT,
    colorScheme: "light",
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  const [existing] = context.serviceWorkers();
  if (existing === undefined) await context.waitForEvent("serviceworker", { timeout: WORKER_TIMEOUT_MS });

  return context;
}

/** Opens a page, optionally chooses a theme with the page's own control, and reports what Dark Reader did to it. */
async function probe(context: BrowserContext, url: string, theme?: string): Promise<Probe> {
  const page = await context.newPage();
  await page.goto(url);
  if (theme !== undefined) {
    await page.click(`#theme button:text-is("${theme}")`);
  }
  await page.waitForTimeout(SETTLE_MS);
  const result = await page.evaluate(() => ({
    styles: document.querySelectorAll("style.darkreader, style[class*=darkreader]").length,
    mode: document.documentElement.getAttribute("data-darkreader-mode"),
    background: getComputedStyle(document.body).backgroundColor,
  }));
  await page.close();

  return result;
}

function describe(label: string, result: Probe): string {
  return `${label.padEnd("page, forced Dark".length)}: ${String(result.styles)} Dark Reader styles, mode ${String(result.mode)}, background ${result.background}`;
}

async function main(): Promise<void> {
  const argument = process.argv[2];
  const local = argument === "--local" ? await serveBuild() : undefined;
  const target = local?.url ?? argument ?? PUBLISHED_URL;
  const context = await launchWithExtension(await fetchExtension());
  try {
    const control = await probe(context, CONTROL_URL);
    const light = await probe(context, target);
    const card = await probe(context, `${target}#linalg`);
    const dark = await probe(context, target, "Dark");
    console.log(`Dark Reader ${DARK_READER_VERSION}, page ${target}`);
    console.log(describe("control page", control));
    console.log(describe("page", light));
    console.log(describe("page, maximised", card));
    console.log(describe("page, forced Dark", dark));
    const failures: string[] = [];
    if (control.styles === 0 || control.mode === null) failures.push("the control page was not darkened, so the extension did not run");
    for (const [label, result, background] of [
      ["page", light, chromePalette.light.bg],
      ["page, maximised", card, chromePalette.light.bg],
      ["page, forced Dark", dark, chromePalette.dark.bg],
    ] as const) {
      if (result.styles !== 0 || result.mode !== null) failures.push(`${label}: Dark Reader styled the page`);
      if (result.background !== rgb(background)) failures.push(`${label}: background ${result.background}, expected ${rgb(background)}`);
    }
    if (failures.length > 0) throw new Error(failures.join("\n"));
    console.log("Dark Reader leaves the page alone.");
  } finally {
    await context.close();
    await local?.close();
  }
}

await main();
