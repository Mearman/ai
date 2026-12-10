import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import { themeBootstrap } from "./scripts/lib/theme-bootstrap.ts";

export default defineConfig({
  base: "/ai/",
  // Readable class names let the interaction comparison read state classes such as "pre" and "dim".
  plugins: [
    themeBootstrap(),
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
