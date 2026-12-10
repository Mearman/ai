import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import { buildId } from "./scripts/lib/build-id.ts";
import { themeBootstrap } from "./scripts/lib/theme-bootstrap.ts";

const MS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MINUTE_MS = SECONDS_PER_MINUTE * MS_PER_SECOND;
const HOUR_MS = MINUTES_PER_HOUR * MINUTE_MS;
/* A deployed page asks hourly whether a new version is out, and at most once a minute whatever prompts it; a test build sets
   both short so that a swapped build is noticed within seconds. */
const updateCheckIntervalMs = Number(process.env.UPDATE_CHECK_INTERVAL_MS ?? HOUR_MS);
const updateMinGapMs = Number(process.env.UPDATE_MIN_GAP_MS ?? MINUTE_MS);

export default defineConfig({
  base: "/ai/",
  define: {
    __UPDATE_CHECK_INTERVAL_MS__: JSON.stringify(updateCheckIntervalMs),
    __UPDATE_MIN_GAP_MS__: JSON.stringify(updateMinGapMs),
  },
  // Readable class names let the interaction comparison read state classes such as "pre" and "dim".
  plugins: [
    themeBootstrap(),
    buildId(),
    vanillaExtractPlugin({ identifiers: process.env.VANILLA_EXTRACT_DEBUG_IDS === undefined ? "short" : "debug" }),
    VitePWA({
      registerType: "autoUpdate",
      // The page registers the worker itself (src/pwa.ts), so the plugin injects no script.
      injectRegister: false,
      workbox: {
        // Every built file is precached, so the page loads with no network once it has loaded once.
        globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
        navigateFallback: "/ai/index.html",
        cleanupOutdatedCaches: true,
        /* The plugin sets these for registerType "autoUpdate" only when it injects the registration itself; the page registers the
           worker (src/pwa.ts) and injectRegister is false, so without them a new worker waits until every tab and the installed
           app are closed, and a page that stays open never updates. */
        skipWaiting: true,
        clientsClaim: true,
      },
      manifest: {
        name: "Machine learning and neural networks, from first principles",
        short_name: "ML concept map",
        description: "An interactive dependency graph of about 140 concepts in machine learning and neural networks.",
        start_url: "/ai/",
        scope: "/ai/",
        id: "/ai/",
        display: "standalone",
        background_color: "#fafaf7",
        theme_color: "#fafaf7",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "icon.svg", sizes: "any", type: "image/svg+xml" },
        ],
      },
    }),
  ],
  // The page has no dynamic imports, so the preload polyfill (which calls fetch) is not needed.
  build: { modulePreload: { polyfill: false } },
  test: { include: ["test/**/*.test.ts"] },
});
