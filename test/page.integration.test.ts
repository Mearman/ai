import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { build } from "vite";

const TITLE = "Machine learning and neural networks, from first principles: dependency graph";

/** Hosts the built files may name: the sources linked from concept data, and namespace or schema identifiers. */
const NAMED_HOSTS = new Set(["arxiv.org", "doi.org", "en.wikipedia.org", "simple.wikipedia.org", "proceedings.mlr.press", "www.usenix.org", "www.w3.org", "json-schema.org"]);

/** The most a full production build of the page may take inside `beforeAll`. */
const BUILD_TIMEOUT_MS = 120_000;

let html = "";
let assets: { name: string; text: string }[] = [];

beforeAll(async () => {
  const outDir = mkdtempSync(join(tmpdir(), "ai-page-test-"));
  await build({ logLevel: "silent", build: { outDir, emptyOutDir: true } });
  html = readFileSync(join(outDir, "index.html"), "utf8");
  const dir = join(outDir, "assets");
  assets = readdirSync(dir).map((name) => ({ name, text: readFileSync(join(dir, name), "utf8") }));
}, BUILD_TIMEOUT_MS);

describe("built page", () => {
  it("tells Dark Reader to leave the page alone and declares both colour schemes", () => {
    expect(html).toContain('<meta name="darkreader-lock">');
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
  });

  it("has the published title", () => {
    expect(html).toContain(`<title>${TITLE}</title>`);
  });

  it("loads only its own script, stylesheet, manifest and icons", () => {
    const references = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
    expect(references.length).toBeGreaterThan(0);
    // The manifest and the icons are the PWA's own files, served from the same directory.
    for (const reference of references) expect(reference).toMatch(/^\/ai\/(?:assets\/|manifest\.webmanifest$|icon[-.])/);
  });

  it("makes no network requests and names only expected hosts", () => {
    expect(assets.length).toBeGreaterThan(0);
    for (const { name, text } of assets) {
      for (const call of ["fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "eval("]) {
        expect(text.includes(call), `${name} contains ${call}`).toBe(false);
      }
      for (const match of text.matchAll(/https?:\/\/([a-z0-9.-]+)/g)) {
        expect(NAMED_HOSTS.has(match[1] ?? ""), `${name} names ${String(match[1])}`).toBe(true);
      }
    }
  });
});
