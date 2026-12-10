import type { Theme } from "../styles/theme-selectors.ts";

/** The colour tokens the concept pictures draw with. `bg` and `card` are surfaces, the rest are inks. */
export interface VisualPalette {
  readonly bg: string;
  readonly card: string;
  readonly ink: string;
  readonly mut: string;
  readonly a: string;
  readonly b: string;
  readonly c: string;
  readonly d: string;
  readonly e: string;
}

export const visualPalette: Readonly<Record<Theme, VisualPalette>> = {
  light: {
    bg: "#f1f2ec",
    card: "#ffffff",
    ink: "#25252c",
    mut: "#b3b3bd",
    a: "#3b82f6",
    b: "#f59e0b",
    c: "#10b981",
    d: "#ec4899",
    e: "#8b5cf6",
  },
  dark: {
    bg: "#24252d",
    card: "#31323d",
    ink: "#ececf2",
    mut: "#6a6b7b",
    a: "#6aa8ff",
    b: "#fbbf24",
    c: "#34d399",
    d: "#f472b6",
    e: "#a78bfa",
  },
};
