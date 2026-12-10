import { assignVars, createGlobalTheme, createThemeContract, globalStyle } from "@vanilla-extract/css";
import { chromePalette } from "./palette.ts";
import { AUTO_THEME, explicitTheme } from "./theme-selectors.ts";

/** Colour tokens of the page chrome and the graph; the concept pictures have their own, see `visualVars`. */
export const vars = createThemeContract({
  bg: null,
  fg: null,
  mut: null,
  card: null,
  line: null,
  edge: null,
  pre: null,
  post: null,
  pin: null,
  panel: null,
  chip: null,
  focus: null,
});

createGlobalTheme(":root", vars, chromePalette.light);

/* Auto follows the system setting; an explicit choice sets the attribute that overrides it. */
globalStyle(explicitTheme("dark"), { vars: assignVars(vars, chromePalette.dark) });
globalStyle(AUTO_THEME, {
  "@media": {
    "(prefers-color-scheme: dark)": { vars: assignVars(vars, chromePalette.dark) },
  },
});

/* Native controls and scrollbars follow the effective theme. */
globalStyle(":root", { colorScheme: "light dark" });
globalStyle(explicitTheme("light"), { colorScheme: "light" });
globalStyle(explicitTheme("dark"), { colorScheme: "dark" });

globalStyle("*", { boxSizing: "border-box" });
globalStyle("html, body", { height: "100%" });
globalStyle("body", {
  margin: 0,
  background: vars.bg,
  color: vars.fg,
  font: '14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  overflow: "hidden",
});
