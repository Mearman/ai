import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { beforeAll, describe, expect, it } from "vitest";

interface ManifestIcon {
  readonly src: string;
  readonly sizes: string;
  readonly type: string;
  readonly purpose?: string;
}

interface Manifest {
  readonly name: string;
  readonly short_name: string;
  readonly start_url: string;
  readonly scope: string;
  readonly display: string;
  readonly background_color: string;
  readonly theme_color: string;
  readonly icons: readonly ManifestIcon[];
}

/** Time allowed for a production build of the site. */
const BUILD_TIMEOUT_MS = 120_000;

let outDir = "";

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), "ai-pwa-test-"));
  // vitest sets NODE_ENV to "test", and the PWA plugin then writes a worker with an empty precache.
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    await build({ logLevel: "silent", build: { outDir, emptyOutDir: true } });
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
}, BUILD_TIMEOUT_MS);

function readManifest(): Manifest {
  return JSON.parse(readFileSync(join(outDir, "manifest.webmanifest"), "utf8")) as Manifest;
}

describe("progressive web app", () => {
  it("has a manifest that makes the page installable", () => {
    const manifest = readManifest();
    expect(manifest.name).toBe("Machine learning and neural networks, from first principles");
    expect(manifest.short_name).toBe("ML concept map");
    expect(manifest.start_url).toBe("/ai/");
    expect(manifest.scope).toBe("/ai/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#fafaf7");
    expect(manifest.theme_color).toBe("#fafaf7");
    const sizes = manifest.icons.map((icon) => `${icon.sizes}:${icon.purpose ?? "any"}`);
    expect(sizes).toContain("192x192:any");
    expect(sizes).toContain("512x512:any");
    expect(sizes).toContain("512x512:maskable");
    for (const icon of manifest.icons) expect(existsSync(join(outDir, icon.src)), icon.src).toBe(true);
  });

  it("links the manifest and a theme colour for each colour scheme", () => {
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    expect(html).toContain('<link rel="manifest" href="/ai/manifest.webmanifest">');
    expect(html).toContain('media="(prefers-color-scheme: light)" content="#fafaf7"');
    expect(html).toContain('media="(prefers-color-scheme: dark)" content="#131316"');
    expect(html).toContain('<meta name="darkreader-lock">');
  });

  it("builds a service worker whose precache lists only files that exist", () => {
    const worker = readFileSync(join(outDir, "sw.js"), "utf8");
    const precached = [...worker.matchAll(/url:\s*"([^"]+)"/g)].map((match) => match[1] ?? "");
    expect(precached).toContain("index.html");
    expect(precached).toContain("manifest.webmanifest");
    expect(precached.some((url) => url.startsWith("assets/") && url.endsWith(".js"))).toBe(true);
    expect(precached.some((url) => url.startsWith("assets/") && url.endsWith(".css"))).toBe(true);
    for (const url of precached) expect(existsSync(join(outDir, url)), url).toBe(true);
  });

  it("falls back to the page for navigations inside the scope", () => {
    const worker = readFileSync(join(outDir, "sw.js"), "utf8");
    expect(worker).toContain("/ai/index.html");
  });
});
