import type { Theme } from "./theme-selectors.ts";

/** The colour tokens of the page chrome and the graph, one set per theme. */
export interface ChromePalette {
  readonly bg: string;
  readonly fg: string;
  readonly mut: string;
  readonly card: string;
  readonly line: string;
  readonly edge: string;
  readonly pre: string;
  readonly post: string;
  readonly pin: string;
  readonly panel: string;
  readonly chip: string;
  readonly focus: string;
}

export const chromePalette: Readonly<Record<Theme, ChromePalette>> = {
  light: {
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
  },
  dark: {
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
  },
};
