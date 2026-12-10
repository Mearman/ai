import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, preview } from "vite";

/** A running static server over a built site. */
export interface ServedSite {
  readonly url: string;
  readonly close: () => Promise<void>;
}

/** Serves a built site and returns its URL and a function that stops the server. */
async function serve(outDir: string): Promise<ServedSite> {
  const server = await preview({ build: { outDir }, preview: { port: 0, open: false } });
  const url = server.resolvedUrls?.local[0];
  if (url === undefined) throw new Error("The preview server has no local URL");

  return { url, close: async () => server.close() };
}

/** Serves the production build in `dist`. */
export async function serveBuild(): Promise<ServedSite> {
  return serve("dist");
}

/** Builds the site with readable class names into a temporary directory and serves it. */
export async function serveDebugBuild(): Promise<ServedSite> {
  const outDir = mkdtempSync(join(tmpdir(), "ai-debug-build-"));
  process.env.VANILLA_EXTRACT_DEBUG_IDS = "1";
  await build({ logLevel: "warn", build: { outDir, emptyOutDir: true } });
  delete process.env.VANILLA_EXTRACT_DEBUG_IDS;

  return serve(outDir);
}
