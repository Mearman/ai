import exadev from "@exadev/eslint-config";
import { defineConfig } from "eslint/config";

export default defineConfig(
  {
    // Recorded output of the original page, written by scripts/capture-*.mjs: never edited by hand.
    ignores: ["dist/", "test/golden.json", "test/layout-original.json", "test/visuals-original.json"],
  },
  {
    languageOptions: {
      parserOptions: { project: "./tsconfig.json", tsconfigRootDir: import.meta.dirname },
    },
  },
  ...exadev,
  {
    /* Concept pictures and the stored data are literal coordinates and measurements; naming each one
       would hide the drawing behind constants without making it clearer. */
    files: ["src/visuals/**/*.ts", "src/data/**/*.ts"],
    rules: { "@typescript-eslint/no-magic-numbers": "off" },
  },
  {
    /* The app updates DOM nodes, inline styles and its own view-state records that it is handed, which is
       what the code is for. Assigning to the parameter itself is still an error. */
    files: ["src/app/**/*.ts"],
    rules: { "no-param-reassign": ["error", { props: false }] },
  },
);
