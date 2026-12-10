import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, preview } from "vite";

/** Serves a built site and returns its URL and a function that stops the server. */
async function serve(outDir) {
  const server = await preview({ build: { outDir }, preview: { port: 0, open: false } });
  const url = server.resolvedUrls?.local[0];
  if (url === undefined) throw new Error("The preview server has no local URL");
  return { url, close: () => server.close() };
}

/** Serves the production build in `dist`. */
export function serveBuild() {
  return serve("dist");
}

/** Builds the site with readable class names into a temporary directory and serves it. */
export async function serveDebugBuild() {
  const outDir = mkdtempSync(join(tmpdir(), "ai-debug-build-"));
  process.env.VANILLA_EXTRACT_DEBUG_IDS = "1";
  await build({ logLevel: "warn", build: { outDir, emptyOutDir: true } });
  delete process.env.VANILLA_EXTRACT_DEBUG_IDS;
  return serve(outDir);
}
