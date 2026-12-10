import { assignVars, createGlobalTheme, createThemeContract, globalStyle } from "@vanilla-extract/css";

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

createGlobalTheme(":root", vars, {
  bg: "#fafaf7",
  fg: "#1d1d1f",
  mut: "#63636b",
  card: "#ffffff",
  line: "#cfcfc6",
  edge: "#9b9ba6",
  pre: "#c2620a",
  post: "#2563eb",
  pin: "#a21caf",
  panel: "#ffffff",
  chip: "#f0f0ea",
  focus: "#1d1d1f",
});

globalStyle(":root", {
  "@media": {
    "(prefers-color-scheme: dark)": {
      vars: assignVars(vars, {
        bg: "#131316",
        fg: "#ececf0",
        mut: "#a0a0ab",
        card: "#1f1f26",
        line: "#383842",
        edge: "#5d5d6c",
        pre: "#fbbf24",
        post: "#6aa8ff",
        pin: "#e879f9",
        panel: "#19191e",
        chip: "#26262e",
        focus: "#ececf0",
      }),
    },
  },
});

globalStyle("*", { boxSizing: "border-box" });
globalStyle("html, body", { height: "100%" });
globalStyle("body", {
  margin: 0,
  background: vars.bg,
  color: vars.fg,
  font: '14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  overflow: "hidden",
});
