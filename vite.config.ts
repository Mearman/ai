import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/ai/",
  plugins: [vanillaExtractPlugin()],
  test: { include: ["test/**/*.test.ts"] },
});
