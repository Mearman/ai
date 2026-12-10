import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/ai/",
  // Readable class names let the interaction comparison read state classes such as "pre" and "dim".
  plugins: [vanillaExtractPlugin({ identifiers: process.env.VANILLA_EXTRACT_DEBUG_IDS === undefined ? "short" : "debug" })],
  // The page has no dynamic imports, so the preload polyfill (which calls fetch) is not needed.
  build: { modulePreload: { polyfill: false } },
  test: { include: ["test/**/*.test.ts"] },
});
